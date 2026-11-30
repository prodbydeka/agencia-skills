#!/usr/bin/env node
// SKILL CREATOR: local app that turns a reference creator into a categorized style breakdown,
// a trained editing skill, and (SCRIPT CREATOR) new scripts built on the style's structure.
//   node skill-creator/server.mjs   ->  http://localhost:5190
// Mechanical steps run here (python worker py/sc.py). AI steps are done by Claude Code following
// .claude/skills/skill-creator-app/SKILL.md. Google sign-in (allow-list) when configured in config.local.json.

import http from "node:http";
import crypto from "node:crypto";
import { spawn, execFile, execFileSync } from "node:child_process";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(APP, "..");
const PROJECTS = path.join(APP, "projects");
const SCRIPTS = path.join(APP, "scripts");
const DATA = path.join(APP, ".data");
const UI = path.join(APP, "ui");
const argPort = process.argv.indexOf("--port");
const PORT = Number(argPort > 0 ? process.argv[argPort + 1] : process.env.PORT) || 5190;
const HOST = process.env.HOST || "127.0.0.1";
for (const d of [PROJECTS, SCRIPTS, DATA]) fs.mkdirSync(d, { recursive: true });
const VERSION = (() => { try { return fs.readFileSync(path.join(APP, "VERSION"), "utf8").trim(); } catch { return "dev"; } })();

// ---------- tools (portable: works on any Mac) ----------
// Usual install folders go before the inherited PATH so Homebrew/python.org tools win over macOS stubs.
const HOME = os.homedir();
const pyUserBins = (() => { try { return fs.readdirSync(path.join(HOME, "Library/Python")).map((v) => path.join(HOME, "Library/Python", v, "bin")); } catch { return []; } })();
const TOOL_PATH = [path.dirname(process.execPath), "/opt/homebrew/bin", "/usr/local/bin", "/Library/Frameworks/Python.framework/Versions/Current/bin",
  path.join(HOME, ".local/bin"), path.join(HOME, "bin"), ...pyUserBins, process.env.PATH || ""].join(":");
function findPython() {
  const cands = [process.env.SC_PYTHON, readJSONEarly(path.join(APP, "config.local.json"))?.python, "python3.13", "python3.12", "python3.11", "python3"].filter(Boolean);
  for (const c of cands) {
    try {
      const out = execFileSync(c, ["-c", "import sys;print(sys.executable);print(int(sys.version_info[:2]>=(3,11)))"], { env: { ...process.env, PATH: TOOL_PATH }, encoding: "utf8" });
      const [exe, modern] = out.trim().split("\n");
      return { exe, flags: modern === "1" ? ["-P"] : [] }; // -P (3.11+): never import from the script's folder
    } catch { /* try the next one */ }
  }
  return { exe: "python3", flags: [] };
}
function readJSONEarly(p) { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } }
const PYTHON = findPython();
const WORKER_ENV = { ...process.env, PATH: TOOL_PATH, SC_NODE: process.execPath };

const exists = (p) => fs.existsSync(p);
const readJSON = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const writeJSON = (p, v) => { fs.writeFileSync(p + ".tmp", JSON.stringify(v, null, 2)); fs.renameSync(p + ".tmp", p); };

