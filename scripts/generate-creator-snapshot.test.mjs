import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  createUnavailableSnapshot,
  generateCreatorSnapshot,
  renderSnapshot,
} from "./generate-creator-snapshot.mjs";

const fakeApiKey = ["unit", "test", "credential"].join("-");
const sensitiveFixture = ["private", "fixture", "value"].join("-");

function baseConfig(overrides = {}) {
  return {
    platform: "YouTube",
    handle: "",
    channelId: "",
    channelUrl: "",
    ...overrides,
  };
}

async function createWorkspace(t, options = {}) {
  const directory = await mkdtemp(join(tmpdir(), "creator-snapshot-"));

  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  const configPath = join(directory, "creator-channel.config.json");
  const snapshotPath = join(directory, "creator-channel.generated.ts");

  await writeFile(
    configPath,
    JSON.stringify(baseConfig(options.config ?? {})),
    "utf8",
  );

  if (typeof options.snapshot === "string") {
    await writeFile(snapshotPath, options.snapshot, "utf8");
  }

  return { configPath, snapshotPath };
}

function createLogger() {
  const warnings = [];

  return {
    warnings,
    warn(message) {
      warnings.push(String(message));
    },
  };
}

function createFetch(response) {
  const calls = [];

  const fetchFn = async (...args) => {
    calls.push(args);

    if (typeof response === "function") {
      return response(...args);
    }

    return response;
  };

  return { calls, fetchFn };
}

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function errorResponse(reason, status = 403) {
  return jsonResponse(
    {
      error: {
        code: status,
        errors: [{ reason }],
        message: "Request failed",
      },
    },
    status,
  );
}

function channelItem(overrides = {}) {
  const {
    id = "UC123456789012345678",
    snippet: snippetOverrides = {},
    statistics: statisticsOverrides = {},
    ...rest
  } = overrides;

  return {
    id,
    snippet: {
      title: "Fallback title",
      localized: { title: "Localized title" },
      customUrl: "@apiHandle",
      thumbnails: {
        high: { url: "https://yt.example/high.jpg" },
        medium: { url: "https://yt.example/medium.jpg" },
        default: { url: "https://yt.example/default.jpg" },
      },
      ...snippetOverrides,
    },
    statistics: {
      viewCount: "1234",
      subscriberCount: "567",
      hiddenSubscriberCount: false,
      videoCount: "89",
      ...statisticsOverrides,
    },
    ...rest,
  };
}

function validPayload(overrides = {}) {
  const { items, ...rest } = overrides;

  return {
    kind: "youtube#channelListResponse",
    items: items ?? [channelItem()],
    ...rest,
  };
}

function existingSnapshot() {
  return {
    channelId: "UC_EXISTING",
    displayName: "Existing channel",
    handle: "existing",
    url: "https://www.youtube.com/@existing",
    profileImageUrl: "https://yt.example/existing.jpg",
    subscribers: { status: "available", value: 42 },
    totalViews: { status: "available", value: 43 },
    videoCount: { status: "available", value: 44 },
  };
}

function requestUrl(calls) {
  assert.equal(calls.length, 1);
  return new URL(calls[0][0]);
}

test("valid channel response maps to a deterministic snapshot", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "@Creator" },
  });
  const logger = createLogger();
  const { calls, fetchFn } = createFetch(jsonResponse(validPayload()));

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger,
  });

  assert.equal(result.status, "success");
  assert.equal(result.apiCalled, true);
  assert.equal(logger.warnings.length, 0);

  const url = requestUrl(calls);
  assert.equal(url.origin + url.pathname, "https://www.googleapis.com/youtube/v3/channels");
  assert.equal(url.searchParams.get("part"), "snippet,statistics");
  assert.equal(url.searchParams.get("forHandle"), "Creator");
  assert.equal(url.searchParams.has("id"), false);
  assert.equal(url.searchParams.get("key"), fakeApiKey);

  assert.deepEqual(result.snapshot, {
    channelId: "UC123456789012345678",
    displayName: "Localized title",
    handle: "Creator",
    url: "https://www.youtube.com/@Creator",
    profileImageUrl: "https://yt.example/high.jpg",
    subscribers: { status: "available", value: 567 },
    totalViews: { status: "available", value: 1234 },
    videoCount: { status: "available", value: 89 },
  });

  const written = await readFile(snapshotPath, "utf8");
  assert.equal(written, renderSnapshot(result.snapshot));
  assert.equal(written.includes(fakeApiKey), false);
});

