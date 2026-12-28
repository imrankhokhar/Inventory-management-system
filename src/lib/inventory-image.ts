import { deleteImage, saveImage } from "@/lib/image-storage";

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
  const safeSku = sku.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return saveImage(file, `inventory-${safeSku}-${Date.now()}.${extensionFor(file.type)}`);
}

export async function deleteInventoryImage(imageUrl: string | null | undefined) {
  await deleteImage(imageUrl, "inventory");
}