// ---------- config + auth ----------
// config.local.json (gitignored): { "googleClientId": "...apps.googleusercontent.com", "allowedEmails": [...] }
const CONFIG_PATH = path.join(APP, "config.local.json");
if (!exists(CONFIG_PATH)) {
  // Google login stays off until googleClientId is set; allowedEmails lists who may sign in.
  writeJSON(CONFIG_PATH, { googleClientId: "", allowedEmails: [] });
}
const config = () => readJSON(CONFIG_PATH, {});
const authEnabled = () => Boolean(config().googleClientId);
// Local token for Claude (curl) and the FigJam plugin: header X-SC-Token
const TOKEN_PATH = path.join(DATA, "token");
if (!exists(TOKEN_PATH)) fs.writeFileSync(TOKEN_PATH, crypto.randomBytes(24).toString("hex"), { mode: 0o600 });
const TOKEN = fs.readFileSync(TOKEN_PATH, "utf8").trim();
const SESSIONS_PATH = path.join(DATA, "sessions.json");
const sessions = readJSON(SESSIONS_PATH, {});
const SESSION_DAYS = 30;

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split("=")).filter((p) => p[0]).map(([k, ...v]) => [k, v.join("=")]));
}
function currentUser(req) {
  if (req.headers["x-sc-token"] && crypto.timingSafeEqual(Buffer.from(String(req.headers["x-sc-token"]).padEnd(64).slice(0, 64)), Buffer.from(TOKEN.padEnd(64).slice(0, 64)))) {
    return { email: "token", via: "token" };
  }
  const s = sessions[cookies(req).sc_session];
  if (s && s.exp > Date.now() && (config().allowedEmails || []).includes(s.email)) return { email: s.email, name: s.name, picture: s.picture, via: "google" };
  return null;
}
let googleKeys = { at: 0, keys: [] };
async function googleJwks() {
  if (Date.now() - googleKeys.at < 3600e3 && googleKeys.keys.length) return googleKeys.keys;
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  googleKeys = { at: Date.now(), keys: (await r.json()).keys || [] };
  return googleKeys.keys;
}
// Verify a Google Identity Services ID token locally (RS256 signature + iss/aud/exp/email_verified).
async function verifyGoogleIdToken(idToken) {
  const [h, p, sig] = String(idToken).split(".");
  if (!h || !p || !sig) throw new Error("token inválido");
  const header = JSON.parse(Buffer.from(h, "base64url").toString());
  const payload = JSON.parse(Buffer.from(p, "base64url").toString());
  const jwk = (await googleJwks()).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("llave de Google desconocida");
  const ok = crypto.verify("RSA-SHA256", Buffer.from(`${h}.${p}`), crypto.createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(sig, "base64url"));
  if (!ok) throw new Error("firma inválida");
  if (!["accounts.google.com", "https://accounts.google.com"].includes(payload.iss)) throw new Error("emisor inválido");
  if (payload.aud !== config().googleClientId) throw new Error("client id no coincide");
  if (payload.exp * 1000 < Date.now()) throw new Error("token vencido");
  if (!payload.email_verified) throw new Error("correo no verificado");
  return payload;
}

