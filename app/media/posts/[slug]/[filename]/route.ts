import { lstat, readFile } from "node:fs/promises";
import path from "node:path";
import { postDirectory } from "@/lib/posts";

const types = new Map([
  [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".png", "image/png"],
  [".webp", "image/webp"], [".gif", "image/gif"], [".avif", "image/avif"],
  [".pdf", "application/pdf"], [".zip", "application/zip"],
]);

export async function GET(_request: Request, { params }: {
  params: Promise<{ slug: string; filename: string }>;
}) {
  const { slug, filename } = await params;
  const directory = postDirectory(slug);
  const type = types.get(path.extname(filename).toLowerCase());
  const missing = new Response(null, { status: 404 });
  if (!directory || !type || /^[.]|[/\\\0]/.test(filename)) return missing;

  const assets = path.join(directory, "assets");
  const file = path.join(assets, filename);
  try {
    // Only serve regular files inside the bundle, without following symlinks.
    if (!(await lstat(directory)).isDirectory() || !(await lstat(assets)).isDirectory()
      || !(await lstat(file)).isFile()) return missing;
    return new Response(new Uint8Array(await readFile(file)), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=3600",
        "Content-Disposition": type.startsWith("image/") ? "inline" : "attachment",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return missing;
    throw error;
  }
}
