import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

function extensionFor(type: string) {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export function getInventoryImageFile(formData: FormData) {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return null;
  }
  return file;
}

export function validateInventoryImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Use a PNG, JPG, or WEBP image.";
  }
  if (file.size > MAX_SIZE) {
    return "Inventory image must be under 5MB.";
  }
  return null;
}

export async function saveInventoryImage(file: File, sku: string) {
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const filename = `inventory-${sku.toLowerCase()}-${Date.now()}.${extensionFor(file.type)}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadsDir, filename), buffer);
  return `/uploads/${filename}`;
}

export async function deleteInventoryImage(imageUrl: string | null | undefined) {
  if (!imageUrl?.startsWith("/uploads/")) {
    return;
  }

  const filename = path.basename(imageUrl);
  if (!filename.startsWith("inventory-")) {
    return;
  }

  await unlink(path.join(process.cwd(), "public", "uploads", filename)).catch(
    () => undefined
  );
}
