import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 150000;

// Returns a problem description, or null when the SVG text is well-formed enough.
export function xmlProblem(svg) {
  if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(svg)) return "unescaped &";
  const body = svg.replace(/<!--[\s\S]*?-->/g, "").replace(/<style[\s\S]*?<\/style>/g, "<style/>");
  const stack = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, close, name, , self] = m;
    if (self) continue;
    if (close) { if (stack.pop() !== name) return `unbalanced </${name}>`; }
    else stack.push(name);
  }
  return stack.length ? "unclosed: " + stack.join(",") : null;
}

// Checks every *.svg in dir: size, well-formed, reduced-motion, no external URLs, no forbidden names.
export async function verifyDir(dir, forbidden) {
  const errors = [];
  const files = (await readdir(dir)).filter((f) => f.endsWith(".svg"));
  if (!files.length) errors.push(`${dir}: no SVG files`);
  const banned = forbidden.map((s) => s.trim().toLowerCase()).filter(Boolean);
  for (const f of files) {
    const svg = await readFile(join(dir, f), "utf8");
    if (Buffer.byteLength(svg) >= MAX_BYTES) errors.push(`${f}: size ${Buffer.byteLength(svg)} exceeds ${MAX_BYTES}`);
    const problem = xmlProblem(svg);
    if (problem) errors.push(`${f}: ${problem}`);
    if (!svg.includes("prefers-reduced-motion")) errors.push(`${f}: missing prefers-reduced-motion`);
    if (/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(svg)) errors.push(`${f}: external URL`);
    const lower = svg.toLowerCase();
    for (const b of banned) if (lower.includes(b)) errors.push(`${f}: contains forbidden name`); // never echo the name
  }
  return { ok: errors.length === 0, errors };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? "dist";
  const { ok, errors } = await verifyDir(dir, (process.env.FORBIDDEN_NAMES ?? "").split(","));
  if (!process.env.FORBIDDEN_NAMES) console.warn("FORBIDDEN_NAMES not set: privacy name check skipped.");
  for (const e of errors) console.error(e);
  console.log(ok ? `verify-output: ${dir} OK` : "verify-output: FAILED");
  process.exit(ok ? 0 : 1);
}
