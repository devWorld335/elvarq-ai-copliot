// Captures 1920x1080 stills of the running site through Chrome's DevTools port, for use as video footage.
// Usage: node scripts/capture.mjs <site-origin> <devtools-port>
import fs from "node:fs";

const [origin = "http://192.168.68.129:7731", port = "9334"] = process.argv.slice(2);
const out = new URL("../public/shots/", import.meta.url);
fs.mkdirSync(out, { recursive: true });

const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) pending.get(m.id)(m.result ?? m.error);
};
const send = (method, params = {}) =>
  new Promise((r) => {
    pending.set(++id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evalJs = (expression) => send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });

async function shot(name) {
  const s = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(new URL(`${name}.png`, out), Buffer.from(s.data, "base64"));
  console.log("saved", name);
}

async function open(path, wait = 12000) {
  await send("Page.navigate", { url: origin + path });
  await sleep(wait);
}

async function scrollTo(selector, offset = 0, wait = 3500) {
  await evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + ${offset}); })()`);
  await sleep(wait);
}

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

await open("/");
await shot("hero");
await scrollTo("#how", 40);
await shot("problem");
await scrollTo("#strip", 330, 6000);
await shot("inspector");
await scrollTo("#tools", 0);
await shot("tools");
await scrollTo("#receipts", 0);
await evalJs(`[...document.querySelectorAll('#receipts button')].find(b => b.textContent.includes('Compare'))?.click()`);
await sleep(2500);
await shot("receipts");
await scrollTo("#pricing", 0);
await shot("pricing");
await scrollTo("#security", 0);
await shot("security");

await open("/token/0x7a3f9c2e41b8d05f6e9a1c3b7d2e8f4a6c0b9d1e", 8000);
await shot("token");

await open("/app", 8000);
await shot("app");
// Ask a question so the answer shows tool cards and a receipt.
await evalJs(`(() => { const t = document.querySelector('textarea'); t.focus(); })()`);
await send("Input.insertText", { text: "ETH funding just flipped. Who's positioned?" });
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await sleep(2200);
await shot("app-thinking");
await sleep(9000);
await shot("app-answer");
await evalJs(`(() => { const s = [...document.querySelectorAll('div')].find(d => d.scrollHeight > d.clientHeight + 200 && getComputedStyle(d).overflowY === 'auto'); if (s) s.scrollTop = s.scrollHeight; })()`);
await sleep(1500);
await shot("app-receipt");

await open("/app", 8000);
await evalJs(`(() => { const t = document.querySelector('textarea'); t.focus(); })()`);
await send("Input.insertText", { text: "/check 0x7a3f9c2e41b8d05f6e9a1c3b7d2e8f4a6c0b9d1e" });
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
await sleep(10000);
await shot("app-token");

await evalJs(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Top up')?.click()`);
await sleep(2500);
await shot("topup");

ws.close();