// ---------- notifications (macOS) ----------
function notify(title, message) {
  if (process.platform !== "darwin") return;
  const esc = (s) => String(s).replace(/["\\]/g, "");
  execFile("osascript", ["-e", `display notification "${esc(message)}" with title "${esc(title)}" sound name "Glass"`], () => {});
}

// ---------- pipeline definition ----------
// kind: auto = run here, ai = Claude does it, user = the user does it in the app or in Figma.
const STEPS = [
  { id: "scan", kind: "auto", label: "Escanear perfil", needs: [], out: "scan.done" },
  { id: "previews", kind: "auto", label: "Bajar previews", needs: ["scan"], out: "previews.done" },
  { id: "select", kind: "ai", label: "Elegir 20+ videos", needs: ["previews"], out: "selection.json",
    // Claude proposes, the user confirms (and can add/remove videos) before anything is downloaded
    review: (d) => readJSON(path.join(d, "selection.json"))?.confirmed ? null : "Revisa y confirma la selección" },
  { id: "download", kind: "auto", label: "Preparar references", needs: ["select"], out: "download.done" },
  { id: "analyze", kind: "auto", label: "Transcribir y medir ritmo", needs: ["download"], out: "analyze.done" },
  { id: "frames", kind: "auto", label: "Extraer frames", needs: ["download"], out: "frames.done" },
  { id: "shots", kind: "ai", label: "Elegir y categorizar screenshots", needs: ["frames"], out: "shots.json" },
  { id: "apply", kind: "auto", label: "Guardar screenshots", needs: ["shots"], out: "apply.done" },
  { id: "describe", kind: "ai", label: "Describir categorías", needs: ["apply"], out: "categories.json" },
  { id: "structure", kind: "ai", label: "Estructura de guion", needs: ["analyze", "describe"], out: "structure.json" },
  { id: "skill", kind: "ai", label: "Crear la skill", needs: ["structure"], out: "skill.json" },
  { id: "figma", kind: "user", label: "Armar FigJam", needs: ["describe"], out: "figma.json" },
];
const AI_PROMPT = {
  scan: "escanear perfil", select: "elegir videos", shots: "screenshots",
  describe: "describir categorías", structure: "estructura de guion", skill: "crear skill",
};

const DEFAULT_CATEGORIES = [
  { id: "01", name: "On Screen Text (Captions)" },
  { id: "02", name: "B-Roll + Text" },
  { id: "03", name: "Illustrations + Text Animations" },
  { id: "04", name: "Background + Text" },
  { id: "05", name: "Text Animations" },
  { id: "06", name: "Illustration Animations" },
];
// Long-form YouTube (vlogs, lifestyle): the user's six categories plus the treatments long videos add.
const LONG_EXTRA_CATEGORIES = [
  { id: "07", name: "Títulos e intro (cold open, título del video)" },
  { id: "08", name: "Lower thirds, nombres y ubicaciones" },
  { id: "09", name: "Mapas, rutas y viajes" },
  { id: "10", name: "Capítulos y separadores" },
  { id: "11", name: "Transiciones" },
  { id: "12", name: "Color y look (grade, LUT, grano)" },
  { id: "13", name: "Encuadres y cámara (A-roll, POV, timelapse)" },
  { id: "14", name: "End screen y CTA" },
];
const URL_OK = /instagram\.com|tiktok\.com|youtube\.com|youtu\.be/i;
const platformOf = (u) => /tiktok/i.test(u) ? "tiktok" : /youtube\.com|youtu\.be/i.test(u) ? "youtube" : "instagram";
// vertical (reels/tiktoks/shorts) vs long horizontal (YouTube videos), read from the best reference link
function formatOf(bestUrl) {
  if (/youtube\.com\/shorts\//i.test(bestUrl)) return "short";
  if (/youtube\.com\/(watch|live)|youtu\.be\//i.test(bestUrl)) return "long";
  return "short";
}
function handleFrom(url) {
  const yt = url.match(/youtube\.com\/(?:@([A-Za-z0-9._-]+)|(?:channel|c|user)\/([A-Za-z0-9._-]+))/);
  if (yt) return yt[1] || yt[2];
  const tt = url.match(/tiktok\.com\/@([A-Za-z0-9._]+)/);
  if (tt) return tt[1];
  const ig = url.match(/instagram\.com\/([A-Za-z0-9._]+)/);
  if (ig && !["reel", "reels", "p", "stories", "explore"].includes(ig[1])) return ig[1];
  return null;
}
function slugify(s) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "creador";
}

const jobs = new Map(); // `${slug}:${step}` -> child
const pdir = (slug) => path.join(PROJECTS, slug);

function stepStatus(slug, step) {
  const d = pdir(slug);
  if (jobs.has(`${slug}:${step.id}`)) return "running";
  if (exists(path.join(d, step.out))) return step.review && step.review(d) ? "waiting_user" : "done";
  if (exists(path.join(d, `${step.id}.needs_claude`))) return "waiting_ai";
  if (exists(path.join(d, `${step.id}.error`))) return "error";
  const ready = step.needs.every((n) => stepStatus(slug, STEPS.find((s) => s.id === n)) === "done");
  if (!ready) return "blocked";
  return step.kind === "auto" ? "ready" : step.kind === "ai" ? "waiting_ai" : "waiting_user";
}

function projectView(slug) {
  const d = pdir(slug);
  const proj = readJSON(path.join(d, "project.json"));
  if (!proj) return null;
  const steps = STEPS.map((s) => ({
    id: s.id, kind: s.kind, label: s.label, status: stepStatus(slug, s),
    review: s.review && exists(path.join(d, s.out)) ? s.review(d) : null,
    prompt: AI_PROMPT[s.id] ? `Corre SKILL CREATOR, paso "${AI_PROMPT[s.id]}", proyecto ${slug}` : null,
  }));
  const shots = readJSON(path.join(d, "shots.json"));
  const categories = readJSON(path.join(d, "categories.json"));
  return {
    ...proj,
    steps,
    candidates: readJSON(path.join(d, "candidates.json")),
    selection: readJSON(path.join(d, "selection.json")),
    references: readJSON(path.join(d, "references.json")),
    sheets: readJSON(path.join(d, "sheets.json")),
    shots,
    shotsDirty: exists(path.join(d, "shots.dirty")),
    categories,
    // one normalized list: described categories > categories picked with the shots > the seed list
    categoryList: categories?.categories || shots?.categories || proj.seedCategories || [],
    palette: readJSON(path.join(d, "palette.json")),
    pacing: readJSON(path.join(d, "pacing.json")),
    structure: readJSON(path.join(d, "structure.json")),
    skill: readJSON(path.join(d, "skill.json")),
    figma: readJSON(path.join(d, "figma.json")),
    hasBest: exists(path.join(d, "reference", "best.mp4")),
    hasBestStrip: exists(path.join(d, "reference", "best_strip.jpg")),
  };
}

function listProjects() {
  return fs.readdirSync(PROJECTS).filter((s) => exists(path.join(pdir(s), "project.json"))).map((slug) => {
    const v = projectView(slug);
    const done = v.steps.filter((s) => s.status === "done").length;
    return { slug, creatorName: v.creator.name, styleName: v.styleName, platform: v.creator.platform, format: v.format || "short",
      createdAt: v.createdAt, progress: done / v.steps.length, hasStructure: Boolean(v.structure),
      current: v.steps.find((s) => s.status !== "done") || null };
  }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

function runStep(slug, stepId) {
  const key = `${slug}:${stepId}`;
  if (jobs.has(key)) return false;
  const d = pdir(slug);
  fs.rmSync(path.join(d, `${stepId}.error`), { force: true });
  fs.rmSync(path.join(d, `${stepId}.needs_claude`), { force: true });
  if (stepId === "download") {
    const proj = readJSON(path.join(d, "project.json"));
    proj.referencesDir = `${proj.creator.name} References`;
    writeJSON(path.join(d, "project.json"), proj);
  }
  if (stepId === "apply") fs.rmSync(path.join(d, "shots.dirty"), { force: true });
  fs.mkdirSync(path.join(d, "logs"), { recursive: true });
  const out = fs.openSync(path.join(d, "logs", `${stepId}.log`), "w");
  const child = spawn(PYTHON.exe, [...PYTHON.flags, path.join(APP, "py", "sc.py"), stepId, d], {
    cwd: APP, stdio: ["ignore", out, out], env: WORKER_ENV,
  });
  jobs.set(key, child);
  child.on("exit", (code) => {
    jobs.delete(key);
    fs.closeSync(out);
    // exit 3 = the worker can't do it alone (e.g. Instagram blocks anonymous profile listing): Claude's turn
    if (code === 3) fs.writeFileSync(path.join(d, `${stepId}.needs_claude`), new Date().toISOString());
    else if (code !== 0) fs.writeFileSync(path.join(d, `${stepId}.error`), `exit ${code}`);
  });
  return true;
}

// ---------- SCRIPT CREATOR ----------
const sdir = (id) => path.join(SCRIPTS, id);
function scriptStatus(id) {
  const d = sdir(id);
  if (exists(path.join(d, "revision.json"))) return "waiting_ai";
  return exists(path.join(d, "script.json")) ? "done" : "waiting_ai";
}
function scriptView(id) {
  const d = sdir(id);
  const request = readJSON(path.join(d, "request.json"));
  if (!request) return null;
  const status = scriptStatus(id);
  return {
    id, request, status,
    script: readJSON(path.join(d, "script.json")),
    revision: readJSON(path.join(d, "revision.json")),
    history: readJSON(path.join(d, "history.json"), []),
    prompt: exists(path.join(d, "revision.json")) ? `Corre SCRIPT CREATOR, revisar guion ${id}` : `Corre SCRIPT CREATOR, guion ${id}`,
  };
}
function listScripts() {
  return fs.readdirSync(SCRIPTS).filter((id) => exists(path.join(sdir(id), "request.json"))).map((id) => {
    const v = scriptView(id);
    return { id, status: v.status, title: v.script?.title || v.request.topic, style: v.request.styleName, createdAt: v.request.createdAt };
  }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}
let doctorCache = null;
function doctor(refresh) {
  if (doctorCache && !refresh) return Promise.resolve(doctorCache);
  return new Promise((resolve) => {
    execFile(PYTHON.exe, [path.join(APP, "py", "sc.py"), "doctor"], { env: WORKER_ENV, cwd: APP }, (err, stdout) => {
      try { doctorCache = JSON.parse(stdout); } catch { doctorCache = { ok: false, checks: [{ key: "python", label: "Python 3.9+", ok: false, detail: String(err?.message || "no corre"), fix: "Instala Python 3.12 desde python.org", neededFor: "todo" }] }; }
      resolve(doctorCache);
    });
  });
}
function listBrands() {
  // brand/<slug>/brand.json in the video project that holds skill-creator/ (optional)
  const dir = path.join(ROOT, "brand");
  if (!exists(dir)) return [];
  return fs.readdirSync(dir).filter((s) => exists(path.join(dir, s, "brand.json"))).map((slug) => {
    const b = readJSON(path.join(dir, slug, "brand.json"), {});
    return { slug, name: b.name || slug, language: b.language || null, offer: b.offer || null };
  });
}

// ---------- auto-advance + notifications ----------
const lastStatus = new Map();
let primed = false;
setInterval(() => {
  for (const { slug, styleName } of listProjects()) {
    for (const s of STEPS) {
      const st = stepStatus(slug, s);
      if (s.kind === "auto" && st === "ready") runStep(slug, s.id);
      const key = `${slug}:${s.id}`;
      if (primed && lastStatus.get(key) !== st) {
        if (st === "waiting_ai") notify("SKILL CREATOR · Turno de Claude", `${styleName}: ${s.label}`);
        if (st === "waiting_user") notify("SKILL CREATOR · Tu turno", `${styleName}: ${s.label}`);
        if (st === "error") notify("SKILL CREATOR · Error", `${styleName}: ${s.label}`);
      }
      lastStatus.set(key, st);
    }
  }
  for (const sc of listScripts()) {
    const key = `script:${sc.id}`;
    if (primed && lastStatus.get(key) !== sc.status && sc.status === "done") notify("SCRIPT CREATOR", `Guion listo: ${sc.title}`);
    lastStatus.set(key, sc.status);
  }
  primed = true;
}, 2000);

// ---------- http ----------
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".mp4": "video/mp4", ".log": "text/plain; charset=utf-8",
};
function send(res, status, body, type = "application/json; charset=utf-8", headers = {}) {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...headers });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve) => {
    let b = "";
    req.on("data", (c) => { b += c; if (b.length > 2e6) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(b || "{}")); } catch { resolve({}); } });
  });
}
function serveFile(req, res, file) {
  if (!exists(file) || !fs.statSync(file).isFile()) return send(res, 404, { error: "not found" });
  const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
  const size = fs.statSync(file).size;
  const range = req.headers.range && req.headers.range.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
}
function inside(base, rel) {
  const p = path.resolve(base, rel);
  return p.startsWith(base + path.sep) || p === base ? p : null;
}
const PUBLIC = new Set(["login.html", "login.js", "styles.css"]);

