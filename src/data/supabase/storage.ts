/**
 * Media upload for the Supabase repository.
 *
 * Report photos/videos start life as local `file://` URIs (camera / library).
 * Before a case can be filed, each local asset is uploaded to the public
 * `case-media` bucket under the uploader's own folder (`<uid>/…`, the only path
 * RLS lets an authenticated user write). The returned `MediaAsset` carries the
 * public URL, which is what the RPC stores and the gallery renders.
 *
 * Anything already remote (http/https — e.g. a resolution proof re-submitted, or
 * mock/seed data) is passed straight through untouched.
 *
 * Bytes are read with the SDK 54 `File.bytes()` API (a `Uint8Array`), which
 * Supabase storage accepts directly — no base64 round-trip, no extra dependency.
 */

import { File } from "expo-file-system";

import type { MediaAsset } from "../types";
import type { MohallaSupabaseClient } from "./client";

const BUCKET = "case-media";

/** Content type + file extension inferred for an asset. */
type MediaFormat = { contentType: string; extension: string };

/**
 * Upload a single asset for `uid`, returning an asset whose `uri` is a public
 * URL. Remote URIs are returned as-is. Throws on read/upload failure — the
 * repository maps that to an in-voice `RepositoryError`.
 */
export async function uploadMediaAsset(
  client: MohallaSupabaseClient,
  uid: string,
  asset: MediaAsset,
): Promise<MediaAsset> {
  if (isRemoteUri(asset.uri)) {
    return asset;
  }

  const bytes = await new File(asset.uri).bytes();
  const { contentType, extension } = inferFormat(asset);
  const path = `${uid}/${objectName(asset.uri, extension)}`;

  const { error } = await client.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType });
  if (error) {
    throw error;
  }

  const {
    data: { publicUrl },
  } = client.storage.from(BUCKET).getPublicUrl(path);

  return { kind: asset.kind, uri: publicUrl };
}

/** True for URIs that are already hosted (nothing to upload). */
function isRemoteUri(uri: string): boolean {
  return /^https?:\/\//i.test(uri);
}

/** A collision-resistant object name: `<timestamp>-<rand>.<ext>`. */
function objectName(sourceUri: string, extension: string): string {
  const stamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 10);
  return `${stamp}-${rand}.${extension}`;
}

/**
 * Infer content type + extension. Prefer the source URI's own extension when
 * it's a recognised media one; otherwise fall back by `kind` (jpg for a photo,
 * mp4 for a video), per the storage contract.
 */
function inferFormat(asset: MediaAsset): MediaFormat {
  const extFromUri = extensionOf(asset.uri);
  if (extFromUri && KNOWN_TYPES[extFromUri]) {
    return { contentType: KNOWN_TYPES[extFromUri], extension: extFromUri };
  }
  return asset.kind === "video"
    ? { contentType: "video/mp4", extension: "mp4" }
    : { contentType: "image/jpeg", extension: "jpg" };
}

/** Lowercased extension from a URI (no dot), or "" if none. */
function extensionOf(uri: string): string {
  const withoutQuery = uri.split(/[?#]/)[0] ?? uri;
  const lastDot = withoutQuery.lastIndexOf(".");
  const lastSlash = withoutQuery.lastIndexOf("/");
  if (lastDot <= lastSlash) {
    return "";
  }
  return withoutQuery.slice(lastDot + 1).toLowerCase();
}

/** Recognised media extensions → content type. */
const KNOWN_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  gif: "image/gif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
};
