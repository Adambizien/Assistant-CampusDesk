import "dotenv/config";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";

let mockMode = "error";
const mockServer = http.createServer((request, response) => {
  if (!request.url?.endsWith("/chat/completions")) {
    response.writeHead(404).end();
    return;
  }
  if (mockMode === "error") {
    response.writeHead(500, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: { message: "Panne simulée pour le test." } }));
    return;
  }
  if (mockMode === "timeout") {
    setTimeout(() => {
      if (!response.destroyed) {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ choices: [{ message: { content: "Réponse tardive." } }] }));
      }
    }, 2000);
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({
    id: "chatcmpl-simulation",
    object: "chat.completion",
    created: 1,
    model: "modele-simule",
    choices: [{ index: 0, message: { role: "assistant", content: "Réponse simulée après réessai." }, finish_reason: "stop" }],
    usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
  }));
});

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve(server.address().port);
    });
  });
}

async function freePort() {
  const server = net.createServer();
  const port = await listen(server);
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitFor(url, attempts = 50) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Le service ${url} n’a pas démarré.`);
}

async function stopChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once("exit", resolve));
  child.kill("SIGTERM");
  const graceful = await Promise.race([
    exited.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), 5000))
  ]);
  if (!graceful && child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    await exited;
  }
}

async function evaluate(send, expression) {
  const reply = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.text);
  return reply.result.value;
}

async function waitForUI(send, predicate, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await evaluate(send, `(() => ({ status: document.querySelector('#status')?.textContent ?? '', disabled: document.querySelector('#submit')?.disabled ?? true, answer: document.querySelector('#answer')?.textContent ?? '' }))()`);
    if (predicate(state)) return state;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("L’interface n’a pas affiché le résultat attendu à temps.");
}

const records = [];
let appProcess;
let chromeProcess;
let socket;
let cacheDirectory;

try {
  const mockPort = await listen(mockServer);
  const appPort = await freePort();
  const chromePort = await freePort();
  const mockUrl = `http://127.0.0.1:${mockPort}/openai/v1`;
  const appUrl = `http://127.0.0.1:${appPort}`;

  appProcess = spawn(process.execPath, ["server.mjs"], {
    stdio: "ignore",
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(appPort),
      GROQ_API_KEY: "dummy-key-only-for-local-mock",
      GROQ_MODEL: "modele-simule",
      GROQ_TIMEOUT_MS: "500",
      CAMPUSDESK_MOCK_GROQ_URL: mockUrl
    }
  });
  await waitFor(`${appUrl}/`);

  cacheDirectory = await mkdtemp(path.join(tmpdir(), "campusdesk-chrome-"));
  const chromeEnv = { ...process.env };
  delete chromeEnv.GROQ_API_KEY;
  delete chromeEnv.OPENAI_API_KEY;
  chromeProcess = spawn("/usr/bin/google-chrome", [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
    `--remote-debugging-port=${chromePort}`, `--user-data-dir=${cacheDirectory}`,
    "--no-first-run", "--no-default-browser-check", "about:blank"
  ], { stdio: "ignore", env: chromeEnv });
  const versionResponse = await waitFor(`http://127.0.0.1:${chromePort}/json/version`);
  await versionResponse.json();
  const targetsResponse = await fetch(`http://127.0.0.1:${chromePort}/json/list`);
  const targets = await targetsResponse.json();
  const page = targets.find(({ type }) => type === "page");
  if (!page) throw new Error("Onglet Chrome de test introuvable.");

  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let commandId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result ?? {});
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++commandId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: appUrl });
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const loaded = await evaluate(send, "Boolean(document.querySelector('#question-form'))");
    if (loaded) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  const submitQuestion = async () => evaluate(send, `(() => { document.querySelector('#question').value = 'Comment exporter les tickets ?'; document.querySelector('#question-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); return true; })()`);

  const failureStarted = Date.now();
  mockMode = "error";
  await submitQuestion();
  const failureState = await waitForUI(send, ({ status, disabled }) => status.includes("Impossible") && !disabled);
  records.push({ scenario: "erreur-api", mockHttpStatus: 500, uiMessage: failureState.status, retryButtonEnabled: !failureState.disabled, elapsedMs: Date.now() - failureStarted });

  mockMode = "success";
  await submitQuestion();
  const errorRetryState = await waitForUI(send, ({ status, disabled }) => status === "Réponse reçue." && !disabled);
  records.push({ scenario: "réessai-après-erreur", uiMessage: errorRetryState.status, answer: errorRetryState.answer, retryButtonEnabled: !errorRetryState.disabled });

  const timeoutStarted = Date.now();
  mockMode = "timeout";
  await submitQuestion();
  const timeoutState = await waitForUI(send, ({ status, disabled }) => status.toLowerCase().includes("délai") && !disabled);
  records.push({ scenario: "delai-depasse", simulatedDelayMs: 2000, configuredClientTimeoutMs: 500, uiMessage: timeoutState.status, retryButtonEnabled: !timeoutState.disabled, elapsedMs: Date.now() - timeoutStarted });

  mockMode = "success";
  await submitQuestion();
  const timeoutRetryState = await waitForUI(send, ({ status, disabled }) => status === "Réponse reçue." && !disabled);
  records.push({ scenario: "réessai-après-delai", uiMessage: timeoutRetryState.status, answer: timeoutRetryState.answer, retryButtonEnabled: !timeoutRetryState.disabled });

  socket.close();
  socket = null;
} finally {
  socket?.close();
  await stopChild(chromeProcess);
  await stopChild(appProcess);
  if (mockServer.listening) await new Promise((resolve) => mockServer.close(resolve));
  if (cacheDirectory) await rm(cacheDirectory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

await writeFile(new URL("./docs/resultats-pannes-jour-4.json", import.meta.url), `${JSON.stringify({ testedAt: new Date().toISOString(), apiCallsSentToGroq: false, note: "Les erreurs ont été simulées avec un serveur local et une clé fictive. Le délai client a été abaissé à 500 ms pour tester rapidement le même chemin que le délai normal de 30 secondes.", results: records }, null, 2)}\n`);
console.log("Panne, délai dépassé et possibilité de réessayer vérifiés dans Chrome.");
