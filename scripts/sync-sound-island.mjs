import { cp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const source = join(ROOT, "apps/sound-island/dist/public");
const target = join(ROOT, "public/games/sound-island");
if (!existsSync(join(source, "index.html"))) {
  throw new Error("Sound Island static build missing. Run npm --prefix apps/sound-island run build:static first.");
}
const html = await readFile(join(source, "index.html"), "utf8");
if (!html.includes("/games/sound-island/")) throw new Error("Static build does not use the HappyJenny sub-path");
const phonemes = (await readdir(join(source, "assets/phonemes"))).filter((file) => file.endsWith(".mp3"));
if (phonemes.length !== 26) throw new Error(`Expected 26 phoneme audio files, found ${phonemes.length}`);
await rm(target, { recursive: true, force: true });
await mkdir(dirname(target), { recursive: true });
await cp(source, target, { recursive: true });
console.log(`Sound Island exported to public/games/sound-island (${phonemes.length} phonemes).`);
