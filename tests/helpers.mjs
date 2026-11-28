// Minimal well-formedness check: balanced tags, no stray ampersands.
export function assertXml(svg) {
  if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(svg)) throw new Error("unescaped &");
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  let m;
  const body = svg.replace(/<!--[\s\S]*?-->/g, "").replace(/<style[\s\S]*?<\/style>/g, "<style/>");
  while ((m = re.exec(body))) {
    const [, close, name, , self] = m;
    if (self) continue;
    if (close) { if (stack.pop() !== name) throw new Error("unbalanced </" + name + ">"); }
    else stack.push(name);
  }
  if (stack.length) throw new Error("unclosed: " + stack.join(","));
}
