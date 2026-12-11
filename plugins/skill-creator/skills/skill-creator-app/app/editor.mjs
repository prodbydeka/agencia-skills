// SKILL CREATOR · EDITOR: raw footage -> the same steps every time -> a finished edit in EXPORTS/.
//   upload (you) -> prepare, transcribe, cut (worker) -> scene plan (Claude, you approve) -> build (Claude)
//   -> preview (worker) -> review (you: notes or approve) -> export (worker)
// Also the skills library: every .claude/skills/<x>/SKILL.md, with "improve this skill" requests.
// Claude steps run through the same auto-Claude runner as the skill pipeline, or by pasting the prompt.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync, execFile } from "node:child_process";
import crypto from "node:crypto";

export function createEditor(ctx) {
  const { APP, ROOT, DATA, PYTHON, WORKER_ENV, jobs, readJSON, writeJSON, exists, slugify, notify, pidAlive, listProjects } = ctx;
  const EDITS = path.join(APP, "edits");
  const UPDATES = path.join(DATA, "skill-updates");
  for (const d of [EDITS, UPDATES]) fs.mkdirSync(d, { recursive: true });
  const edir = (id) => path.join(EDITS, path.basename(String(id)));
  const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  const readText = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return ""; } };

  // ---------- skills library ----------
  const registry = () => readJSON(path.join(APP, "styles.json"), { styles: {}, skip: [] });
  function frontmatter(file) {
    const t = readText(file);
    const m = t.match(/^---\n([\s\S]*?)\n---/);
    const get = (k) => (m?.[1].match(new RegExp(`^${k}:\\s*(.*)$`, "m"))?.[1] || "").replace(/^["']|["']$/g, "");
    return { name: get("name"), description: get("description") };
  }
  function newest(dir, depth = 2) {
    let best = 0;
    try {
      for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        const st = fs.statSync(p);
        best = Math.max(best, st.isDirectory() && depth > 0 ? newest(p, depth - 1) : st.mtimeMs);
      }
    } catch { /* missing */ }
    return best;
  }
  function library() {
    const reg = registry();
    const dir = path.join(ROOT, ".claude", "skills");
    const projects = listProjects().map((p) => ({ slug: p.slug, skill: readJSON(path.join(APP, "projects", p.slug, "skill.json")) }));
    const out = [];
    const slugs = exists(dir) ? fs.readdirSync(dir).filter((s) => exists(path.join(dir, s, "SKILL.md")) && !(reg.skip || []).includes(s)) : [];
    for (const [s, r] of Object.entries(reg.styles || {})) if (r.external && !slugs.includes(s)) slugs.push(s);
    for (const slug of slugs) {
      const r = reg.styles?.[slug] || {};
      const local = exists(path.join(dir, slug, "SKILL.md"));
      const fm = local ? frontmatter(path.join(dir, slug, "SKILL.md")) : { name: slug, description: "" };
      const desc = fm.description || "";
      const proj = projects.find((p) => p.skill?.path && path.basename(p.skill.path) === slug);
      out.push({
        slug, name: r.name || fm.name || slug, pitch: r.pitch || desc.split(/(?<=\.)\s/)[0].slice(0, 220),
        description: desc, local, external: Boolean(r.external),
        format: r.format || (/16:9|long-form|horizontal|vlog/i.test(desc) ? "horizontal" : "vertical"),
        input: r.input || (/voice-over|voz en off|no person on camera/i.test(desc) ? "voice" : "camera"),
        cutGaps: r.cutGaps === undefined ? 0.15 : r.cutGaps, editingRules: Boolean(r.editingRules),
        path: local ? `.claude/skills/${slug}` : null, updatedAt: local ? new Date(newest(path.join(dir, slug))).toISOString() : null,
        project: proj?.slug || null, kit: proj?.skill?.kit || null,
        pendingUpdate: readJSON(path.join(UPDATES, `${slug}.json`)),
        updateFailed: readText(path.join(UPDATES, `${slug}.auto_failed`)) || null,
        prompt: `Corre EDITOR, actualizar skill ${slug}`,
      });
    }
    return out.sort((a, b) => Number(b.local) - Number(a.local) || a.name.localeCompare(b.name));
  }

  // ---------- pipeline ----------
  const STEPS = [
    { id: "upload", kind: "user", label: "Subir brutos" },
    { id: "prepare", kind: "auto", label: "Preparar video", needs: ["upload"] },
    { id: "audioprep", kind: "auto", label: "Sacar el audio", needs: ["prepare"], optional: true },
    { id: "enhance", kind: "ai", label: "Mejorar audio (Adobe Podcast)", needs: ["audioprep"], optional: true },
    { id: "audiomix", kind: "auto", label: "Poner el audio mejorado", needs: ["enhance"], optional: true },
    { id: "transcribe", kind: "auto", label: "Transcribir", needs: ["audiomix"] },
    { id: "cut", kind: "auto", label: "Cortar silencios", needs: ["transcribe"] },
    { id: "plan", kind: "ai", label: "Scene plan", needs: ["cut"] },
    { id: "build", kind: "ai", label: "Construir la edición", needs: ["plan"] },
    { id: "preview", kind: "auto", label: "Vista previa", needs: ["build"] },
    { id: "review", kind: "user", label: "Revisar y aprobar", needs: ["preview"] },
    { id: "export", kind: "user", label: "Exportar", needs: ["review"] },
  ];
  const AUTO_RUN = new Set(["prepare", "audioprep", "audiomix", "transcribe", "cut", "preview"]);
  const prompts = (id) => ({
    plan: `Corre EDITOR, paso "scene plan", edición ${id}`,
    build: `Corre EDITOR, paso "construir", edición ${id}`,
    revise: `Corre EDITOR, paso "corregir", edición ${id}`,
    fix: `Revisa EDITOR, edición ${id}`,
    refs: `Corre EDITOR, paso "referencias", edición ${id}`,
    audio: `Corre EDITOR, paso "mejorar audio", edición ${id}`,
  });
  const running = (id, step) => jobs.has(`edit:${id}:${step}`) || pidAlive(path.join(edir(id), `${step}.pid`));

  function status(id, step) {
    const d = edir(id);
    const f = (n) => path.join(d, n);
    if (running(id, step.id)) return "running";
    const needsOk = (step.needs || []).every((n) => status(id, STEPS.find((s) => s.id === n)) === "done");
    const build = readJSON(f("build.json"));
    const v = Number(build?.version) || 0;
    // audio steps only when asked; skipped ones still wait for their inputs, so nothing downstream starts early
    if (step.optional && !readJSON(f("edit.json"))?.enhanceAudio) return needsOk ? "done" : "blocked";
    switch (step.id) {
      case "audioprep": case "audiomix":
        if (exists(f(`${step.id}.done`))) return "done";
        if (exists(f(`${step.id}.error`))) return "error";
        return needsOk ? "ready" : "blocked";
      case "enhance":
        if (exists(f("enhance.done"))) return "done";
        return needsOk ? "waiting_ai" : "blocked";
      case "upload": return exists(f("upload.done")) ? "done" : "waiting_user";
      case "prepare": case "transcribe": case "cut":
        if (exists(f(`${step.id}.done`))) return "done";
        if (exists(f(`${step.id}.error`))) return "error";
        return needsOk ? "ready" : "blocked";
      case "plan":
        if (!needsOk) return "blocked";
        if (exists(f("plan.revision.json"))) return "waiting_ai";
        if (exists(f("plan.json"))) return readJSON(f("plan.json"))?.approved ? "done" : "waiting_user";
        return "waiting_ai";
      case "build":
        if (!needsOk) return "blocked";
        if (exists(f("feedback.json"))) return "waiting_ai";
        return build && !build.draft ? "done" : "waiting_ai";
      case "preview":
        if (!needsOk) return "blocked";
        if (readJSON(f("preview.json"))?.version === v) return "done";
        // an error only counts until Claude touches the build again (a fix re-renders by itself)
        if (exists(f("preview.error")) && mtime(f("preview.error")) > mtime(f("build.json"))) return "error";
        return "ready";
      case "review":
        if (!needsOk) return "blocked";
        return readJSON(f("approved.json"))?.version === v ? "done" : "waiting_user";
      case "export":
        if (!needsOk) return "blocked";
        if (readJSON(f("export.json"))?.version === v) return "done";
        if (exists(f("export.error")) && mtime(f("export.error")) > mtime(f("approved.json"))) return "error";
        return "waiting_user";
    }
    return "blocked";
  }

  // scenes whose main reference is missing or points to a file that doesn't exist
  function missingRefs(id) {
    const plan = readJSON(path.join(edir(id), "plan.json"));
    return (plan?.scenes || []).filter((s) => !(s.ref?.video && exists(path.join(ROOT, s.ref.video)))).map((s) => String(s.id));
  }

  function audioState(id) {
    const d = edir(id);
    const meta = readJSON(path.join(d, "audio", "audio.json"));
    const files = (meta?.files || []).map((x) => ({ ...x, enhanced: fs.existsSync(path.join(d, "audio")) && fs.readdirSync(path.join(d, "audio")).some((n) => n.startsWith(path.parse(x.wav).name + ".enhanced.")) }));
    return { target: meta?.target || null, files, done: exists(path.join(d, "audiomix.done")) };
  }

  // one-time links so the Adobe Podcast page (in Claude's browser) can fetch the voice and hand the result
  // back to this app without the app's token: valid 3 h, scoped to one file
  const links = new Map(); // token -> { id, wav, mode, exp }
  function makeLink(id, wav, mode) {
    const tok = crypto.randomBytes(18).toString("hex");
    links.set(tok, { id, wav, mode, exp: Date.now() + 3 * 3600e3 });
    return tok;
  }
  async function handlePublic(req, res, parts, url, h) {
    if (parts[0] !== "x" || !parts[1]) return false;
    const l = links.get(parts[1]);
    if (!l || l.exp < Date.now()) return h.send(res, 404, { error: "link vencido" });
    const adir = path.join(edir(l.id), "audio");
    if (l.mode === "get" && req.method === "GET") return h.serveFile(req, res, path.join(adir, l.wav));
    if (l.mode === "put" && (req.method === "PUT" || req.method === "POST")) {
      const ext = (url.searchParams.get("ext") || "wav").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "wav";
      const stem = path.parse(l.wav).name;
      for (const n of fs.readdirSync(adir)) if (n.startsWith(stem + ".enhanced.")) fs.rmSync(path.join(adir, n));
      const dest = path.join(adir, `${stem}.enhanced.${ext}`);
      await new Promise((resolve, reject) => { const ws = fs.createWriteStream(dest); req.pipe(ws); ws.on("finish", resolve); ws.on("error", reject); });
      const st = audioState(l.id);
      if (st.files.length && st.files.every((x) => x.enhanced)) {
        fs.writeFileSync(path.join(edir(l.id), "enhance.done"), new Date().toISOString());
        fs.rmSync(path.join(edir(l.id), "audiomix.done"), { force: true });
      }
      return h.send(res, 200, { ok: true, bytes: fs.statSync(dest).size, allDone: exists(path.join(edir(l.id), "enhance.done")) });
    }
    return h.send(res, 405, {});
  }

  function rawList(id) {
    const d = path.join(edir(id), "raw");
    if (!exists(d)) return [];
    return fs.readdirSync(d).filter((n) => !n.startsWith(".")).map((name) => ({ name, size: fs.statSync(path.join(d, name)).size }));
  }

  function view(id) {
    const d = edir(id);
    const edit = readJSON(path.join(d, "edit.json"));
    if (!edit) return null;
    const steps = STEPS.map((s) => ({
      id: s.id, kind: s.kind, label: s.label, status: status(id, s),
      autoFailed: readText(path.join(d, `${s.id}.auto_failed`)) || null,
    }));
    const cut = readJSON(path.join(d, "cut.json"));
    return {
      ...edit, steps, prompts: prompts(id),
      raws: rawList(id),
      sources: readJSON(path.join(d, "sources.json"))?.sources || [],
      cut: cut ? cut.sources.map((s) => ({ n: s.n, file: s.file, duration: s.duration, cut: s.cut, segments: s.segments?.length || 0, words: s.words?.length || 0 })) : null,
      hasTranscript: exists(path.join(d, "transcript.txt")),
      scriptMatch: readJSON(path.join(d, "script_match.json")),
      colorInfo: readJSON(path.join(d, "color.json")),
      plan: readJSON(path.join(d, "plan.json")),
      planRevision: readJSON(path.join(d, "plan.revision.json")),
      missingRefs: missingRefs(id),
      refsRequest: readJSON(path.join(d, "refs.request.json")),
      refsFailed: readText(path.join(d, "refs.auto_failed")) || null,
      sceneMedia: {
        thumbs: exists(path.join(d, "scenes")) ? fs.readdirSync(path.join(d, "scenes")) : [],
        refs: exists(path.join(d, "refs")) ? fs.readdirSync(path.join(d, "refs")) : [],
      },
      build: readJSON(path.join(d, "build.json")),
      preview: readJSON(path.join(d, "preview.json")),
      feedback: readJSON(path.join(d, "feedback.json")),
      approved: readJSON(path.join(d, "approved.json")),
      exported: readJSON(path.join(d, "export.json")),
      exporting: running(id, "export"),
      history: readJSON(path.join(d, "history.json"), []),
      issue: readJSON(path.join(d, "issue.json")),
      issueFailed: readText(path.join(d, "issue.auto_failed")) || null,
      journal: readText(path.join(d, "journal.md")).slice(-4000),
      audio: audioState(id),
    };
  }

  function list() {
    if (!exists(EDITS)) return [];
    return fs.readdirSync(EDITS).filter((id) => exists(path.join(edir(id), "edit.json"))).map((id) => {
      const v = view(id);
      const done = v.steps.filter((s) => s.status === "done").length;
      return { id, title: v.title, styleName: v.styleName, brand: v.brandName || v.brand, createdAt: v.createdAt,
        progress: done / v.steps.length, current: v.steps.find((s) => s.status !== "done") || null };
    }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  function runWorker(id, step) {
    const key = `edit:${id}:${step}`;
    if (jobs.has(key)) return false;
    const d = edir(id);
    fs.rmSync(path.join(d, `${step}.error`), { force: true });
    fs.mkdirSync(path.join(d, "logs"), { recursive: true });
    const out = fs.openSync(path.join(d, "logs", `${step}.log`), "w");
    const child = spawn(PYTHON.exe, [...PYTHON.flags, path.join(APP, "py", "editor.py"), step, d], { cwd: APP, stdio: ["ignore", out, out], env: WORKER_ENV });
    jobs.set(key, child);
    const pidFile = path.join(d, `${step}.pid`);
    fs.writeFileSync(pidFile, String(child.pid));
    child.on("exit", (code) => {
      jobs.delete(key);
      fs.rmSync(pidFile, { force: true });
      fs.closeSync(out);
      if (code !== 0) fs.writeFileSync(path.join(d, `${step}.error`), `exit ${code}`);
    });
    return true;
  }

  // ---------- Remotion: one generated file lists every edit's composition ----------
  // src/EditorCompositions.tsx is imported once by src/Root.tsx; Claude never edits Root.tsx for an edit.
  let compSig = "";
  function syncCompositions() {
    const items = [];
    for (const id of exists(EDITS) ? fs.readdirSync(EDITS) : []) {
      const b = readJSON(path.join(edir(id), "build.json"));
      if (!b?.compositionId || !b.folder || !exists(path.join(ROOT, b.folder, "Reel.tsx"))) continue;
      items.push({ ...b, id });
    }
    const sig = JSON.stringify(items.map((b) => [b.compositionId, b.folder, b.fps, b.width, b.height]));
    const file = path.join(ROOT, "src", "EditorCompositions.tsx");
    if (sig === compSig && exists(file)) return;
    compSig = sig;
    if (!exists(path.join(ROOT, "src"))) return;
    const imports = items.map((b, i) => `import { Reel as R${i}, DURATION as D${i} } from "./${path.relative(path.join(ROOT, "src"), path.join(ROOT, b.folder)).split(path.sep).join("/")}/Reel";`);
    const comps = items.map((b, i) => `    <Composition id="${b.compositionId}" component={R${i}} durationInFrames={D${i}} fps={${Number(b.fps) || 30}} width={${Number(b.width) || 1080}} height={${Number(b.height) || 1920}} />`);
    const src = `// Generated by SKILL CREATOR (EDITOR) from skill-creator/edits/*/build.json. Do not edit by hand.\n` +
      `import React from "react";\nimport { Composition } from "remotion";\n${imports.join("\n")}\n\n` +
      `export const EditorCompositions: React.FC = () => (\n  <>\n${comps.join("\n")}\n  </>\n);\n`;
    if (readText(file) !== src) fs.writeFileSync(file, src);
  }

  // ---------- delete an edit: its folder, its Remotion code and its working media go to the Trash ----------
  // (exported videos in EXPORTS/ are kept)
  // Move to the macOS Trash of the disk the folder is on (never copy across disks: edits usually live on an
  // external drive and a copy to ~/.Trash would block the server and fill the internal disk).
  function toTrash(src) {
    if (!exists(src)) return;
    if (process.platform !== "darwin") return fs.rmSync(src, { recursive: true, force: true });
    if (exists("/usr/bin/trash") && spawnSync("/usr/bin/trash", [src]).status === 0 && !exists(src)) return;
    const uid = process.getuid?.() ?? 501;
    const dev = fs.statSync(src).dev;
    const vol = src.startsWith("/Volumes/") ? src.split("/").slice(0, 3).join("/") : null;
    const trashes = [vol && path.join(vol, ".Trashes", String(uid)), process.env.HOME && path.join(process.env.HOME, ".Trash")].filter(Boolean);
    for (const trash of trashes) {
      try {
        fs.mkdirSync(trash, { recursive: true });
        if (fs.statSync(trash).dev !== dev) continue; // other disk: a rename would turn into a copy
        let dest = path.join(trash, path.basename(src));
        for (let i = 2; exists(dest); i++) dest = path.join(trash, `${path.basename(src)} ${i}`);
        fs.renameSync(src, dest);
        return;
      } catch { /* try the next one */ }
    }
    throw new Error(`No pude mandar ${path.basename(src)} a la Papelera.`);
  }
  function busy(id) {
    if ([...jobs.keys()].some((k) => k.startsWith(`edit:${id}:`))) return true;
    const d = edir(id);
    return exists(d) && fs.readdirSync(d).some((n) => n.endsWith(".pid") && pidAlive(path.join(d, n)));
  }
  function deleteEdit(id) {
    toTrash(path.join(ROOT, "src", "reels", `edit-${id}`));
    toTrash(path.join(ROOT, "public", "edits", id));
    toTrash(edir(id));
    syncCompositions();
  }

  // ---------- tick: auto steps, plan media, notifications ----------
  const last = new Map();
  let primed = false;
  function tick() {
    syncCompositions();
    for (const e of list()) {
      const d = edir(e.id);
      for (const s of STEPS) {
        const st = status(e.id, s);
        if (AUTO_RUN.has(s.id) && st === "ready") runWorker(e.id, s.id);
        const key = `edit:${e.id}:${s.id}`;
        if (primed && last.get(key) !== st) {
          if (st === "waiting_user" && s.id !== "upload") notify("EDITOR · Tu turno", `${e.title}: ${s.label}`);
          if (st === "error") notify("EDITOR · Error", `${e.title}: ${s.label}`);
          if (st === "done" && s.id === "export") notify("EDITOR · Exportado", e.title);
        }
        last.set(key, st);
      }
      // frames per scene + reference excerpts whenever Claude writes or rewrites the plan
      const plan = path.join(d, "plan.json");
      if (exists(plan) && !running(e.id, "refs") && mtime(plan) > mtime(path.join(d, "refs.done")) && mtime(plan) > mtime(path.join(d, "refs.error"))) runWorker(e.id, "refs");
      // every scene needs a visual reference: ask Claude once per edit by itself (later only with the button)
      if (exists(plan) && !exists(path.join(d, "refs.request.json")) && !exists(path.join(d, "refs.asked"))) {
        const miss = missingRefs(e.id);
        if (miss.length) {
          writeJSON(path.join(d, "refs.request.json"), { scenes: miss, at: new Date().toISOString(), by: "app" });
          fs.writeFileSync(path.join(d, "refs.asked"), new Date().toISOString());
        }
      }
    }
    primed = true;
  }

  // ---------- the next job for auto-Claude ----------
  function nextAiJob() {
    for (const e of list()) {
      const d = edir(e.id);
      const f = (n) => path.join(d, n);
      const p = prompts(e.id);
      const pending = path.join(d, "__pending__");
      if (exists(f("issue.json")) && !exists(f("issue.auto_failed"))) {
        return { key: `edit:${e.id}:issue`, label: `${e.title}: revisar un problema`, prompt: p.fix, logDir: path.join(d, "logs"),
          failFile: f("issue.auto_failed"), outFile: () => (exists(f("issue.json")) ? pending : f("edit.json")) };
      }
      if (exists(f("refs.request.json")) && !exists(f("refs.auto_failed")) && status(e.id, STEPS.find((s) => s.id === "plan")) !== "waiting_ai") {
        return { key: `edit:${e.id}:refs`, label: `${e.title}: referencias visuales`, prompt: p.refs, logDir: path.join(d, "logs"),
          failFile: f("refs.auto_failed"), outFile: () => (exists(f("refs.request.json")) ? pending : f("plan.json")) };
      }
      const plan = STEPS.find((s) => s.id === "plan");
      if (status(e.id, plan) === "waiting_ai" && !exists(f("plan.auto_failed"))) {
        return { key: `edit:${e.id}:plan`, label: `${e.title}: scene plan`, prompt: p.plan, logDir: path.join(d, "logs"),
          failFile: f("plan.auto_failed"), outFile: () => (!exists(f("plan.revision.json")) && exists(f("plan.json")) ? f("plan.json") : pending) };
      }
      const build = STEPS.find((s) => s.id === "build");
      if (status(e.id, build) === "waiting_ai" && !exists(f("build.auto_failed"))) {
        const revising = exists(f("feedback.json"));
        return { key: `edit:${e.id}:build`, label: `${e.title}: ${revising ? "corregir" : "construir"}`, prompt: revising ? p.revise : p.build,
          logDir: path.join(d, "logs"), failFile: f("build.auto_failed"),
          outFile: () => (!exists(f("feedback.json")) && readJSON(f("build.json")) && !readJSON(f("build.json")).draft ? f("build.json") : pending) };
      }
    }
    for (const file of fs.readdirSync(UPDATES).filter((n) => n.endsWith(".json"))) {
      const slug = file.replace(/\.json$/, "");
      if (exists(path.join(UPDATES, `${slug}.auto_failed`))) continue;
      return { key: `skill:${slug}:update`, label: `Mejorar skill ${slug}`, prompt: `Corre EDITOR, actualizar skill ${slug}`,
        logDir: path.join(DATA, "logs"), failFile: path.join(UPDATES, `${slug}.auto_failed`),
        outFile: () => (exists(path.join(UPDATES, file)) ? path.join(UPDATES, "__pending__") : path.join(UPDATES)) };
    }
    return null;
  }

  // ---------- http ----------
  const RAW_EXT = /\.(mp4|mov|m4v|mkv|avi|webm|mts|mxf|wav|mp3|m4a|aac|flac|aiff?|ogg)$/i;
  function safeName(dir, name) {
    let base = path.basename(String(name)).replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g, "_").slice(0, 120) || "bruto.mp4";
    let p = path.join(dir, base), i = 2;
    while (exists(p)) { p = path.join(dir, base.replace(/(\.\w+)?$/, (m) => ` (${i})${m}`)); i++; }
    return p;
  }
  async function handle(req, res, parts, url, h) {
    const { send, readBody, serveFile, inside, user } = h;
    // /e/<id>/... edit files, /pub/edits/<id>/... working media
    if (parts[0] === "e" && parts[1]) {
      const f = inside(edir(parts[1]), parts.slice(2).join("/"));
      return f ? serveFile(req, res, f) : send(res, 403, {});
    }
    if (parts[0] === "pub" && parts[1] === "edits") {
      const f = inside(path.join(ROOT, "public", "edits"), parts.slice(2).join("/"));
      return f ? serveFile(req, res, f) : send(res, 403, {});
    }
    if (parts[0] !== "api") return false;
    const who = user?.email || "local";

    if (parts[1] === "library") {
      if (parts.length === 2) return send(res, 200, library());
      const slug = path.basename(parts[2] || "");
      if (parts[3] === "update" && req.method === "POST") {
        const b = await readBody(req);
        if (!String(b.notes || "").trim()) return send(res, 400, { error: "Escribe qué quieres mejorar de la skill." });
        if (!library().some((s) => s.slug === slug && s.local)) return send(res, 404, { error: "Esa skill no está en esta Mac." });
        writeJSON(path.join(UPDATES, `${slug}.json`), { slug, notes: String(b.notes), fromEdit: b.fromEdit || null, at: new Date().toISOString(), by: who });
        fs.rmSync(path.join(UPDATES, `${slug}.auto_failed`), { force: true });
        return send(res, 200, { ok: true, prompt: `Corre EDITOR, actualizar skill ${slug}` });
      }
      if (parts[3] === "cancel" && req.method === "POST") {
        fs.rmSync(path.join(UPDATES, `${slug}.json`), { force: true });
        fs.rmSync(path.join(UPDATES, `${slug}.auto_failed`), { force: true });
        return send(res, 200, { ok: true });
      }
      return send(res, 404, {});
    }

    if (parts[1] !== "edits") return false;
    if (parts.length === 2) {
      if (req.method === "GET") return send(res, 200, list());
      if (req.method === "POST") {
        const b = await readBody(req);
        const title = String(b.title || "").trim();
        if (!title) return send(res, 400, { error: "Ponle un título a la edición." });
        const style = library().find((s) => s.slug === b.style);
        if (!style) return send(res, 400, { error: "Elige el tipo de edición." });
        const brands = ctx.listBrands();
        const brand = brands.find((x) => x.slug === b.brand) || null;
        const stamp = new Date().toISOString().slice(0, 10);
        let id = `${stamp}-${slugify(title).slice(0, 30)}`, i = 2;
        while (exists(edir(id))) id = `${stamp}-${slugify(title).slice(0, 30)}-${i++}`;
        fs.mkdirSync(path.join(edir(id), "raw"), { recursive: true });
        const horizontal = style.format === "horizontal";
        const compositionId = `Edit-${id}`.replace(/[^A-Za-z0-9-]/g, "-");
        writeJSON(path.join(edir(id), "edit.json"), {
          id, title, style: style.slug, styleName: style.name, skillPath: style.path,
          styleConfig: { format: style.format, input: style.input, cutGaps: style.cutGaps, editingRules: style.editingRules },
          brand: brand?.slug || null, brandName: brand?.name || null,
          // "brand" = swap the style's palette for the brand's (palette roles in brand/<brand>/brand.json); "style" = keep the style's own colours
          colors: brand && b.colors !== "style" ? "brand" : "style",
          brandPalette: brand && b.colors !== "style" ? brand.palette || null : null,
          language: String(b.language || brand?.language || "es").slice(0, 5),
          notes: String(b.notes || ""),
          // already cut = never cut anything; otherwise an optional script decides which takes stay
          alreadyCut: b.alreadyCut === true || b.alreadyCut === "yes",
          enhanceAudio: b.enhanceAudio === true || b.enhanceAudio === "yes",
          // CINEMATIC COLOR: our film-look grade (cinelook.py) applied while preparing the raws
          color: b.color === true || b.color === "yes",
          colorCam: String(b.colorCam || "auto").slice(0, 12),
          colorStock: ["250D", "500T", "160T"].includes(b.colorStock) ? b.colorStock : "auto",
          colorGrain: ["35mm", "16mm", "none"].includes(b.colorGrain) ? b.colorGrain : "35mm",
          script: b.alreadyCut === true || b.alreadyCut === "yes" ? "" : String(b.script || "").slice(0, 60000),
          scriptFrom: b.scriptFrom || null,
          width: horizontal ? 1920 : 1080, height: horizontal ? 1080 : 1920, fps: 30,
          compositionId, folder: `src/reels/edit-${id}`, media: `public/edits/${id}`,
          createdAt: new Date().toISOString(), createdBy: who,
        });
        return send(res, 201, { id });
      }
    }
    const id = path.basename(parts[2] || "");
    const d = edir(id);
    if (!exists(path.join(d, "edit.json"))) return send(res, 404, { error: "la edición no existe" });
    const f = (n) => path.join(d, n);
    const sub = parts[3];
    if (!sub && req.method === "GET") return send(res, 200, view(id));
    if (!sub && req.method === "PATCH") {
      const b = await readBody(req);
      const e = readJSON(f("edit.json"));
      for (const k of ["title", "notes", "language", "script"]) if (typeof b[k] === "string") e[k] = b[k];
      if (typeof b.alreadyCut === "boolean") e.alreadyCut = b.alreadyCut;
      if ((b.colors === "brand" || b.colors === "style") && e.brand) {
        e.colors = b.colors;
        e.brandPalette = b.colors === "brand" ? ctx.listBrands().find((x) => x.slug === e.brand)?.palette || null : null;
      }
      writeJSON(f("edit.json"), e);
      return send(res, 200, view(id));
    }
    if (sub === "upload" && req.method === "PUT") {
      if (exists(f("upload.done"))) return send(res, 409, { error: "La edición ya empezó; crea otra para otros brutos." });
      const name = url.searchParams.get("name") || "bruto.mp4";
      if (!RAW_EXT.test(name)) return send(res, 400, { error: "Solo video (mp4, mov…) o audio (wav, mp3, m4a…)." });
      const dest = safeName(f("raw"), name);
      const tmp = path.join(f("raw"), `.${path.basename(dest)}.part`);
      await new Promise((resolve, reject) => {
        const ws = fs.createWriteStream(tmp);
        req.pipe(ws);
        ws.on("finish", resolve);
        ws.on("error", reject);
        req.on("aborted", () => reject(new Error("subida cancelada")));
      }).catch((err) => { fs.rmSync(tmp, { force: true }); throw err; });
      fs.renameSync(tmp, dest);
      return send(res, 200, { name: path.basename(dest), raws: rawList(id) });
    }
    if (sub === "import-path" && req.method === "POST") {
      // a file already on this Mac (e.g. the DEKA disk): copy instead of uploading through the browser
      const b = await readBody(req);
      const src = String(b.path || "").trim().replace(/^~(?=\/)/, process.env.HOME || "");
      if (!src || !exists(src) || !fs.statSync(src).isFile()) return send(res, 400, { error: "No encuentro ese archivo en la Mac." });
      if (!RAW_EXT.test(src)) return send(res, 400, { error: "Solo video o audio." });
      const dest = safeName(f("raw"), path.basename(src));
      await fs.promises.copyFile(src, dest);
      return send(res, 200, { name: path.basename(dest), raws: rawList(id) });
    }
    if (sub === "delete" && req.method === "POST") {
      if (!id || !exists(f("edit.json"))) return send(res, 404, { error: "Esa edición no existe." });
      if (busy(id)) return send(res, 409, { error: "La edición tiene un paso corriendo. Espera a que termine para eliminarla." });
      try { deleteEdit(id); } catch (err) { return send(res, 500, { error: err.message }); }
      return send(res, 200, { ok: true });
    }
    if (sub === "raw-delete" && req.method === "POST") {
      if (exists(f("upload.done"))) return send(res, 409, { error: "La edición ya empezó." });
      const b = await readBody(req);
      fs.rmSync(path.join(f("raw"), path.basename(String(b.name || ""))), { force: true });
      return send(res, 200, view(id));
    }
    if (sub === "start" && req.method === "POST") {
      if (!rawList(id).length) return send(res, 400, { error: "Sube al menos un bruto." });
      fs.writeFileSync(f("upload.done"), new Date().toISOString());
      return send(res, 200, view(id));
    }
    if (sub === "run" && parts[4] && req.method === "POST") {
      const step = parts[4];
      const chain = { prepare: ["prepare", "audioprep", "audiomix", "transcribe", "cut"], audioprep: ["audioprep"], audiomix: ["audiomix"], transcribe: ["transcribe", "cut"], cut: ["cut"], preview: [], refs: [] }[step];
      if (!chain) return send(res, 400, { error: "paso inválido" });
      for (const s of chain) fs.rmSync(f(`${s}.done`), { force: true });
      if (step === "preview") fs.rmSync(f("preview.json"), { force: true });
      if (step === "refs") { fs.rmSync(f("refs.done"), { force: true }); fs.rmSync(f("refs"), { recursive: true, force: true }); }
      return send(res, 200, { started: runWorker(id, step) });
    }
    if (sub === "plan" && req.method === "POST") {
      const b = await readBody(req);
      const plan = readJSON(f("plan.json"));
      if (!plan) return send(res, 400, { error: "Todavía no hay scene plan." });
      const byId = new Map((b.scenes || []).map((s) => [String(s.id), s]));
      for (const s of plan.scenes || []) {
        const u = byId.get(String(s.id));
        if (!u) continue;
        if (["build", "simplify", "skip"].includes(u.decision)) s.decision = u.decision;
        if (typeof u.notes === "string") s.notes = u.notes;
      }
      for (const q of plan.questions || []) if (b.answers && typeof b.answers[q.id] === "string") q.answer = b.answers[q.id];
      if (typeof b.generalNotes === "string") plan.generalNotes = b.generalNotes;
      if (b.redo) {
        writeJSON(f("plan.revision.json"), { notes: String(b.redo), at: new Date().toISOString(), by: who });
        delete plan.approved;
        fs.rmSync(f("plan.auto_failed"), { force: true });
      }
      if (b.approve) {
        plan.approved = { at: new Date().toISOString(), by: who };
        // a plan approved again after the build exists: Claude applies the new plan to the build
        if (exists(f("build.json"))) writeJSON(f("feedback.json"), { version: readJSON(f("build.json")).version, planChanged: true, notes: "El plan cambió y se aprobó de nuevo: aplica el plan nuevo a la edición.", items: [], at: new Date().toISOString(), by: who });
      }
      writeJSON(f("plan.json"), plan);
      return send(res, 200, view(id));
    }
    if (sub === "feedback" && req.method === "POST") {
      const b = await readBody(req);
      const items = (b.items || []).filter((x) => String(x.note || "").trim()).map((x) => ({ t: Number(x.t) || 0, note: String(x.note) }));
      if (!items.length && !String(b.notes || "").trim()) return send(res, 400, { error: "Escribe al menos una nota." });
      const build = readJSON(f("build.json"));
      const fb = { version: build?.version || 1, notes: String(b.notes || ""), items, at: new Date().toISOString(), by: who };
      writeJSON(f("feedback.json"), fb);
      writeJSON(f("history.json"), [...readJSON(f("history.json"), []), { type: "feedback", ...fb }]);
      fs.rmSync(f("build.auto_failed"), { force: true });
      return send(res, 200, view(id));
    }
    if (sub === "approve" && req.method === "POST") {
      const build = readJSON(f("build.json"));
      if (!build) return send(res, 400, { error: "No hay edición construida." });
      const a = { version: build.version || 1, at: new Date().toISOString(), by: who };
      writeJSON(f("approved.json"), a);
      writeJSON(f("history.json"), [...readJSON(f("history.json"), []), { type: "approved", ...a }]);
      return send(res, 200, view(id));
    }
    if (sub === "export" && req.method === "POST") {
      const b = await readBody(req);
      const title = String(b.title || "").replace(/[/:\\]/g, "-").trim();
      if (!title) return send(res, 400, { error: "Ponle un título al video final." });
      if (status(id, STEPS.find((s) => s.id === "review")) !== "done") return send(res, 400, { error: "Primero aprueba la vista previa." });
      if (exists(path.join(ROOT, "EXPORTS", `${title}.mp4`)) && !b.overwrite) return send(res, 409, { exists: true, error: `Ya existe EXPORTS/${title}.mp4` });
      const resolution = b.resolution === "4k" ? "4k" : "1080";
      const codec = b.codec === "h265" ? "h265" : "h264";
      writeJSON(f("export.request.json"), { title, resolution, codec, at: new Date().toISOString(), by: who });
      return send(res, 200, { started: runWorker(id, "export") });
    }
    if (sub === "reveal" && req.method === "POST") {
      const ex = readJSON(f("export.json"));
      const target = ex ? path.join(ROOT, ex.file) : d;
      if (process.platform === "darwin") execFile("open", ["-R", target], () => {});
      return send(res, 200, { ok: true });
    }
    if (sub === "enhance-audio" && req.method === "POST") {
      // turn on "mejorar audio" (also for an edit that is already cut/built: then the cut files get the new voice)
      const b = await readBody(req);
      const e = readJSON(f("edit.json"));
      if (b.off) { e.enhanceAudio = false; writeJSON(f("edit.json"), e); return send(res, 200, view(id)); }
      e.enhanceAudio = true;
      e.enhanceTarget = exists(f("cut.done")) ? "cut" : "sources";
      writeJSON(f("edit.json"), e);
      for (const n of ["audioprep.done", "audioprep.error", "enhance.done", "audiomix.done", "audiomix.error"]) fs.rmSync(f(n), { force: true });
      return send(res, 200, view(id));
    }
    if (sub === "audio-import" && req.method === "POST") {
      // the enhanced voice downloaded from Adobe Podcast (e.g. ~/Downloads/x.wav) for one of the extracted files
      const b = await readBody(req);
      const src = String(b.path || "").replace(/^~(?=\/)/, process.env.HOME || "");
      const st = audioState(id);
      const item = st.files.find((x) => x.wav === b.wav) || (st.files.length === 1 ? st.files[0] : null);
      if (!item) return send(res, 400, { error: "Di para cuál audio es (wav)." });
      if (!src || !exists(src)) return send(res, 400, { error: "No encuentro ese archivo." });
      const stem = path.parse(item.wav).name, adir = path.join(d, "audio");
      for (const n of fs.readdirSync(adir)) if (n.startsWith(stem + ".enhanced.")) fs.rmSync(path.join(adir, n));
      await fs.promises.copyFile(src, path.join(adir, `${stem}.enhanced${path.extname(src).toLowerCase() || ".wav"}`));
      const now = audioState(id);
      if (now.files.every((x) => x.enhanced)) { fs.writeFileSync(f("enhance.done"), new Date().toISOString()); fs.rmSync(f("audiomix.done"), { force: true }); }
      return send(res, 200, view(id));
    }
    if (sub === "audio-links" && req.method === "GET") {
      const st = audioState(id);
      if (!st.files.length) return send(res, 400, { error: "Todavía no se sacó el audio." });
      const base = `http://localhost:${ctx.PORT}`;
      return send(res, 200, { files: st.files.map((x) => ({ wav: x.wav, duration: x.duration, enhanced: x.enhanced,
        download: `${base}/x/${makeLink(id, x.wav, "get")}/${encodeURIComponent(x.wav)}`,
        upload: `${base}/x/${makeLink(id, x.wav, "put")}/up` })) });
    }
    if (sub === "refs-request" && req.method === "POST") {
      const b = await readBody(req);
      if (b.cancel) { fs.rmSync(f("refs.request.json"), { force: true }); fs.rmSync(f("refs.auto_failed"), { force: true }); return send(res, 200, view(id)); }
      const scenes = Array.isArray(b.scenes) && b.scenes.length ? b.scenes.map(String) : missingRefs(id);
      writeJSON(f("refs.request.json"), { scenes, alts: Boolean(b.alts), at: new Date().toISOString(), by: who });
      fs.rmSync(f("refs.auto_failed"), { force: true });
      return send(res, 200, view(id));
    }
    if (sub === "issue" && req.method === "POST") {
      // "something is wrong / I need Claude Code": the note + the edit's state is all Claude needs
      const b = await readBody(req);
      if (b.cancel) { fs.rmSync(f("issue.json"), { force: true }); fs.rmSync(f("issue.auto_failed"), { force: true }); return send(res, 200, view(id)); }
      const v = view(id);
      writeJSON(f("issue.json"), { note: String(b.note || ""), at: new Date().toISOString(), by: who,
        steps: v.steps.filter((s) => s.status !== "done").map((s) => `${s.id}: ${s.status}`) });
      fs.rmSync(f("issue.auto_failed"), { force: true });
      return send(res, 200, view(id));
    }
    if (sub === "auto-retry" && parts[4] && req.method === "POST") {
      fs.rmSync(f(`${path.basename(parts[4])}.auto_failed`), { force: true });
      return send(res, 200, view(id));
    }
    if (sub === "log" && parts[4]) {
      const file = path.join(d, "logs", `${path.basename(parts[4])}.log`);
      return send(res, 200, exists(file) ? readText(file).slice(-8000) : "", "text/plain; charset=utf-8");
    }
    if (sub === "transcript") return send(res, 200, readText(f("transcript.txt")), "text/plain; charset=utf-8");
    return send(res, 404, { error: "ruta no existe" });
  }

  return { handle, handlePublic, tick, nextAiJob, list, library };
}
