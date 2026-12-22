export const VERCEL_BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

export function isVercelBlobUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      url.hostname.length > VERCEL_BLOB_HOST_SUFFIX.length &&
      url.hostname.endsWith(VERCEL_BLOB_HOST_SUFFIX)
    );
  } catch {
    return false;
  }
}
