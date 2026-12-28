// Server-only: item photos and the logo live in a private Supabase Storage
// bucket. The app serves them at /uploads/<file> (src/app/uploads/[file]/route.ts),
// which is also the link saved in the database.
import { db } from "@/lib/supabase";

const IMAGE_BUCKET = "Inventory-assets";
const URL_PREFIX = "/uploads/";

/** Uploads an image to the bucket and returns its link. */
export async function saveImage(file: File, filename: string) {
  const { error } = await db()
    .storage.from(IMAGE_BUCKET)
    .upload(filename, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
  if (error) throw new Error(`Could not save the image: ${error.message}`);
  return `${URL_PREFIX}${filename}`;
}

/** Deletes an image by its link. A failure is logged, never thrown. */
export async function deleteImage(url: string | null | undefined, kind: "inventory" | "logo") {
  if (!url?.startsWith(`${URL_PREFIX}${kind}-`)) return;
  const filename = url.slice(URL_PREFIX.length);
  try {
    const { error } = await db().storage.from(IMAGE_BUCKET).remove([filename]);
    if (error) throw error;
  } catch (error) {
    console.error(`[images] Could not delete ${filename}:`, error);
  }
}

/** Reads an image from the bucket, or null if it isn't there. */
export async function readImage(filename: string) {
  const { data, error } = await db().storage.from(IMAGE_BUCKET).download(filename);
  if (error) {
    console.error(`[images] Could not read ${filename}:`, error.message);
    return null;
  }
  return data;
}
