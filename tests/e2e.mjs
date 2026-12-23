// 링크나무 통합 시험: API · 통계 잠금 · 화면(headless Chrome)
// 실행: npm run test:e2e   (먼저 빌드한 뒤 이 파일을 돌린다)
// - 실제 데이터와 섞이지 않게 MONGODB_DB=linknamu_test 로 서버를 띄우고, 시작 · 끝에 그 DB 를 비운다
// - Chrome 이 없으면 화면 시험만 건너뛴다 (CHROME_PATH 로 위치 지정 가능)
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const require = createRequire(join(root, "package.json"));
const { MongoClient } = require("mongodb");

if (existsSync(join(root, ".env.local"))) process.loadEnvFile(join(root, ".env.local"));
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI 가 없습니다 (.env.local 또는 환경 변수)");

const PORT = 3199;
const BASE = `http://localhost:${PORT}`;
const TEST_DB = "linknamu_test";
const AUTH = { user: "e2e", password: "e2e-pass" };
const basic = (u, p) => "Basic " + Buffer.from(`${u}:${p}`).toString("base64");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 결과 모음 ----------
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

// 포트에 이미 다른 서버(실제 DB 를 쓰는 dev 서버 등)가 떠 있으면 그쪽에 시험 클릭이 들어가므로 멈춘다
if (await fetch(BASE).then(() => true).catch(() => false)) {
  console.error(`포트 ${PORT} 에 이미 서버가 떠 있습니다. 끄고 다시 실행하세요.`);
  process.exit(1);
}

// ---------- 시험용 DB 비우기 (인덱스는 남기고 문서만) ----------
const mongo = await new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).connect();
const testDb = mongo.db(TEST_DB);
async function resetDb() {
  await testDb.collection("clicks").deleteMany({});
  await testDb.collection("click_guards").deleteMany({});
}
await resetDb();

// ---------- 서버 띄우기 ----------
const server = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], {
  cwd: root,
  env: { ...process.env, MONGODB_DB: TEST_DB, STATS_USER: AUTH.user, STATS_PASSWORD: AUTH.password },
  stdio: "ignore",
});
let chrome, chromeProfile;

