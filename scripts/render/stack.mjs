import { escapeXml, wrapSvg } from "../lib/theme.mjs";
import { fontCss } from "../lib/fonts.mjs";
import { layoutChips, chipsSvg, CHIP_H } from "../lib/chips.mjs";

export async function renderStack(category, theme) {
  const { chips, rows } = layoutChips(category.items, { x: 40, maxX: 790, wrap: true });
  const height = 56 + rows * CHIP_H + (rows - 1) * 8 + 20;
  const css = `${await fontCss([category.name, ...category.items].join(" "))}
.cat{font:600 22px 'Cormorant Garamond',Georgia,serif;fill:${theme.text}}
.chip{font:400 12px 'IBM Plex Mono',ui-monospace,monospace;fill:${theme.textSoft}}
.g{opacity:0;animation:in .5s ease-out forwards}
@keyframes in{to{opacity:1}}`;
  const body = `<g class="g"><rect width="830" height="${height}" fill="${theme.bg}"/>
<rect x="40" y="16" width="28" height="1.5" fill="${theme.accent}"/>
<text class="cat" x="40" y="42">${escapeXml(category.name)}</text>
${chipsSvg(chips, 56, theme)}
<rect x="40" y="${height - 1}" width="750" height="1" fill="${theme.line}"/></g>`;
  return wrapSvg({
    width: 830, height, body, css,
    title: category.name,
    desc: `${category.name}: ${category.items.join(", ")}.`,
  });
}
