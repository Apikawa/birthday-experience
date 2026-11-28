import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CHANNELS_ENDPOINT = "https://www.googleapis.com/youtube/v3/channels";
const REQUEST_TIMEOUT_MS = 10_000;
const HANDLE_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;
const CHANNEL_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

const DEFAULT_CONFIG_PATH = resolve(
  process.cwd(),
  "src/config/creator-channel.config.json",
);
const DEFAULT_SNAPSHOT_PATH = resolve(
  process.cwd(),
  "src/data/creator-channel.generated.ts",
);

const HIDDEN_METRIC = Object.freeze({ status: "hidden", value: null });
const UNAVAILABLE_METRIC = Object.freeze({
  status: "unavailable",
  value: null,
});

export function createUnavailableSnapshot() {
  return {
    channelId: null,
    displayName: null,
    handle: null,
    url: null,
    profileImageUrl: null,
    subscribers: { ...UNAVAILABLE_METRIC },
    totalViews: { ...UNAVAILABLE_METRIC },
    videoCount: { ...UNAVAILABLE_METRIC },
  };
}

export const UNAVAILABLE_SNAPSHOT = Object.freeze(
  createUnavailableSnapshot(),
);

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimmedString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeHandle(value) {
  const trimmed = trimmedString(value);

  if (!trimmed) {
    return null;
  }

  const withoutAt = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;

  return HANDLE_PATTERN.test(withoutAt) ? withoutAt : null;
}

export function resolveSelector(config) {
  if (!isObject(config)) {
    return { kind: "invalid", reason: "invalid_config" };
  }

  const platform = trimmedString(config.platform);

  if (!platform) {
    return { kind: "invalid", reason: "platform_missing" };
  }

  if (platform.toLowerCase() !== "youtube") {
    return { kind: "invalid", reason: "platform_unsupported" };
  }

  const rawHandle = trimmedString(config.handle);
  const rawChannelId = trimmedString(config.channelId);

  if (rawHandle && rawChannelId) {
    return { kind: "invalid", reason: "selector_conflict" };
  }

  if (!rawHandle && !rawChannelId) {
    return { kind: "none", reason: "selector_missing" };
  }

  if (rawHandle) {
    const handle = normalizeHandle(rawHandle);

    if (!handle) {
      return { kind: "invalid", reason: "invalid_handle" };
    }

    return { kind: "handle", value: handle };
  }

  if (!CHANNEL_ID_PATTERN.test(rawChannelId)) {
    return { kind: "invalid", reason: "invalid_channel_id" };
  }

  return { kind: "channel-id", value: rawChannelId };
}

export function buildRequestUrl(selector, apiKey) {
  if (selector?.kind !== "handle" && selector?.kind !== "channel-id") {
    throw new Error("A valid channel selector is required");
  }

  const url = new URL(CHANNELS_ENDPOINT);
  url.searchParams.set("part", "snippet,statistics");

  if (selector.kind === "handle") {
    url.searchParams.set("forHandle", selector.value);
  } else {
    url.searchParams.set("id", selector.value);
  }

  url.searchParams.set("key", apiKey);

  return url;
}

export function parseCount(value) {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);

  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

function metricFromCount(value) {
  const parsed = parseCount(value);

  return parsed === null
    ? { ...UNAVAILABLE_METRIC }
    : { status: "available", value: parsed };
}

export function safeHttpsUrl(value) {
  const trimmed = trimmedString(value);

  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);

    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }

    // Use the URL exactly as returned by the API.
    return trimmed;
  } catch {
    return null;
  }
}

function resolveDisplayName(snippet) {
  const localized = isObject(snippet.localized) ? snippet.localized : {};

  return (
    trimmedString(localized.title) ||
    trimmedString(snippet.title) ||
    null
  );
}

function resolveProfileImageUrl(snippet) {
  const thumbnails = isObject(snippet.thumbnails) ? snippet.thumbnails : {};

  for (const key of ["high", "medium", "default"]) {
    const thumbnail = isObject(thumbnails[key]) ? thumbnails[key] : null;
    const url = safeHttpsUrl(thumbnail?.url);

    if (url) {
      return url;
    }
  }

  return null;
}