test("configured channel ID uses the id selector", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { channelId: "UC_EXPLICIT_ID" },
  });
  const { calls, fetchFn } = createFetch(jsonResponse(validPayload()));

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.equal(result.status, "success");

  const url = requestUrl(calls);
  assert.equal(url.searchParams.get("id"), "UC_EXPLICIT_ID");
  assert.equal(url.searchParams.has("forHandle"), false);
  assert.equal(result.snapshot.handle, "apiHandle");
  assert.equal(
    result.snapshot.url,
    "https://www.youtube.com/@apiHandle",
  );
});

test("hidden subscriber count maps to hidden/null", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
  });
  const { fetchFn } = createFetch(
    jsonResponse(
      validPayload({
        items: [
          channelItem({
            statistics: {
              hiddenSubscriberCount: true,
              subscriberCount: "999",
            },
          }),
        ],
      }),
    ),
  );

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.deepEqual(result.snapshot.subscribers, {
    status: "hidden",
    value: null,
  });
});

test("missing subscriber count maps to unavailable/null", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
  });
  const item = channelItem();
  delete item.statistics.subscriberCount;

  const { fetchFn } = createFetch(
    jsonResponse(validPayload({ items: [item] })),
  );

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.deepEqual(result.snapshot.subscribers, {
    status: "unavailable",
    value: null,
  });
});

test("missing views and video count map to unavailable/null", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
  });
  const item = channelItem();
  delete item.statistics.viewCount;
  delete item.statistics.videoCount;

  const { fetchFn } = createFetch(
    jsonResponse(validPayload({ items: [item] })),
  );

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.deepEqual(result.snapshot.totalViews, {
    status: "unavailable",
    value: null,
  });
  assert.deepEqual(result.snapshot.videoCount, {
    status: "unavailable",
    value: null,
  });
});

test("invalid numeric strings map to unavailable/null", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
  });
  const { fetchFn } = createFetch(
    jsonResponse(
      validPayload({
        items: [
          channelItem({
            statistics: {
              subscriberCount: "-5",
              viewCount: "12.3",
              videoCount: "not-a-number",
            },
          }),
        ],
      }),
    ),
  );

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.deepEqual(result.snapshot.subscribers, {
    status: "unavailable",
    value: null,
  });
  assert.deepEqual(result.snapshot.totalViews, {
    status: "unavailable",
    value: null,
  });
  assert.deepEqual(result.snapshot.videoCount, {
    status: "unavailable",
    value: null,
  });
});

test("unsafe integer values map to unavailable/null", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
  });
  const { fetchFn } = createFetch(
    jsonResponse(
      validPayload({
        items: [
          channelItem({
            statistics: {
              subscriberCount: "9007199254740993",
              viewCount: "9007199254740992",
              videoCount: "9007199254740992",
            },
          }),
        ],
      }),
    ),
  );

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.deepEqual(result.snapshot.subscribers, {
    status: "unavailable",
    value: null,
  });
  assert.deepEqual(result.snapshot.totalViews, {
    status: "unavailable",
    value: null,
  });
  assert.deepEqual(result.snapshot.videoCount, {
    status: "unavailable",
    value: null,
  });
});

test("missing channel ID preserves the previous snapshot", async (t) => {
  const previous = renderSnapshot(existingSnapshot());
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
    snapshot: previous,
  });
  const { fetchFn } = createFetch(
    jsonResponse(
      validPayload({
        items: [channelItem({ id: "" })],
      }),
    ),
  );
  const logger = createLogger();

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger,
  });

  assert.equal(result.status, "preserved");
  assert.equal(result.reason, "missing_channel_id");
  assert.equal(result.changed, false);
  assert.equal(await readFile(snapshotPath, "utf8"), previous);
});

test("empty items preserves the previous snapshot", async (t) => {
  const previous = renderSnapshot(existingSnapshot());
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
    snapshot: previous,
  });
  const { fetchFn } = createFetch(jsonResponse(validPayload({ items: [] })));

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.equal(result.status, "preserved");
  assert.equal(result.reason, "channel_not_found");
  assert.equal(await readFile(snapshotPath, "utf8"), previous);
});

test("multiple items preserve the previous snapshot", async (t) => {
  const previous = renderSnapshot(existingSnapshot());
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
    snapshot: previous,
  });
  const { fetchFn } = createFetch(
    jsonResponse(
      validPayload({
        items: [channelItem(), channelItem({ id: "UC_SECOND" })],
      }),
    ),
  );

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.equal(result.status, "preserved");
  assert.equal(result.reason, "ambiguous_response");
  assert.equal(await readFile(snapshotPath, "utf8"), previous);
});