http.createServer(async (req, res) => {
  // CORS for the FigJam plugin (null origin). It authenticates with X-SC-Token; cookies are never sent cross-origin.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-SC-Token");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  const url = new URL(req.url, "http://x");
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  try {
    // ----- auth routes (public) -----
    if (parts[0] === "auth") {
      if (parts[1] === "config") return send(res, 200, { enabled: authEnabled(), clientId: config().googleClientId || null });
      if (parts[1] === "me") {
        const u = currentUser(req);
        return send(res, 200, { enabled: authEnabled(), user: u || (authEnabled() ? null : { email: "local", via: "local" }) });
      }
      if (parts[1] === "google" && req.method === "POST") {
        if (!authEnabled()) return send(res, 400, { error: "El login con Google no está configurado." });
        const b = await readBody(req);
        let payload;
        try { payload = await verifyGoogleIdToken(b.credential); } catch (e) { return send(res, 401, { error: `No pude verificar tu cuenta de Google (${e.message}).` }); }
        const email = String(payload.email).toLowerCase();
        if (!(config().allowedEmails || []).map((e) => e.toLowerCase()).includes(email)) {
          return send(res, 403, { error: `${email} no tiene acceso a SKILL CREATOR.` });
        }
        const sid = crypto.randomBytes(32).toString("hex");
        sessions[sid] = { email, name: payload.name || "", picture: payload.picture || "", exp: Date.now() + SESSION_DAYS * 864e5 };
        writeJSON(SESSIONS_PATH, sessions);
        return send(res, 200, { email }, undefined, {
          // behind an https tunnel (Cloudflare sends X-Forwarded-Proto) the cookie is https-only
          "Set-Cookie": `sc_session=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}${req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`,
        });
      }
      if (parts[1] === "logout" && req.method === "POST") {
        delete sessions[cookies(req).sc_session];
        writeJSON(SESSIONS_PATH, sessions);
        return send(res, 200, { ok: true }, undefined, { "Set-Cookie": "sc_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" });
      }
      return send(res, 404, {});
    }
    if (parts[0] === "brand" && ["logo.jpg", "mark.png"].includes(parts[1])) return serveFile(req, res, path.join(UI, "brand", parts[1]));
    if (parts.length === 1 && PUBLIC.has(parts[0])) return serveFile(req, res, path.join(UI, parts[0]));

    // ----- everything else needs a signed-in, allowed user (when Google login is configured) -----
    const user = currentUser(req);
    if (authEnabled() && !user) {
      if (parts[0] === "api" || parts[0] === "p") return send(res, 401, { error: "Inicia sesión." });
      res.writeHead(302, { Location: "/login.html" });
      return res.end();
    }

    if (parts[0] === "api") {
      // --- styles / brands / scripts ---
      if (parts[1] === "styles") {
        return send(res, 200, listProjects().map((p) => ({ slug: p.slug, styleName: p.styleName, creatorName: p.creatorName, format: p.format, ready: p.hasStructure })));
      }
      if (parts[1] === "brands") return send(res, 200, listBrands());
      if (parts[1] === "doctor") return send(res, 200, { version: VERSION, python: PYTHON.exe, ...(await doctor(url.searchParams.has("refresh"))) });
      if (parts[1] === "scripts" && parts.length === 2) {
        if (req.method === "GET") return send(res, 200, listScripts());
        if (req.method === "POST") {
          const b = await readBody(req);
          const style = readJSON(path.join(pdir(String(b.style || "")), "project.json"));
          if (!style) return send(res, 400, { error: "Elige un estilo de edición." });
          if (!String(b.topic || "").trim()) return send(res, 400, { error: "Cuéntame de qué quieres que sea el video." });
          const stamp = new Date().toISOString().slice(0, 10);
          let id = `${stamp}-${slugify(b.topic).slice(0, 30)}`, i = 2;
          while (exists(sdir(id))) id = `${stamp}-${slugify(b.topic).slice(0, 30)}-${i++}`;
          fs.mkdirSync(sdir(id), { recursive: true });
          const request = { ...b, id, styleName: style.styleName, format: style.format || "short", createdAt: new Date().toISOString(), createdBy: user?.email || "local" };
          writeJSON(path.join(sdir(id), "request.json"), request);
          return send(res, 201, { id });
        }
      }
      if (parts[1] === "scripts" && parts[2]) {
        const id = path.basename(parts[2]);
        if (!exists(path.join(sdir(id), "request.json"))) return send(res, 404, { error: "guion no existe" });
        if (parts.length === 3 && req.method === "GET") return send(res, 200, scriptView(id));
        if (parts[3] === "revise" && req.method === "POST") {
          const b = await readBody(req);
          if (!String(b.notes || "").trim()) return send(res, 400, { error: "Escribe qué quieres cambiar." });
          writeJSON(path.join(sdir(id), "revision.json"), { notes: String(b.notes), at: new Date().toISOString(), by: user?.email || "local" });
          return send(res, 200, scriptView(id));
        }
        if (parts[3] === "choose" && req.method === "POST") {
          // the user picks the hook (and variant) they want to record
          const b = await readBody(req);
          const p = path.join(sdir(id), "script.json");
          const s = readJSON(p);
          if (!s) return send(res, 400, { error: "todavía no hay guion" });
          const v = s.variants?.[Number(b.variant) || 0];
          if (v && Number.isInteger(b.hook)) v.chosenHook = b.hook;
          if (Number.isInteger(b.variant)) s.chosenVariant = b.variant;
          writeJSON(p, s);
          return send(res, 200, scriptView(id));
        }
      }

      // --- projects ---
      if (parts[1] === "projects" && parts.length === 2) {
        if (req.method === "GET") return send(res, 200, listProjects());
        if (req.method === "POST") {
          const b = await readBody(req);
          const creatorUrl = String(b.creatorUrl || "").trim();
          const bestUrl = String(b.bestUrl || "").trim();
          if (!URL_OK.test(creatorUrl)) return send(res, 400, { error: "El link del creador debe ser de Instagram, TikTok o YouTube." });
          if (!URL_OK.test(bestUrl)) return send(res, 400, { error: "El mejor video de referencia debe ser un link de Instagram, TikTok o YouTube." });
          if (platformOf(creatorUrl) !== platformOf(bestUrl)) return send(res, 400, { error: "El creador y el mejor video tienen que ser de la misma plataforma." });
          const handle = handleFrom(creatorUrl);
          if (!handle) return send(res, 400, { error: "No pude leer el usuario en el link del creador. Usa el link del perfil (instagram.com/usuario, tiktok.com/@usuario o youtube.com/@canal)." });
          const format = b.format === "long" || b.format === "short" ? b.format : formatOf(bestUrl);
          const name = String(b.creatorName || "").trim() || handle;
          let slug = slugify(name), i = 2;
          while (exists(pdir(slug))) slug = `${slugify(name)}-${i++}`;
          fs.mkdirSync(pdir(slug), { recursive: true });
          const proj = {
            slug, createdAt: new Date().toISOString(), createdBy: user?.email || "local",
            creator: { name, handle, url: creatorUrl, platform: platformOf(creatorUrl) }, format,
            bestUrl, styleName: String(b.styleName || "").trim() || `${name.toUpperCase()} STYLE`,
            minVideos: Number(b.minVideos) || 20, scanLimit: Number(b.scanLimit) || (format === "long" ? 50 : 60),
            referencesDir: `${name} References`,
            // long-form: keep links and read frames/audio from the stream instead of storing GBs of video
            storage: format === "long" ? "stream" : "download",
            seedCategories: format === "long" ? [...DEFAULT_CATEGORIES, ...LONG_EXTRA_CATEGORIES] : DEFAULT_CATEGORIES,
          };
          writeJSON(path.join(pdir(slug), "project.json"), proj);
          return send(res, 201, { slug });
        }
      }
      const slug = parts[2];
      if (parts[1] === "projects" && slug) {
        const d = pdir(path.basename(slug));
        if (!exists(path.join(d, "project.json"))) return send(res, 404, { error: "proyecto no existe" });
        if (parts.length === 3 && req.method === "GET") return send(res, 200, projectView(slug));
        if (parts.length === 3 && req.method === "PATCH") {
          const b = await readBody(req);
          const proj = readJSON(path.join(d, "project.json"));
          if (b.styleName) proj.styleName = String(b.styleName);
          if (b.creatorName) proj.creator.name = String(b.creatorName);
          writeJSON(path.join(d, "project.json"), proj);
          return send(res, 200, projectView(slug));
        }
        if (parts[3] === "run" && parts[4] && req.method === "POST") {
          const step = STEPS.find((s) => s.id === parts[4]);
          if (!step || step.kind !== "auto") return send(res, 400, { error: "paso inválido" });
          // re-running a step clears its own marker and those of the auto steps that depend on it
          const dependsOn = (s, id) => s.needs.some((n) => n === id || dependsOn(STEPS.find((x) => x.id === n), id));
          for (const s of STEPS) {
            if (s.kind === "auto" && (s.id === step.id || dependsOn(s, step.id))) fs.rmSync(path.join(d, s.out), { force: true });
          }
          return send(res, 200, { started: runStep(slug, step.id) });
        }
        if (parts[3] === "selection" && req.method === "POST") {
          // the user edits Claude's picks and confirms them; the download starts on its own after this
          if (exists(path.join(d, "download.done"))) return send(res, 409, { error: "Los videos ya se descargaron." });
          const b = await readBody(req);
          const prev = readJSON(path.join(d, "selection.json"), { selected: [], rejected: [] });
          const byId = new Map([...(prev.selected || []), ...(prev.rejected || [])].map((s) => [s.id, s]));
          const ids = (b.ids || []).map(String);
          const selected = ids.map((id) => ({ ...(byId.get(id) || { id, reason: "Agregado a mano" }), id }));
          const rejected = [...byId.values()].filter((s) => !ids.includes(s.id));
          writeJSON(path.join(d, "selection.json"), { ...prev, selected, rejected, confirmed: Boolean(b.confirm), confirmedBy: b.confirm ? user?.email || "local" : undefined });
          return send(res, 200, projectView(slug));
        }
        if (parts[3] === "shots" && req.method === "POST") {
          // move a screenshot to another category or remove it; "Aplicar cambios" re-runs apply
          const b = await readBody(req);
          const p = path.join(d, "shots.json");
          const shots = readJSON(p);
          const s = shots?.shots.find((x) => x.file === b.file);
          if (!s) return send(res, 404, { error: "screenshot no existe" });
          if (b.delete) s.deleted = true;
          if (b.category) s.category = String(b.category).padStart(2, "0");
          if (b.newCategory) {
            const id = String(Math.max(0, ...shots.categories.map((c) => Number(c.id))) + 1).padStart(2, "0");
            shots.categories.push({ id, name: String(b.newCategory), added: true });
            s.category = id;
          }
          writeJSON(p, shots);
          fs.writeFileSync(path.join(d, "shots.dirty"), new Date().toISOString());
          return send(res, 200, projectView(slug));
        }
        if (parts[3] === "log" && parts[4]) {
          const f = path.join(d, "logs", `${path.basename(parts[4])}.log`);
          return send(res, 200, exists(f) ? fs.readFileSync(f, "utf8").slice(-8000) : "", "text/plain; charset=utf-8");
        }
        if (parts[3] === "board" && req.method === "GET") {
          // payload for the FigJam plugin
          const v = projectView(slug);
          const base = `http://localhost:${PORT}/p/${encodeURIComponent(slug)}/`;
          const cats = v.categoryList.map((c) => ({
            ...c,
            shots: (v.shots?.shots || []).filter((s) => !s.deleted && String(s.category).padStart(2, "0") === String(c.id).padStart(2, "0") && s.file)
              .map((s) => ({ url: base + s.file.split("/").map(encodeURIComponent).join("/"), video: s.video, t: s.t, note: s.note || "" })),
          }));
          return send(res, 200, { slug, title: v.styleName, creator: v.creator, format: v.format || "short", overview: v.categories?.overview || "", categories: cats });
        }
        if (parts[3] === "candidates" && req.method === "POST") {
          // Claude hands over the reel list it collected from the browser (paso "escanear perfil")
          const b = await readBody(req);
          // plain links pasted by the user in the app are turned into items here
          const fromUrls = (b.urls || []).map((u) => String(u).trim()).filter(Boolean).map((u) => {
            const m = u.match(/instagram\.com\/(?:[^/]+\/)?(?:reel|reels|p)\/([A-Za-z0-9_-]+)/) || u.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/) || u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
            if (!m) return null;
            const id = m[1];
            const url = /instagram/.test(u) ? `https://www.instagram.com/reel/${id}/` : /youtu/.test(u) ? (/shorts/.test(u) ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`) : u.split("?")[0];
            return { id, url };
          }).filter(Boolean);
          const items = [...(b.items || []), ...fromUrls].filter((x) => x && x.id && x.url).map((x) => ({
            id: String(x.id), url: String(x.url), thumbUrl: x.thumbUrl || null, caption: x.caption || "",
            views: x.views ?? null, likes: x.likes ?? null, duration: x.duration ?? null, takenAt: x.takenAt ?? null,
          }));
          if (!items.length) return send(res, 400, { error: "items vacío" });
          const proj = readJSON(path.join(d, "project.json"));
          const best = proj.bestUrl || "";
          writeJSON(path.join(d, "candidates.json"), {
            platform: proj.creator.platform, scannedAt: Math.floor(Date.now() / 1000), source: "claude-browser",
            creator: { handle: proj.creator.handle, fullName: b.fullName || proj.creator.name, browser: null },
            items: items.filter((x) => !best.includes(x.id)),
          });
          fs.rmSync(path.join(d, "scan.needs_claude"), { force: true });
          fs.rmSync(path.join(d, "scan.error"), { force: true });
          fs.writeFileSync(path.join(d, "scan.done"), new Date().toISOString());
          return send(res, 200, { ok: true, count: items.length });
        }
        if (parts[3] === "figma" && req.method === "POST") {
          const b = await readBody(req);
          writeJSON(path.join(d, "figma.json"), { url: b.url || null, builtAt: new Date().toISOString(), sections: b.sections || null });
          return send(res, 200, { ok: true });
        }
      }
      return send(res, 404, { error: "ruta no existe" });
    }

    if (parts[0] === "p" && parts[1]) {
      const f = inside(pdir(parts[1]), parts.slice(2).join("/"));
      return f ? serveFile(req, res, f) : send(res, 403, { error: "forbidden" });
    }
    if (parts[0] === "s" && parts[1]) {
      const f = inside(sdir(parts[1]), parts.slice(2).join("/"));
      return f ? serveFile(req, res, f) : send(res, 403, { error: "forbidden" });
    }
    if (parts[0] === "figma-plugin") {
      const f = inside(path.join(APP, "figma-plugin"), parts.slice(1).join("/"));
      return f ? serveFile(req, res, f) : send(res, 403, {});
    }
    const f = inside(UI, parts.join("/") || "index.html");
    return f ? serveFile(req, res, f) : send(res, 403, {});
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: String(e.message || e) });
  }
}).listen(PORT, HOST, () => {
  console.log(`SKILL CREATOR ${VERSION} → http://localhost:${PORT}${authEnabled() ? " (login con Google activo)" : ""} · python: ${PYTHON.exe}`);
  doctor(true).then((d) => { if (!d.ok) console.log("Faltan herramientas:", d.checks.filter((c) => !c.ok).map((c) => c.label).join(", ")); });
});
