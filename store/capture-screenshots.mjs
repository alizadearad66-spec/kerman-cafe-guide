// Captures 1080x1920 phone screenshots of the built site for the store listing.
// Usage: node store/capture-screenshots.mjs http://127.0.0.1:4180/
import { spawn } from "node:child_process";
import { mkdtemp, writeFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const URL_TO_OPEN = process.argv[2] || "http://127.0.0.1:4180/";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9333;
const OUT = path.resolve("store/screenshots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await mkdir(OUT, { recursive: true });
const profile = await mkdtemp(path.join(tmpdir(), "kerman-shots-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

let targets = null;
for (let i = 0; i < 40; i++) {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    const list = await res.json();
    targets = list.filter((t) => t.type === "page");
    if (targets.length) break;
  } catch {}
  await sleep(250);
}
if (!targets || !targets.length) throw new Error("Chrome DevTools endpoint did not start");

const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve);
  ws.addEventListener("error", reject);
});

let nextId = 1;
const pending = new Map();
ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  }
});
function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: 360,
  height: 640,
  deviceScaleFactor: 3,
  mobile: true,
});
await send("Emulation.setTouchEmulationEnabled", { enabled: true });
await send("Page.navigate", { url: URL_TO_OPEN });
await sleep(5000);

async function shot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  await writeFile(path.join(OUT, name), Buffer.from(data, "base64"));
  console.log("saved", name);
}
async function evaluate(expression) {
  const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) console.error("evaluate failed:", expression, res.exceptionDetails.text);
  return res.result ? res.result.value : undefined;
}

await shot("01-home.png");

await evaluate(`(() => { const el = document.getElementById('discover'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); return window.scrollY; })()`).then((y) => console.log("discover scrollY", y));
await sleep(1200);
await shot("02-cafes.png");

await evaluate(`window.scrollTo(0, 0)`);
await sleep(300);
await evaluate(`document.querySelector('.cafe-card [data-open]').click();`);
await sleep(1200);
await shot("03-detail.png");
await evaluate(`document.querySelector('.modal-close')?.click();`);
await sleep(400);

await evaluate(`(() => { const el = document.getElementById('map'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); return window.scrollY; })()`).then((y) => console.log("map scrollY", y));
await sleep(2500);
await shot("04-map.png");

ws.close();
chrome.kill();
await sleep(500);
await rm(profile, { recursive: true, force: true }).catch(() => {});