test("403 quota failure preserves the previous snapshot with sanitized logs", async (t) => {
  const previous = renderSnapshot(existingSnapshot());
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
    snapshot: previous,
  });
  const logger = createLogger();
  const { calls, fetchFn } = createFetch(errorResponse("quotaExceeded", 403));

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: sensitiveFixture,
    fetchFn,
    logger,
  });

  assert.equal(result.status, "preserved");
  assert.equal(result.reason, "quotaExceeded");
  assert.equal(result.changed, false);
  assert.equal(await readFile(snapshotPath, "utf8"), previous);
  assert.equal(calls.length, 1);

  const logText = logger.warnings.join("\n");
  assert.match(logText, /403/);
  assert.match(logText, /quotaExceeded/);
  assert.equal(logText.includes(sensitiveFixture), false);
  assert.equal(logText.includes("googleapis.com"), false);
});

test("network failure preserves the previous snapshot without raw error text", async (t) => {
  const previous = renderSnapshot(existingSnapshot());
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
    snapshot: previous,
  });
  const logger = createLogger();
  const { fetchFn } = createFetch(() => {
    throw new Error(`failed GET https://example.invalid/?key=${sensitiveFixture}`);
  });

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: sensitiveFixture,
    fetchFn,
    logger,
  });

  assert.equal(result.status, "preserved");
  assert.equal(result.reason, "network_failure");
  assert.equal(await readFile(snapshotPath, "utf8"), previous);

  const logText = logger.warnings.join("\n");
  assert.equal(logText.includes(sensitiveFixture), false);
  assert.equal(logText.includes("example.invalid"), false);
});

test("missing API key preserves the existing snapshot and skips fetch", async (t) => {
  const previous = renderSnapshot(existingSnapshot());
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
    snapshot: previous,
  });
  const { calls, fetchFn } = createFetch(jsonResponse(validPayload()));
  const logger = createLogger();

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: "",
    fetchFn,
    logger,
  });

  assert.equal(result.status, "preserved");
  assert.equal(result.reason, "api_key_missing");
  assert.equal(result.apiCalled, false);
  assert.equal(result.changed, false);
  assert.equal(calls.length, 0);
  assert.equal(await readFile(snapshotPath, "utf8"), previous);
  assert.match(logger.warnings.join("\n"), /YOUTUBE_API_KEY/);
});

test("no selector writes an explicit unavailable snapshot without fetching", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: {},
    snapshot: renderSnapshot(existingSnapshot()),
  });
  const { calls, fetchFn } = createFetch(jsonResponse(validPayload()));

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "selector_missing");
  assert.equal(result.apiCalled, false);
  assert.equal(calls.length, 0);
  assert.equal(
    await readFile(snapshotPath, "utf8"),
    renderSnapshot(createUnavailableSnapshot()),
  );
});

test("both selectors are invalid and write an unavailable snapshot", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator", channelId: "UC_EXPLICIT_ID" },
    snapshot: renderSnapshot(existingSnapshot()),
  });
  const { calls, fetchFn } = createFetch(jsonResponse(validPayload()));

  const result = await generateCreatorSnapshot({
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  });

  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "selector_conflict");
  assert.equal(result.apiCalled, false);
  assert.equal(calls.length, 0);
  assert.equal(
    await readFile(snapshotPath, "utf8"),
    renderSnapshot(createUnavailableSnapshot()),
  );
});

test("identical valid responses produce identical deterministic output", async (t) => {
  const { configPath, snapshotPath } = await createWorkspace(t, {
    config: { handle: "Creator" },
  });
  const response = jsonResponse(validPayload());
  const { fetchFn } = createFetch(response);
  const options = {
    configPath,
    snapshotPath,
    apiKey: fakeApiKey,
    fetchFn,
    logger: createLogger(),
  };

  const first = await generateCreatorSnapshot(options);
  const firstOutput = await readFile(snapshotPath, "utf8");

  const second = await generateCreatorSnapshot(options);
  const secondOutput = await readFile(snapshotPath, "utf8");

  assert.equal(first.status, "success");
  assert.equal(second.status, "success");
  assert.equal(first.changed, true);
  assert.equal(second.changed, false);
  assert.equal(secondOutput, firstOutput);
  assert.equal(secondOutput, renderSnapshot(first.snapshot));
});
