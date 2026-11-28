import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import subsetFont from "subset-font";

const require = createRequire(import.meta.url);
const fontsource = (pkg, file) => require.resolve(`${pkg}/files/${file}`);

// family, weight, woff2 file (latin subset)
const FACES = [
  ["Cormorant Garamond", 600, fontsource("@fontsource/cormorant-garamond", "cormorant-garamond-latin-600-normal.woff2")],
  ["Manrope", 500, fontsource("@fontsource/manrope", "manrope-latin-500-normal.woff2")],
  ["Manrope", 700, fontsource("@fontsource/manrope", "manrope-latin-700-normal.woff2")],
  ["IBM Plex Mono", 400, fontsource("@fontsource/ibm-plex-mono", "ibm-plex-mono-latin-400-normal.woff2")],
];

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const cache = new Map();

// Embedded @font-face rules, subset to the glyphs in `text` (+ printable ASCII).
export async function fontCss(text) {
  const chars = [...new Set(ASCII + String(text))].join("");
  if (cache.has(chars)) return cache.get(chars);
  const rules = await Promise.all(FACES.map(async ([family, weight, file]) => {
    const sub = await subsetFont(await readFile(file), chars, { targetFormat: "woff2" });
    return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${Buffer.from(sub).toString("base64")}) format('woff2')}`;
  }));
  const css = rules.join("\n");
  cache.set(chars, css);
  return css;
}
