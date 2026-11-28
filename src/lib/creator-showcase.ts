import { publicAssetPath } from "@/config/paths";
import type {
  CreatorIdentityConfig,
  CreatorMetric,
} from "@/types/creator";

export function hasCreatorShowcase(
  creator?: CreatorIdentityConfig,
): boolean {
  return Boolean(creator);
}

export function formatCreatorMetric(metric: CreatorMetric): string {
  if (metric.status === "hidden") {
    return "Disembunyikan";
  }

  if (
    metric.status === "available" &&
    typeof metric.value === "number"
  ) {
    return new Intl.NumberFormat("id-ID").format(metric.value);
  }

  return "Belum tersedia";
}

export function resolveCreatorImageUrl(
  imageUrl: string | null,
): string | null {
  if (!imageUrl) {
    return null;
  }

  const normalizedUrl = imageUrl.trim();

  if (!normalizedUrl) {
    return null;
  }

  if (/^https:\/\//i.test(normalizedUrl)) {
    return normalizedUrl;
  }

  if (/^[a-z][a-z\d+.-]*:/i.test(normalizedUrl)) {
    return null;
  }

  return publicAssetPath(normalizedUrl);
}
