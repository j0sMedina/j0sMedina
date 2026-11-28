import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const raw = readFileSync(new URL("../data/profile.json", import.meta.url), "utf8");
const p = JSON.parse(raw);

test("profile has 4 projects and 7 stack categories", () => {
  assert.equal(p.projects.length, 4);
  assert.equal(p.stack.length, 7);
});
test("no gamer wording, no email addresses", () => {
  assert.ok(!/gamer/i.test(raw));
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(raw));
});
test("all urls are https", () => {
  for (const u of [p.portfolioUrl, ...p.links.map((l) => l.url), ...p.projects.map((x) => x.url).filter(Boolean)])
    assert.ok(u.startsWith("https://"), u);
});
test("headline is the agreed one", () => {
  assert.equal(p.headline, "Full Stack Web Developer · Systems Engineering student");
});
