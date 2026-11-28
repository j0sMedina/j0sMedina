import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { THEMES } from "./lib/theme.mjs";
import { renderHeader } from "./render/header.mjs";
import { renderProject } from "./render/projects.mjs";
import { renderStack } from "./render/stack.mjs";

const PROFILE = new URL("../data/profile.json", import.meta.url);

// Writes header / project-N / stack-N SVGs (dark + light) into outDir; returns the paths.
export async function generateStatic(outDir) {
  const profile = JSON.parse(await readFile(PROFILE, "utf8"));
  await mkdir(outDir, { recursive: true });
  const written = [];
  for (const [themeName, theme] of Object.entries(THEMES)) {
    const jobs = [
      ["header", renderHeader(profile, theme)],
      ...profile.projects.map((p, i) => [`project-${i + 1}`, renderProject(p, theme)]),
      ...profile.stack.map((c, i) => [`stack-${i + 1}`, renderStack(c, theme)]),
    ];
    for (const [name, svg] of jobs) {
      const file = join(outDir, `${name}-${themeName}.svg`);
      await writeFile(file, await svg);
      written.push(file);
    }
  }
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = await generateStatic("dist");
  console.log(`Generated ${files.length} static SVGs in dist/`);
}
