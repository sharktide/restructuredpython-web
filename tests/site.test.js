const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const pages = ["index.html","language.html","compiler.html","plugins.html","playground/index.html"];
const origin = "https://example.test/preview/";
function localTarget(page, href) {
  const url = new URL(href, origin + page);
  if (url.origin !== new URL(origin).origin) return null;
  assert.ok(url.pathname.startsWith("/preview/"), page + ": URL escapes deployment directory: " + href);
  let target = url.pathname.slice("/preview/".length);
  if (!target || target.endsWith("/")) target += "index.html";
  return {target, hash: url.hash.slice(1)};
}
test("all local links and assets work under a deployment prefix", () => {
  for (const page of [...pages,"download.html","docs.html","playground.html","index-l.html"]) {
    const html = fs.readFileSync(page,"utf8");
    const ids = [...html.matchAll(/\\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,page);
    for (const match of html.matchAll(/\\b(?:href|src)="([^"]+)"/g)) {
      const local = localTarget(page,match[1]);
      if (!local) continue;
      assert.ok(fs.existsSync(local.target),page+": "+match[1]);
      if(local.hash) assert.ok(fs.readFileSync(local.target,"utf8").includes('id="'+local.hash+'"'));
    }
  }
});
test("every main page has shared styling and links to all main pages", () => {
  for (const page of pages) {
    const html = fs.readFileSync(page,"utf8");
    assert.match(html,/Content-Security-Policy/);
    const nav=html.match(/<nav[^>]*aria-label="Main navigation"[\\s\\S]*?<\\/nav>/)[0];
    const links=[...nav.matchAll(/href="([^"]+)"/g)].map(m=>localTarget(page,m[1])?.target);
    for(const destination of pages) assert.ok(links.includes(destination),page+": missing "+destination);
    const css=html.match(/<link rel="stylesheet" href="([^"]+)"/)[1];
    assert.equal(localTarget(page,css).target,"styles.css");
    assert.equal((nav.match(/aria-current="page"/g)||[]).length,1,page);
  }
});
