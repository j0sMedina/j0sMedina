import { readFile } from "node:fs/promises";
import { escapeXml, wrapSvg } from "../lib/theme.mjs";
import { fontCss } from "../lib/fonts.mjs";

const EMBLEM = new URL("../../assets/emblem-gold.png", import.meta.url);

export async function renderHeader(profile, theme) {
  const emblem = (await readFile(EMBLEM)).toString("base64");
  const text = [profile.name, profile.headline, profile.taglineEs, "Portfolio →"].join(" ");
  const css = `${await fontCss(text)}
.name{font:600 64px 'Cormorant Garamond',Georgia,serif;font-variant-numeric:lining-nums;fill:${theme.text}}
.head{font:500 20px 'Manrope',system-ui,sans-serif;fill:${theme.textSoft}}
.es{font:400 13px 'IBM Plex Mono',ui-monospace,monospace;fill:${theme.muted}}
.btn{font:700 14px 'Manrope',system-ui,sans-serif;fill:${theme.bg}}
.fade{animation:fade .7s ease-out .1s backwards}
@keyframes fade{from{opacity:0}}`;
  const body = `<rect width="830" height="260" fill="${theme.bg}"/>
<rect x="0.5" y="0.5" width="829" height="259" fill="none" stroke="${theme.line}"/>
<rect x="40" y="40" width="40" height="1.5" fill="${theme.accent}"/>
<image class="fade" href="data:image/png;base64,${emblem}" x="40" y="62" width="102" height="129"/>
<text class="name" x="176" y="118">${escapeXml(profile.name)}</text>
<text class="head" x="178" y="154">${escapeXml(profile.headline)}</text>
<text class="es" x="178" y="184">${escapeXml(profile.taglineEs)}</text>
<rect x="178" y="206" width="132" height="32" rx="16" fill="${theme.accent}"/>
<text class="btn" x="244" y="226" text-anchor="middle">Portfolio →</text>`;
  return wrapSvg({
    width: 830, height: 260, body, css,
    title: `${profile.name} — ${profile.headline}`,
    desc: `Profile header for ${profile.name}: ${profile.headline}.`,
  });
}
