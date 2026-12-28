import { auth } from "@/lib/auth";
import { readImage } from "@/lib/image-storage";

const FILE_NAME = /^(inventory|logo)-[a-z0-9-]+\.(png|jpg|webp|svg)$/;

const CONTENT_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

/** Serves images from the private bucket. Item photos need a login; the logo doesn't. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = FILE_NAME.exec(file);
  if (!match) return notFound();

  const isLogo = match[1] === "logo";
  if (!isLogo && !(await auth())?.user) {
    return new Response("Sign in to view this image.", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const image = await readImage(file);
  if (!image) return notFound();

  return new Response(image, {
    headers: {
      "Content-Type": CONTENT_TYPES[match[2]],
      // Every upload gets a new file name, so a cached copy is never outdated.
      "Cache-Control": `${isLogo ? "public" : "private"}, max-age=86400`,
      "X-Content-Type-Options": "nosniff",
      // Stops scripts inside an SVG logo from running if it is opened directly.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}

function notFound() {
  return new Response("Image not found.", {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}
