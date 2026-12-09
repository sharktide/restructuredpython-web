"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const script = readFileSync(path.join(__dirname, "../playground/playground.js"), "utf8");

function preview(fetch) {
    const elements = new Map();
    for (const id of ["codeInput","output","parse","copy","clear","reset","status"]) {
        elements.set(id, {value:"",textContent:"",disabled:false,
            addEventListener(name,fn){this[name]=fn;},focus(){},select(){}});
    }
    elements.get("codeInput").value='print("你好 😀")';
    vm.runInNewContext(script,{document:{getElementById:id=>elements.get(id)},fetch,
        AbortController,TextEncoder,setTimeout,clearTimeout,navigator:{clipboard:{writeText:async()=>{}}}});
    return Object.fromEntries(elements);
}

test("sends Unicode source and renders generated code as plain text",async()=>{
    const ui=preview(async(url,init)=>{
        assert.equal(url,"https://restructuredpython-backend.rihaanmeher.com/parse/");
        assert.equal(JSON.parse(init.body).code,'print("你好 😀")');
        assert.equal(init.credentials,"omit");
        return {ok:true,json:async()=>({parsed_code:'<script>alert(1)</script> 😀'})};
    });
    await ui.parse.click();
    assert.equal(ui.output.value,'<script>alert(1)</script> 😀');
    assert.equal(ui.copy.disabled,false);
    assert.equal(ui.parse.disabled,false);
});

test("HTTP failures restore controls and surface a diagnostic",async()=>{
    const ui=preview(async()=>({ok:false,status:503}));
    await ui.parse.click();
    assert.match(ui.status.textContent,/503/);
    assert.equal(ui.parse.disabled,false);
});

test("rejects empty and oversized input before making requests",async()=>{
    let calls=0;
    const ui=preview(async()=>{calls++;});
    ui.codeInput.value=" ";
    await ui.parse.click();
    ui.codeInput.value="😀".repeat(65537);
    await ui.parse.click();
    assert.equal(calls,0);
    assert.match(ui.status.textContent,/limit/);
});

test("clear cancels in-flight results",async()=>{
    let finish;
    const ui=preview(()=>new Promise(resolve=>{finish=resolve;}));
    const pending=ui.parse.click();
    ui.clear.click();
    finish({ok:true,json:async()=>({parsed_code:"stale"})});
    await pending;
    assert.equal(ui.output.value,"");
    assert.equal(ui.parse.disabled,false);
});
