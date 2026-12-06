"use strict";
document.getElementById("copy-install")?.addEventListener("click", async () => {
  const status = document.getElementById("copy-status");
  try {
    await navigator.clipboard.writeText(document.getElementById("install-command").textContent);
    status.textContent = "Copied.";
  } catch { status.textContent = "Clipboard unavailable. Select and copy the command manually."; }
});
