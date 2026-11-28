const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function normalizeBasePath(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  const withLeadingSlash = trimmed.startsWith("/")
    ? trimmed
    : `/${trimmed}`;
  const withoutTrailingSlashes = withLeadingSlash.replace(/\/+$/, "");

  return withoutTrailingSlashes === "/" ? "" : withoutTrailingSlashes;
}

export const basePath = normalizeBasePath(rawBasePath);

export function publicAssetPath(assetPath: string): string {
  const normalizedAssetPath = `/${assetPath
    .trim()
    .replace(/^\/+/, "")
    .replace(/\/{2,}/g, "/")}`;

  if (!basePath) {
    return normalizedAssetPath;
  }

  if (
    normalizedAssetPath === basePath ||
    normalizedAssetPath.startsWith(`${basePath}/`)
  ) {
    return normalizedAssetPath;
  }

  return `${basePath}${normalizedAssetPath}`;
}
