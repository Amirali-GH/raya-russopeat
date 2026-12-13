import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const srcDir = process.env.PHOTO_SRC || "/tmp/rusopeat-src";
const outDir = path.resolve("public/images/rusopeat");
const manifestPath = path.resolve("src/data/photo-manifest.json");
const candidates = [480, 640, 768, 960, 1280, 1600];

await mkdir(outDir, { recursive: true });
const files = (await readdir(srcDir)).filter((name) => name.endsWith(".jpg")).sort();
const manifest = {};

for (const file of files) {
  const id = file.replace(/\.jpg$/, "");
  const input = sharp(path.join(srcDir, file)).rotate();
  const meta = await input.metadata();
  const aspect = meta.height / meta.width;
  const maxWidth = Math.min(1600, meta.width, Math.floor(1600 / aspect));
  const widths = candidates.filter((width) => width <= maxWidth);
  if (!widths.includes(maxWidth) && maxWidth >= 320) widths.push(maxWidth);
  widths.sort((a, b) => a - b);

  for (const width of widths) {
    const height = Math.round(width * aspect);
    const pipeline = sharp(path.join(srcDir, file)).rotate().resize(width, height, { fit: "fill" });
    await pipeline.clone().webp({ quality: 76, effort: 4 }).toFile(path.join(outDir, `${id}-${width}.webp`));
    await pipeline.clone().avif({ quality: 48, effort: 4 }).toFile(path.join(outDir, `${id}-${width}.avif`));
  }

  manifest[id] = {
    width: widths.at(-1),
    height: Math.round(widths.at(-1) * aspect),
    widths,
  };
  console.log(`${id} ${meta.width}x${meta.height} -> ${widths.join(",")}`);
}

await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`wrote ${Object.keys(manifest).length} sets`);