export function mapChannelItem(item, selector = null) {
  if (!isObject(item)) {
    return { snapshot: null, reason: "invalid_response" };
  }

  const channelId = trimmedString(item.id);

  if (!channelId) {
    return { snapshot: null, reason: "missing_channel_id" };
  }

  const snippet = isObject(item.snippet) ? item.snippet : {};
  const statistics = isObject(item.statistics) ? item.statistics : {};

  const configuredHandle =
    selector?.kind === "handle" ? selector.value : null;
  const customUrlHandle = normalizeHandle(snippet.customUrl);
  const handle = configuredHandle || customUrlHandle;
  const url = handle
    ? `https://www.youtube.com/@${handle}`
    : `https://www.youtube.com/channel/${channelId}`;

  // YouTube rounds subscriberCount down to three significant figures for
  // public API responses, so this is an approximate public count, not an
  // exact owner-only count.
  const subscribers =
    statistics.hiddenSubscriberCount === true
      ? { ...HIDDEN_METRIC }
      : metricFromCount(statistics.subscriberCount);

  return {
    reason: null,
    snapshot: {
      channelId,
      displayName: resolveDisplayName(snippet),
      handle,
      url,
      profileImageUrl: resolveProfileImageUrl(snippet),
      subscribers,
      totalViews: metricFromCount(statistics.viewCount),
      videoCount: metricFromCount(statistics.videoCount),
    },
  };
}

export function mapChannelResponse(payload, selector = null) {
  if (!isObject(payload) || payload.kind !== "youtube#channelListResponse") {
    return { snapshot: null, reason: "invalid_response" };
  }

  if (!Array.isArray(payload.items)) {
    return { snapshot: null, reason: "invalid_response" };
  }

  if (payload.items.length === 0) {
    return { snapshot: null, reason: "channel_not_found" };
  }

  if (payload.items.length > 1) {
    return { snapshot: null, reason: "ambiguous_response" };
  }

  return mapChannelItem(payload.items[0], selector);
}

async function readApiErrorReason(response) {
  try {
    const body = await response.json();
    const reason = body?.error?.errors?.[0]?.reason;

    if (typeof reason === "string") {
      const sanitized = reason.replace(/[^A-Za-z0-9_]/g, "").slice(0, 64);

      if (sanitized) {
        return sanitized;
      }
    }
  } catch {
    // Ignore response bodies; never include them in logs or error messages.
  }

  return "request_rejected";
}

async function requestChannel(fetchFn, selector, apiKey) {
  const requestUrl = buildRequestUrl(selector, apiKey);

  let response;

  try {
    response = await fetchFn(requestUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, reason: "network_failure", status: null };
  }

  if (!isObject(response)) {
    return { ok: false, reason: "invalid_response", status: null };
  }

  if (response.ok === false) {
    const status = Number.isInteger(response.status) ? response.status : null;

    return {
      ok: false,
      reason: await readApiErrorReason(response),
      status,
    };
  }

  try {
    return { ok: true, payload: await response.json() };
  } catch {
    return { ok: false, reason: "invalid_response", status: null };
  }
}

function renderNullableString(value) {
  return typeof value === "string" ? JSON.stringify(value) : "null";
}

function renderMetric(metric) {
  const value =
    typeof metric?.value === "number" ? String(metric.value) : "null";
  const status =
    typeof metric?.status === "string"
      ? JSON.stringify(metric.status)
      : '"unavailable"';

  return `{ status: ${status}, value: ${value} }`;
}

export function renderSnapshot(snapshot) {
  const lines = [
    'import type { CreatorChannelSnapshot } from "@/types/creator";',
    "",
    "export const creatorChannelSnapshot = {",
    `  channelId: ${renderNullableString(snapshot?.channelId)},`,
    `  displayName: ${renderNullableString(snapshot?.displayName)},`,
    `  handle: ${renderNullableString(snapshot?.handle)},`,
    `  url: ${renderNullableString(snapshot?.url)},`,
    `  profileImageUrl: ${renderNullableString(snapshot?.profileImageUrl)},`,
    `  subscribers: ${renderMetric(snapshot?.subscribers)},`,
    `  totalViews: ${renderMetric(snapshot?.totalViews)},`,
    `  videoCount: ${renderMetric(snapshot?.videoCount)},`,
    "} satisfies CreatorChannelSnapshot;",
    "",
  ];

  return lines.join("\n");
}