try {
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    if (await fetch(BASE).then((r) => r.ok).catch(() => false)) break;
  }

  // ---------- 1. API ----------
  const counts = () => fetch(`${BASE}/api/clicks`).then((r) => r.json());
  const post = (id, ip) =>
    fetch(`${BASE}/api/clicks`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
      body: JSON.stringify({ id }),
    }).then(async (r) => ({ status: r.status, body: await r.json() }));

  const c0 = await counts();
  check("API 처음 값은 모두 0", c0.github === 0 && c0.cafe === 0 && c0.email === 0, JSON.stringify(c0));
  check("API 첫 클릭은 센다", (await post("github", "203.0.113.1")).body.counted === true);
  check("API 같은 IP 반복은 세지 않는다", (await post("github", "203.0.113.1")).body.counted === false);
  check("API 다른 IP 는 센다", (await post("github", "203.0.113.2")).body.counted === true);
  await Promise.all([11, 12, 13, 14, 15].map((n) => post("cafe", `198.51.100.${n}`)));
  const c1 = await counts();
  check("API 결과: github 2, cafe 동시 5건 = 5", c1.github === 2 && c1.cafe === 5, JSON.stringify(c1));
  check("API 모르는 링크 id 는 400", (await post("hack", "203.0.113.9")).status === 400);

  // ---------- 2. 통계 잠금 ----------
  const statusOf = (path, auth) =>
    fetch(BASE + path, { headers: auth ? { Authorization: auth } : {} }).then((r) => r.status);
  check("잠금: /stats 인증 없음 → 401", (await statusOf("/stats")) === 401);
  check("잠금: /stats 틀린 비밀번호 → 401", (await statusOf("/stats", basic(AUTH.user, "wrong"))) === 401);
  check("잠금: /stats 맞는 비밀번호 → 200", (await statusOf("/stats", basic(AUTH.user, AUTH.password))) === 200);
  check("잠금: 통계 API 인증 없음 → 401", (await statusOf("/api/clicks/stats")) === 401);
  const statsRes = await fetch(`${BASE}/api/clicks/stats`, { headers: { Authorization: basic(AUTH.user, AUTH.password) } });
  const stats = await statsRes.json();
  const today = stats.days?.at(-1);
  check(
    "통계 API: 오늘 수가 전체 수와 같음",
    statsRes.status === 200 && stats.links.github.at(-1) === 2 && stats.links.cafe.at(-1) === 5,
    `${today} ${JSON.stringify(stats.links)}`,
  );
  check("잠금: 메인 페이지는 공개 → 200", (await statusOf("/")) === 200);

  // ---------- 3. 화면 (headless Chrome) ----------
  const chromePath = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].find((p) => p && existsSync(p));

  if (!chromePath) {
    console.log("SKIP  화면 시험 (Chrome 을 찾지 못함, CHROME_PATH 로 지정)");
  } else {
    const DEBUG_PORT = 9339;
    chromeProfile = mkdtempSync(join(tmpdir(), "linknamu-e2e-"));
    chrome = spawn(chromePath, [
      "--headless=new", `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${chromeProfile}`,
      "--window-size=420,860", "--no-first-run", "about:blank",
    ]);
    let wsUrl;
    for (let i = 0; i < 40 && !wsUrl; i++) {
      await sleep(250);
      const list = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`).then((r) => r.json()).catch(() => []);
      wsUrl = list.find((t) => t.type === "page")?.webSocketDebuggerUrl;
    }
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => (ws.onopen = r));
    let seq = 0;
    const pending = new Map();
    let delayGet = 0; // GET /api/clicks 를 일부러 늦춰 '받기 전' 상태를 붙잡는다
    const send = (method, params = {}) =>
      new Promise((r) => {
        const id = ++seq;
        pending.set(id, r);
        ws.send(JSON.stringify({ id, method, params }));
      });
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && pending.has(msg.id)) return pending.get(msg.id)(msg), pending.delete(msg.id);
      if (msg.method === "Fetch.requestPaused") {
        const { request, requestId } = msg.params;
        const wait = request.method === "GET" && request.url.endsWith("/api/clicks") ? delayGet : 0;
        setTimeout(() => send("Fetch.continueRequest", { requestId }), wait);
      }
      // 로그인 창 = 사용자가 아이디 · 비밀번호를 넣는 것과 같다
      if (msg.method === "Fetch.authRequired")
        send("Fetch.continueWithAuth", {
          requestId: msg.params.requestId,
          authChallengeResponse: { response: "ProvideCredentials", username: AUTH.user, password: AUTH.password },
        });
    };
    const evalJs = async (expression) =>
      (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.result.value;
    const readCards = `[...document.querySelectorAll("li a")].map(a => { const s = a.querySelector("span");
      return { text: s.textContent, pulse: s.className.includes("animate-pulse") }; })`;
    const apiCounts = () => evalJs(`fetch("/api/clicks").then(r => r.json())`);

    await send("Page.enable");
    await send("Fetch.enable", { handleAuthRequests: true, patterns: [{ urlPattern: "*" }] });

    // 받기 전: 0회 + 깜빡임
    delayGet = 1500;
    await send("Page.navigate", { url: BASE + "/" });
    await sleep(800);
    const before = await evalJs(readCards);
    check("화면: 받기 전 모두 0회", before.length === 3 && before.every((c) => c.text === "0회"), before.map((c) => c.text).join(","));
    check("화면: 받기 전 깜빡임", before.every((c) => c.pulse));
    await sleep(2000);
    delayGet = 0;
    const after = await evalJs(readCards);
    const s0 = await apiCounts();
    check("화면: 받은 뒤 깜빡임 멈춤", after.every((c) => !c.pulse));
    check("화면: 받은 뒤 서버 값 표시", after[0].text === `${s0.github}회` && after[1].text === `${s0.cafe}회`, after.map((c) => c.text).join(","));

    // 클릭 → +1, 바로 3번 더 → 그대로 (email 카드: 같은 탭에서 mailto 라 새 탭이 안 생김)
    await evalJs(`document.querySelectorAll("li a")[2].click()`);
    await sleep(1500);
    const s1 = await apiCounts();
    check("화면: 클릭 1번 → 화면 +1", (await evalJs(readCards))[2].text === `${s0.email + 1}회`);
    check("화면: 클릭 1번 → 서버 +1", s1.email === s0.email + 1, `${s0.email} → ${s1.email}`);
    for (let i = 0; i < 3; i++) await evalJs(`document.querySelectorAll("li a")[2].click()`);
    await sleep(1500);
    check("화면: 반복 3번 → 화면 그대로", (await evalJs(readCards))[2].text === `${s0.email + 1}회`);
    check("화면: 반복 3번 → 서버 그대로", (await apiCounts()).email === s0.email + 1);

    // 통계 화면 (로그인 창에 맞는 비밀번호를 넣은 상태)
    await send("Page.navigate", { url: BASE + "/stats" });
    await sleep(2500);
    const totals = await evalJs(`[...document.querySelectorAll("main li")].map(li => li.querySelector("div span:last-child").textContent)`);
    check("화면: 통계 7일 합계", totals?.[0] === "7일 2회" && totals?.[1] === "7일 5회", JSON.stringify(totals));
    ws.close();
  }
} finally {
  server.kill();
  chrome?.kill();
  await resetDb().catch(() => {});
  await mongo.close();
  if (chromeProfile) {
    await sleep(500);
    rmSync(chromeProfile, { recursive: true, force: true, maxRetries: 5 });
  }
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} 통과${failed ? ` — FAIL ${failed}개` : ""}`);
process.exit(failed ? 1 : 0);
