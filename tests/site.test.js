const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const pages = ["index.html","language.html","compiler.html","plugins.html","playground/index.html"];
test("all local navigation targets exist and page ids are unique", () => {
  for (const page of pages) {
    const html = fs.readFileSync(page,"utf8");
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,page);
    for (const match of html.matchAll(/\bhref="([^"]+)"/g)) {
      const href=match[1];
      if (href.startsWith("#")) assert.ok(ids.includes(href.slice(1)),page+": "+href);
      else if (href.startsWith("/") && !href.startsWith("//")) {
        const [name,hash]=href.slice(1).split("#");
        const target=path.join(name||"index.html", name.endsWith("/")?"index.html":"");
        assert.ok(fs.existsSync(target),page+": "+href);
        if(hash) assert.match(fs.readFileSync(target,"utf8"),new RegExp('id="'+hash+'"'));
      }
    }
    assert.match(html,/Content-Security-Policy/);
  }
});