async function writeSnapshotIfChanged(snapshotPath, content) {
  let existing = "";

  try {
    existing = await readFile(snapshotPath, "utf8");
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }

  const contentForFile = existing.includes("\r\n")
    ? content.replace(/\n/g, "\r\n")
    : content;

  if (existing === contentForFile) {
    return false;
  }

  await mkdir(dirname(snapshotPath), { recursive: true });

  const tempPath = `${snapshotPath}.${process.pid}.tmp`;

  try {
    await writeFile(tempPath, contentForFile, "utf8");
    await rename(tempPath, snapshotPath);
  } finally {
    await unlink(tempPath).catch(() => {});
  }

  return true;
}

function warn(logger, message) {
  if (typeof logger?.warn === "function") {
    logger.warn(message);
  }
}

function formatFailure(reason, status) {
  return Number.isInteger(status) ? `${status}, ${reason}` : reason;
}

export async function generateCreatorSnapshot(options = {}) {
  const {
    configPath = DEFAULT_CONFIG_PATH,
    snapshotPath = DEFAULT_SNAPSHOT_PATH,
    apiKey = process.env.YOUTUBE_API_KEY,
    fetchFn = fetch,
    logger = console,
  } = options;

  let config;

  try {
    config = JSON.parse(await readFile(configPath, "utf8"));
  } catch {
    const snapshot = createUnavailableSnapshot();
    const changed = await writeSnapshotIfChanged(
      snapshotPath,
      renderSnapshot(snapshot),
    );

    warn(
      logger,
      "Creator selector configuration is missing or invalid; writing an unavailable snapshot.",
    );

    return {
      status: "unavailable",
      reason: "invalid_config",
      apiCalled: false,
      changed,
      snapshot,
      snapshotPath,
    };
  }

  const selector = resolveSelector(config);

  if (selector.kind === "none" || selector.kind === "invalid") {
    const snapshot = createUnavailableSnapshot();
    const changed = await writeSnapshotIfChanged(
      snapshotPath,
      renderSnapshot(snapshot),
    );

    warn(
      logger,
      `Creator selector configuration is unavailable (${selector.reason}); writing an unavailable snapshot.`,
    );

    return {
      status: "unavailable",
      reason: selector.reason,
      apiCalled: false,
      changed,
      snapshot,
      snapshotPath,
    };
  }

  if (!trimmedString(apiKey)) {
    warn(
      logger,
      "YOUTUBE_API_KEY is not set; preserving the existing creator snapshot.",
    );

    return {
      status: "preserved",
      reason: "api_key_missing",
      apiCalled: false,
      changed: false,
      snapshot: null,
      snapshotPath,
    };
  }

  const request = await requestChannel(fetchFn, selector, apiKey);

  if (!request.ok) {
    warn(
      logger,
      `YouTube API request failed (${formatFailure(request.reason, request.status)}); preserving the existing creator snapshot.`,
    );

    return {
      status: "preserved",
      reason: request.reason,
      apiCalled: true,
      changed: false,
      snapshot: null,
      snapshotPath,
    };
  }

  const mapped = mapChannelResponse(request.payload, selector);

  if (!mapped.snapshot) {
    warn(
      logger,
      `YouTube API response is unusable (${mapped.reason}); preserving the existing creator snapshot.`,
    );

    return {
      status: "preserved",
      reason: mapped.reason,
      apiCalled: true,
      changed: false,
      snapshot: null,
      snapshotPath,
    };
  }

  const changed = await writeSnapshotIfChanged(
    snapshotPath,
    renderSnapshot(mapped.snapshot),
  );

  return {
    status: "success",
    reason: null,
    apiCalled: true,
    changed,
    snapshot: mapped.snapshot,
    snapshotPath,
  };
}

async function main() {
  const result = await generateCreatorSnapshot();

  if (result.status === "success") {
    console.log(
      result.changed
        ? "Creator snapshot updated."
        : "Creator snapshot is unchanged.",
    );
  } else if (result.status === "unavailable") {
    console.log(
      `Creator snapshot set to unavailable (${result.reason}).`,
    );
  } else {
    console.log(
      `Creator snapshot preserved (${result.reason}).`,
    );
  }
}

const isDirectRun =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch(() => {
    console.warn(
      "Creator snapshot generator failed; the existing snapshot was not modified.",
    );
    process.exitCode = 1;
  });
}
