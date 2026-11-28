import { escapeXml, truncate, wrapSvg } from "../lib/theme.mjs";
import { fontCss } from "../lib/fonts.mjs";
import { layoutChips, chipsSvg } from "../lib/chips.mjs";

export async function renderProject(project, theme) {
  const title = truncate(project.title, 33);
  const subtitle = truncate(project.subtitle, 70);
  const role = truncate(project.role, 100);
  const statusW = Math.ceil(project.status.length * 7.2) + 24;
  const { chips } = layoutChips(project.stack, { x: 40, maxX: 790, wrap: false });
  const css = `${await fontCss([title, subtitle, role, project.status, ...project.stack].join(" ") + "+0123456789")}
.title{font:600 30px 'Cormorant Garamond',Georgia,serif;fill:${theme.text}}
.sub{font:500 14px 'Manrope',system-ui,sans-serif;fill:${theme.textSoft}}
.role{font:500 13px 'Manrope',system-ui,sans-serif;fill:${theme.muted}}
.chip{font:400 12px 'IBM Plex Mono',ui-monospace,monospace;fill:${theme.textSoft}}
.status{font:400 12px 'IBM Plex Mono',ui-monospace,monospace;fill:${theme.accent}}
.card{opacity:0;animation:in .6s ease-out forwards}
@keyframes in{to{opacity:1}}`;
  const body = `<g class="card"><rect width="830" height="170" fill="${theme.bg}"/>
<rect x="0.5" y="0.5" width="829" height="169" fill="none" stroke="${theme.line}"/>
<rect x="40" y="26" width="28" height="1.5" fill="${theme.accent}"/>
<text class="title" x="40" y="66">${escapeXml(title)}</text>
<rect x="${790 - statusW}" y="36" width="${statusW}" height="26" rx="13" fill="none" stroke="${theme.accent}"/>
<text class="status" x="${790 - statusW / 2}" y="53" text-anchor="middle">${escapeXml(project.status)}</text>
<text class="sub" x="40" y="90">${escapeXml(subtitle)}</text>
<text class="role" x="40" y="112">${escapeXml(role)}</text>
${chipsSvg(chips, 128, theme)}</g>`;
  return wrapSvg({
    width: 830, height: 170, body, css,
    title: project.title,
    desc: `${project.title}: ${project.subtitle}. ${project.status}. ${project.role}. Stack: ${project.stack.join(", ")}.`,
  });
}
