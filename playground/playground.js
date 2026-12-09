"use strict";
const source = document.getElementById("codeInput");
const output = document.getElementById("output");
const parse = document.getElementById("parse");
const copy = document.getElementById("copy");
const status = document.getElementById("status");
const example = source.value;
let active = null;
parse.addEventListener("click", async () => {
  const code = source.value;
  if (!code.trim()) { status.textContent = "Enter source code first."; return; }
  if (new TextEncoder().encode(code).length > 256 * 1024) { status.textContent = "Source exceeds the 256 KiB preview limit."; return; }
  active?.abort();
  const controller = new AbortController();
  active = controller;
  const timeout = setTimeout(() => controller.abort(), 30000);
  parse.disabled = true;
  status.textContent = "Transpiling…";
  try {
    const response = await fetch("https://restructuredpython-backend.rihaanmeher.com/parse/", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({code}), signal: controller.signal, credentials: "omit"
    });
    if (!response.ok) throw new Error("Compiler service returned HTTP " + response.status);
    const data = await response.json();
    if (typeof data.parsed_code !== "string") throw new Error("The compiler returned an unexpected response.");
    if (active !== controller) return;
    output.value = data.parsed_code;
    copy.disabled = !output.value;
    status.textContent = "Transpilation complete.";
  } catch (error) {
    if (active === controller) status.textContent = error.name === "AbortError" ? "Request timed out or was canceled." : error.message;
  } finally {
    clearTimeout(timeout);
    if (active === controller) { active = null; parse.disabled = false; }
  }
});
document.getElementById("reset").addEventListener("click", () => { source.value = example; source.focus(); });
document.getElementById("clear").addEventListener("click", () => {
  active?.abort(); active = null; parse.disabled = false;
  output.value = ""; copy.disabled = true; status.textContent = "";
});
copy.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(output.value); status.textContent = "Copied."; }
  catch { output.select(); status.textContent = "Select and copy the output manually."; }
});
source.addEventListener("keydown", event => {
  if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.isComposing) {
    event.preventDefault(); source.setRangeText("    ", source.selectionStart, source.selectionEnd, "end");
  }
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.isComposing) { event.preventDefault(); parse.click(); }
});
