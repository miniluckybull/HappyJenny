export const CLOUD_SYNC_ENABLED = import.meta.env.VITE_CLOUD_SYNC !== "false";

export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;
}
