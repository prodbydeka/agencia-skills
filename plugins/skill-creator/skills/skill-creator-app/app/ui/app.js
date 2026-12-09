// SKILL CREATOR UI: skills (style breakdowns) + SCRIPT CREATOR
const $ = (s, el = document) => el.querySelector(s);
const main = $("#main");
const state = { route: "", project: null, script: null, sig: "", tab: "videos", onlySel: false, selDraft: null, me: null, doctor: null, auto: null };

const GROUPS = [
  { n: "01", t: "Links de referencia", steps: [] },
  { n: "02", t: "Elegir 20+ videos", steps: ["scan", "previews", "select"] },
  { n: "03", t: "References", steps: ["download", "analyze"] },
  { n: "04", t: "Screenshots", steps: ["frames", "shots", "apply"] },
  { n: "05", t: "Categorías", steps: ["describe"] },
  { n: "06", t: "Estructura de guion", steps: ["structure"] },
  { n: "07", t: "Skill", steps: ["skill"] },
  { n: "08", t: "FigJam", steps: ["figma"] },
];
const STATUS_TXT = {
  done: "Listo", running: "Corriendo", ready: "En cola", waiting_ai: "Turno de Claude",
  waiting_user: "Tu turno", error: "Error", blocked: "Pendiente",
};
const STEP_HELP = {
  scan: "Leyendo el perfil del creador y la lista de sus videos. Si la plataforma no deja listarlo sin sesión, Claude lo lista desde su navegador.",
  previews: "Armando una tira de frames de cada video para compararlo con el mejor video de referencia.",
  select: "Claude compara las tiras de frames contra el mejor video de referencia y propone al menos 20 videos con el mismo estilo. Después tú confirmas.",
  download: "Guardando los videos elegidos: en YouTube largo solo los links (se leen por streaming, sin ocupar disco); en reels, descarga completa.",
  analyze: "Transcribiendo cada video y midiendo su ritmo: cambios visuales y cortes por minuto, duración de cada toma, palabras por minuto y el gancho de los primeros 3 segundos.",
  frames: "Sacando frames y armando hojas de contacto para revisar cada video.",
  shots: "Claude revisa video por video, elige los momentos importantes y los categoriza.",
  apply: "Guardando los screenshots en resolución completa y sacando la paleta de cada categoría.",
  describe: "Claude describe cada categoría: de qué está hecha, fuentes, colores, tamaños y patrones.",
  structure: "Claude lee las transcripciones y el ritmo de todos los videos y saca la estructura de guion del estilo: ganchos, bloques, duración, CTA. Esto alimenta SCRIPT CREATOR.",
  skill: "Claude convierte todo el breakdown en una skill de edición (SKILL.md, referencias y kit de Remotion).",
  figma: "Arma el jam en FigJam con una sección por categoría, sus screenshots y su descripción.",
};
const PLATFORM = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", local: "Material propio" };
// Material propio: same pipeline, the texts change (nothing is scanned online or downloaded)
const LOCAL_HELP = {
  scan: "Leyendo la carpeta del material: duración, resolución y códec de cada video, y los documentos de contexto (guiones, propuestas).",
  previews: "Armando una tira de frames de cada video directo de la carpeta, sin copiar nada.",
  select: "Claude revisa todo el material, quita duplicados (copias, versiones repetidas) y lo que no sea del estilo, y elige el mejor video si no lo marcaste. Después tú confirmas.",
  download: "Haciendo copias 1080p H.264 de los videos elegidos en la carpeta References del proyecto (los originales no se tocan).",
};
const helpFor = (p, id) => (p?.source === "local" && LOCAL_HELP[id]) || STEP_HELP[id];
// what the user sees while a step runs: the process name and a progress bar, never the raw log (same as EDITOR)
const PROC = {
  scan: "Leyendo el perfil del creador", previews: "Armando las tiras de frames", download: "Guardando los videos elegidos",
  analyze: "Transcribiendo y midiendo el ritmo", frames: "Sacando frames y hojas de contacto", apply: "Guardando los screenshots",
  "select.claude": "Claude está eligiendo los videos", "shots.claude": "Claude está eligiendo y categorizando los screenshots",
  "describe.claude": "Claude está describiendo las categorías", "structure.claude": "Claude está sacando la estructura de guion",
  "skill.claude": "Claude está creando la skill", "script.claude": "Claude está escribiendo el guion", "revision.claude": "Claude está aplicando tus cambios",
};
const PROC_LOCAL = { scan: "Leyendo la carpeta del material", download: "Haciendo copias 1080p de los videos" };
const procTitle = (p, name) => (p?.source === "local" && PROC_LOCAL[name]) || PROC[name] || "Trabajando";
const progBox = (name, title, startedAt) => `<div class="prog" data-prog="${esc(name)}"${startedAt ? ` data-since="${esc(startedAt)}"` : ""}><div class="prog-head"><b>${esc(title)}</b><span class="prog-pct"></span></div><div class="prog-bar"><i></i></div><div class="prog-sub muted">Arrancando…</div></div>`;
const errBox = (name) => `<p class="errmsg" data-err="${esc(name)}">Revisando qué pasó…</p>`;
const progSince = {};
const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
// progress from the worker log: each finished item prints a ✓ (or ✗) line
function progressOf(p, name, txt) {
  const lines = String(txt || "").trim().split("\n").filter(Boolean);
  const last = lines[lines.length - 1] || "";
  if (/^Listo/.test(last)) return { pct: 100, sub: "Terminando…" };
  const done = lines.filter((l) => /^\s*[✓✗]/.test(l)).length;
  const total = { previews: p?.candidates?.items?.length, download: p?.selection?.selected?.length,
    frames: p?.references?.videos?.length, analyze: p?.references?.videos?.length }[name];
  const unit = { previews: "videos", download: "videos", frames: "videos", analyze: "videos" }[name];
  if (total) {
    if (name === "previews" && /Copia 1080p|Descargando el mejor/.test(last)) return { pct: 3, sub: "Preparando el mejor video…" };
    return { pct: Math.min(99, (100 * done) / total), sub: done ? `${done} de ${total} ${unit}` : "Arrancando…" };
  }
  if (name === "scan" && done) return { pct: null, sub: `${done} videos leídos` };
  return { pct: null, sub: null }; // nothing to measure: animated bar + elapsed time
}
function friendlyError(txt) {
  const lines = String(txt || "").trim().split("\n").map((l) => l.trim()).filter(Boolean);
  const msg = [...lines].reverse().find((l) => !/^(Traceback|File |\^|raise |During handling|subprocess\.|  )/.test(l) && !/^\s*at /.test(l) && !/^[✓]/.test(l)) || "";
  return msg.replace(/^(SystemExit|Exception|Error|RuntimeError|CalledProcessError):\s*/, "").slice(0, 220) || "El proceso se detuvo sin dar un motivo.";
}
const fmtSize = (b) => b >= 1e9 ? (b / 1e9).toFixed(1) + " GB" : Math.round(b / 1e6) + " MB";
// PUT one file to the project's material folder, with progress
function uploadFile(slug, file, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", `/api/projects/${enc(slug)}/upload?name=${enc(file.name)}`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => x.status < 300 ? resolve(JSON.parse(x.responseText)) : reject(new Error((() => { try { return JSON.parse(x.responseText).error; } catch { return x.statusText; } })()));
    x.onerror = () => reject(new Error("Se cortó la subida"));
    x.send(file);
  });
}
const FORMAT = { short: "Vertical", long: "Largo horizontal" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
const fmtNum = (n) => n == null ? "" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n);
const fmtT = (t) => { t = Number(t); return t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : `${Math.round(t * 10) / 10}s`; };
const guessFormat = (u) => /youtube\.com\/(watch|live)|youtu\.be\//i.test(u) ? "long" : "short";
const fileUrl = (slug, rel) => `/p/${encodeURIComponent(slug)}/${String(rel).split("/").map(encodeURIComponent).join("/")}`;
const enc = encodeURIComponent;

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), 2400);
}
async function api(path, opts = {}) {
  const r = await fetch(path, { headers: { "Content-Type": "application/json" }, ...opts });
  if (r.status === 401) { location.href = "/login.html"; throw new Error("Inicia sesión"); }
  const ct = r.headers.get("content-type") || "";
  const body = ct.includes("json") ? await r.json() : await r.text();
  if (!r.ok) throw new Error(body.error || r.statusText);
  return body;
}
const post = (path, body) => api(path, { method: "POST", body: JSON.stringify(body || {}) });
const copyBtn = (text, label = "Copiar", cls = "btn btn-sm") => `<button class="${cls}" data-copy="${esc(text)}">${label}</button>`;

// ---------- install check ----------
const AUTO_STEPS = new Set(["select", "shots", "describe", "structure", "skill"]);
function autoBox() {
  const a = state.auto;
  if (!a) return "";
  const status = !a.claude ? "Falta el comando claude. En la Terminal: curl -fsSL https://claude.ai/install.sh | bash y luego corre claude una vez para iniciar sesión"
    : !a.enabled ? "Apagado: tú pegas los prompts en Claude Code"
    : a.running ? `Trabajando: ${a.running.label}` : "Encendido: hace solo los pasos de IA";
  return `<div class="autobox${a.enabled && a.claude ? " on" : ""}">
    <label><input type="checkbox" data-auto-toggle ${a.enabled ? "checked" : ""} ${a.claude ? "" : "disabled"}> Claude automático</label>
    <div class="muted">${esc(status)}</div></div>`;
}
function doctorBanner() {
  const d = state.doctor;
  if (!d || d.ok) return "";
  const miss = d.checks.filter((c) => !c.ok);
  return `<div class="card action err doctor"><div>
    <div class="label" style="color:var(--red)">Instalación · faltan ${miss.length} herramientas en esta Mac</div>
    <h2>Antes de entrenar una skill</h2>
    <p class="muted" style="margin:6px 0 10px">Corre estos comandos en la Terminal (o pídele a Claude Code: “Revisa la instalación de SKILL CREATOR”), y luego “Revisar de nuevo”.</p>
    ${miss.map((c) => `<div class="fixrow"><div><b>${esc(c.label)}</b> <span class="muted">· para ${esc(c.neededFor)}</span></div><div class="prompt">${esc(c.fix)}</div></div>`).join("")}
  </div><button class="btn btn-sm" data-doctor>Revisar de nuevo</button></div>`;
}

// ---------- session ----------
async function loadMe() {
  state.me = await api("/auth/me").catch(() => null);
  const u = state.me?.user;
  $("#userBox").innerHTML = !state.me?.enabled
    ? `<div class="warn-note">Login con Google sin configurar: la app está abierta solo en esta Mac.</div>`
    : u ? `<div class="useremail">${u.picture ? `<img src="${esc(u.picture)}" alt="">` : ""}<span>${esc(u.name || u.email)}</span></div>
        <button class="btn btn-sm btn-ghost" id="logout">Salir</button>` : "";
  const lo = $("#logout");
  if (lo) lo.onclick = async () => { await post("/auth/logout"); location.href = "/login.html"; };
}

// ---------- sidebar ----------
async function renderSidebar() {
  api("/api/auto").then((a) => { state.auto = a; const el = $("#autoBox"); if (el && document.activeElement?.dataset?.autoToggle === undefined) el.innerHTML = autoBox(); }).catch(() => {});
  if (typeof Editor !== "undefined" && Editor.owns(state.route)) return Editor.sidebar();
  if (typeof Brands !== "undefined" && Brands.owns(state.route)) return Brands.sidebar();
  const inScripts = state.route.startsWith("#/scripts");
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === (inScripts ? "scripts" : "skills")));
  if (inScripts) {
    const list = await api("/api/scripts").catch(() => []);
    const id = state.route.startsWith("#/scripts/") ? decodeURIComponent(state.route.slice(10)) : null;
    $("#sideList").innerHTML = `<a class="btn btn-grad new-btn" href="#/scripts/new">+ Nuevo guion</a>
      <div class="label side-label">Guiones</div>
      <nav class="projects">${list.length ? list.map((s) => `
        <a class="proj ${s.id === id ? "active" : ""}" href="#/scripts/${enc(s.id)}">
          <div class="proj-name">${esc(s.title)}</div>
          <div class="proj-sub">${esc(s.style)} · ${esc(STATUS_TXT[s.status])}</div>
        </a>`).join("") : `<div class="proj-sub" style="padding:0 6px">Todavía no hay guiones.</div>`}</nav>`;
    return;
  }
  const list = await api("/api/projects").catch(() => []);
  const slug = state.route.startsWith("#/p/") ? decodeURIComponent(state.route.slice(4)) : null;
  $("#sideList").innerHTML = `<a class="btn btn-grad new-btn" href="#/new">+ Nueva skill</a>
    <div class="label side-label">Skills en proceso</div>
    <nav class="projects">${list.length ? list.map((p) => `
      <a class="proj ${p.slug === slug ? "active" : ""}" href="#/p/${enc(p.slug)}">
        <div class="proj-name">${esc(p.styleName)}</div>
        <div class="proj-sub">${p.source === "local" ? "" : esc(p.creatorName) + " · "}${esc(PLATFORM[p.platform] || "")}${p.format === "long" ? " largo" : ""} · ${p.current ? esc(STATUS_TXT[p.current.status] + ": " + p.current.label) : "Completa"}</div>
        <div class="bar"><i style="width:${Math.round(p.progress * 100)}%"></i></div>
      </a>`).join("") : `<div class="proj-sub" style="padding:0 6px">Todavía no hay skills.</div>`}</nav>`;
}

// ---------- new skill ----------
const newState = { files: [], folder: null };
function renderNew() {
  main.dataset.format = "short";
  newState.files = []; newState.folder = null;
  main.innerHTML = doctorBanner() + `
    <div class="hero">
      <div class="label" style="color:var(--navy)">Entrenar una skill nueva</div>
      <h1>De tus referencias<br>a una skill de edición.</h1>
      <p>Parte de un creador de redes (Instagram, TikTok o YouTube) o de tu propio material: una carpeta con videos que tú editaste. La app elige los videos del estilo, los transcribe, saca screenshots de cada parte de la edición, los categoriza en FigJam, describe cada categoría y saca la estructura de guion para SCRIPT CREATOR.</p>
    </div>
    <form class="card form" id="newForm">
      <div class="field">
        <label>¿De dónde salen las referencias?</label>
        <div class="seg" id="srcSeg">
          <label><input type="radio" name="source" value="social" checked><span><b>Creador de redes</b>Perfil de Instagram, TikTok o YouTube</span></label>
          <label><input type="radio" name="source" value="local"><span><b>Material propio</b>Una carpeta o archivos con videos que tú editaste</span></label>
        </div>
      </div>
      <fieldset id="fsSocial" class="fs">
        <div class="field">
          <label>Link del creador de referencia</label>
          <input name="creatorUrl" placeholder="instagram.com/usuario  ·  tiktok.com/@usuario  ·  youtube.com/@canal" required>
          <div class="hint">Perfil de Instagram o TikTok, o canal de YouTube.</div>
        </div>
        <div class="field">
          <label>Mejor video de referencia</label>
          <input name="bestUrl" placeholder="instagram.com/reel/…  ·  tiktok.com/@usuario/video/…  ·  youtube.com/watch?v=…" required>
          <div class="hint">El video que mejor representa el estilo. Todos los videos elegidos se van a parecer a este.</div>
        </div>
      </fieldset>
      <fieldset id="fsLocal" class="fs" hidden disabled>
        <div class="field">
          <label>Material</label>
          <div class="seg" id="modeSeg">
            <label><input type="radio" name="mode" value="folder" checked><span><b>Carpeta de la Mac</b>Lee los videos donde están, sin copiarlos</span></label>
            <label><input type="radio" name="mode" value="upload"><span><b>Subir archivos</b>Arrastra los videos (se guardan en el proyecto)</span></label>
          </div>
        </div>
        <div class="field" id="folderField">
          <label>Carpeta con los videos de referencia</label>
          <div class="inrow"><input name="localDir" placeholder="/Users/tú/Videos/MIS REFERENCIAS"><button class="btn btn-sm" type="button" id="pickFolder">Elegir carpeta…</button></div>
          <div class="hint" id="folderInfo">Elige la carpeta en Finder o pega la ruta. Los PDF y textos de la carpeta (guiones, propuestas) también se leen como contexto.</div>
        </div>
        <div class="field" id="uploadField" hidden>
          <label>Videos de referencia</label>
          <div class="drop" id="drop"><input type="file" id="fileIn" multiple accept="video/*,.pdf,.txt,.md,.docx,.rtf" hidden>
            <b>Arrastra aquí los videos (y si quieres, guiones o PDFs)</b><span>o <a href="#" id="pickFiles">elígelos en la Mac</a> · mp4, mov, m4v…</span></div>
          <div id="fileList" class="filelist"></div>
        </div>
        <div class="field" id="bestField" hidden>
          <label>Mejor video <span class="muted">(opcional)</span></label>
          <select name="bestFile"><option value="">Que Claude lo elija</option></select>
          <div class="hint">El que mejor representa el estilo. Se usa para comparar y para “Probar la skill”.</div>
        </div>
      </fieldset>
      <div class="field">
        <label>Formato</label>
        <div class="seg" id="fmtSeg">
          <label><input type="radio" name="format" value="short" checked><span><b>Vertical</b>Reels, TikToks, Shorts</span></label>
          <label><input type="radio" name="format" value="long"><span><b>Largo horizontal</b>Videos de YouTube (vlogs, lifestyle)</span></label>
        </div>
        <div class="hint" id="fmtHint">Se elige solo según el link del mejor video; puedes cambiarlo.</div>
      </div>
      <div class="row2">
        <div class="field" id="creatorNameField">
          <label>Nombre del creador <span class="muted">(opcional)</span></label>
          <input name="creatorName" placeholder="JOSEPH">
          <div class="hint">La carpeta se va a llamar “[nombre] References”.</div>
        </div>
        <div class="field">
          <label id="styleLabel">Nombre del estilo <span class="muted">(opcional)</span></label>
          <input name="styleName" placeholder="IG VIRAL">
          <div class="hint">Es el nombre del jam en FigJam y de la skill.</div>
        </div>
      </div>
      <div style="display:flex;gap:12px;align-items:center">
        <button class="btn btn-grad" type="submit">Empezar</button>
        <span class="err" id="formErr"></span>
      </div>
    </form>`;
  const form = $("#newForm");
  const isLocal = () => form.source.value === "local";
  const mode = () => form.mode?.value || "folder";
  const sync = () => {
    const local = isLocal();
    $("#fsSocial").hidden = $("#fsSocial").disabled = local;
    $("#fsLocal").hidden = $("#fsLocal").disabled = !local;
    $("#folderField").hidden = mode() !== "folder";
    $("#uploadField").hidden = mode() !== "upload";
    $("#bestField").hidden = !(local && mode() === "folder" && newState.folder?.videos.length);
    $("#creatorNameField").hidden = local;
    $("#styleLabel").innerHTML = local ? "Nombre del estilo" : `Nombre del estilo <span class="muted">(opcional)</span>`;
    form.styleName.placeholder = local ? "XIAOMI" : "IG VIRAL";
    form.styleName.required = local;
    $("#fmtHint").textContent = local ? "Vertical si tus videos son 9:16; largo horizontal si son 16:9." : "Se elige solo según el link del mejor video; puedes cambiarlo.";
  };
  form.addEventListener("change", (e) => { if (["source", "mode"].includes(e.target.name)) sync(); });
  form.bestUrl.addEventListener("input", (e) => { $(`#fmtSeg input[value=${guessFormat(e.target.value)}]`).checked = true; });

  const showFolder = (r) => {
    newState.folder = r;
    form.localDir.value = r.dir;
    const v = r.videos.length, d = r.docs.length;
    const total = r.videos.reduce((a, x) => a + x.size, 0);
    $("#folderInfo").innerHTML = v ? `<b>${v} videos</b> (${fmtSize(total)})${d ? ` · ${d} documentos de contexto: ${r.docs.slice(0, 4).map((x) => esc(x.name)).join(", ")}${d > 4 ? "…" : ""}` : ""}`
      : `<span class="err">Esa carpeta no tiene videos.</span>`;
    form.bestFile.innerHTML = `<option value="">Que Claude lo elija</option>` + r.videos.map((x) => `<option value="${esc(x.path)}">${esc(x.name)}</option>`).join("");
    if (!form.styleName.value) {
      const guess = r.dir.split("/").pop().replace(/\b(references?|referencias?|refs?)\b/gi, "").trim();
      if (guess) form.styleName.value = guess.toUpperCase();
    }
    sync();
  };
  $("#pickFolder").onclick = async () => {
    $("#folderInfo").textContent = "Elige la carpeta en la ventana de Finder…";
    try { const r = await post("/api/local/pick"); if (!r.cancelled) showFolder(r); else sync(), ($("#folderInfo").textContent = "Elige la carpeta en Finder o pega la ruta."); }
    catch (err) { $("#folderInfo").innerHTML = `<span class="err">${esc(err.message)}</span>`; }
  };
  form.localDir.addEventListener("change", async () => {
    if (!form.localDir.value.trim()) return;
    try { showFolder(await api(`/api/local/list?dir=${enc(form.localDir.value)}`)); }
    catch (err) { newState.folder = null; $("#folderInfo").innerHTML = `<span class="err">${esc(err.message)}</span>`; sync(); }
  });

  const listFiles = (prog = []) => {
    $("#fileList").innerHTML = newState.files.map((f, i) => `<div class="frow"><span>${esc(f.name)}</span><span class="stat">${fmtSize(f.size)}${prog[i] != null ? ` · ${Math.round(prog[i] * 100)}%` : ""}</span>${prog.length ? "" : `<button type="button" class="btn btn-sm btn-ghost" data-rmfile="${i}">×</button>`}</div>`).join("");
    $("#fileList").querySelectorAll("[data-rmfile]").forEach((b) => (b.onclick = () => { newState.files.splice(Number(b.dataset.rmfile), 1); listFiles(); }));
  };
  const add = (files) => { newState.files.push(...[...files].filter((f) => /\.(mp4|mov|m4v|mkv|webm|avi|pdf|txt|md|docx?|rtf)$/i.test(f.name))); listFiles(); };
  const drop = $("#drop"), input = $("#fileIn");
  $("#pickFiles").onclick = (e) => { e.preventDefault(); input.click(); };
  input.onchange = () => add(input.files);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); add(e.dataTransfer.files); };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; $("#formErr").textContent = "";
    try {
      const body = Object.fromEntries(new FormData(form));
      if (isLocal() && mode() === "upload" && !newState.files.some((f) => /\.(mp4|mov|m4v|mkv|webm|avi)$/i.test(f.name))) throw new Error("Agrega al menos un video.");
      const { slug } = await post("/api/projects", body);
      if (isLocal() && mode() === "upload") {
        const prog = newState.files.map(() => 0);
        for (let i = 0; i < newState.files.length; i++) {
          await uploadFile(slug, newState.files[i], (x) => { prog[i] = x; listFiles(prog); });
          prog[i] = 1; listFiles(prog);
        }
        await post(`/api/projects/${enc(slug)}/material-done`);
      }
      location.hash = `#/p/${enc(slug)}`;
    } catch (err) { $("#formErr").textContent = err.message; btn.disabled = false; }
  };
  sync();
}

// ---------- project ----------
function groupStatus(p, g) {
  if (!g.steps.length) return p.material && !p.material.ready ? "waiting_user" : "done";
  const st = g.steps.map((id) => p.steps.find((s) => s.id === id).status);
  if (st.includes("error")) return "error";
  if (st.every((s) => s === "done")) return "done";
  if (st.includes("waiting_user")) return "waiting_user";
  if (st.includes("waiting_ai")) return "waiting_ai";
  if (st.includes("running") || st.includes("ready")) return "running";
  return "blocked";
}

function stepCard(p, s) {
  if (s.status === "waiting_ai" && s.id === "scan") return `<div class="card action ai"><div>
      <div class="label" style="color:#8A5A0E">Turno de Claude · ${esc(s.label)}</div>
      <h2>La plataforma no dejó listar el perfil sin sesión</h2>
      <p class="muted" style="margin:6px 0 0">Claude lo puede listar desde su navegador. Pega esto en Claude Code:</p>
      <div class="prompt">${esc(s.prompt)}</div>
      <p class="muted" style="margin:14px 0 6px">O pega tú los links de los videos del perfil (uno por línea, mientras más mejor, ~40–60):</p>
      <textarea id="pasteLinks" rows="5" placeholder="https://www.instagram.com/reel/…"></textarea>
      <div class="btnrow" style="margin-top:8px"><button class="btn btn-dark btn-sm" data-paste-links>Usar estos links</button></div>
    </div>${copyBtn(s.prompt, "Copiar", "btn btn-dark btn-sm")}</div>`;
  if (s.status === "waiting_ai") {
    const a = state.auto;
    const autoOn = a?.enabled && a?.claude && AUTO_STEPS.has(s.id);
    const note = s.autoFailed
      ? `<p class="errmsg">Claude automático no terminó este paso. Reintenta o pega el prompt en Claude Code.</p>`
      : autoOn ? `<p class="muted" style="margin:6px 0 0">${a.running ? `Claude automático está en otro paso (${esc(a.running.label)}); sigue este después.` : "Claude automático lo empieza en unos segundos."} También puedes pegarlo a mano:</p>`
      : `<p class="muted" style="margin:6px 0 0">${esc(helpFor(p, s.id))} Pega esto en Claude Code (en este proyecto):</p>`;
    return `<div class="card action ai"><div>
      <div class="label" style="color:#8A5A0E">Turno de Claude · ${esc(s.label)}</div>
      <h2>${esc(s.label)}</h2>${note}
      <div class="prompt">${esc(s.prompt)}</div></div><div class="btnrow">${s.autoFailed && a?.enabled ? `<button class="btn btn-sm" data-auto-retry="${s.id}">Reintentar con Claude</button>` : ""}${copyBtn(s.prompt, "Copiar", "btn btn-dark btn-sm")}</div></div>`;
  }
  if (s.status === "waiting_user" && s.id === "scan" && p.material) {
    const m = p.material.files;
    return `<div class="card action ai"><div style="min-width:0">
      <div class="label" style="color:#8A5A0E">Tu turno · Material</div>
      <h2>Sube los videos de referencia</h2>
      <p class="muted" style="margin:6px 0 10px">Cuando estén todos, dale “Listo, empezar”: la app lee el material y sigue sola.</p>
      <div class="drop" id="pDrop"><input type="file" id="pFileIn" multiple accept="video/*,.pdf,.txt,.md,.docx,.rtf" hidden>
        <b>Arrastra aquí los videos</b><span>o <a href="#" id="pPick">elígelos en la Mac</a></span></div>
      <div class="filelist" id="pFiles">${[...m.videos, ...m.docs].map((f) => `<div class="frow"><span>${esc(f.name)}</span><span class="stat">${fmtSize(f.size)}</span><button class="btn btn-sm btn-ghost" data-mat-rm="${esc(f.name)}">×</button></div>`).join("")}</div>
    </div><button class="btn btn-dark btn-sm" data-mat-done ${m.videos.length ? "" : "disabled"}>Listo, empezar</button></div>`;
  }
  if (s.status === "waiting_user" && s.id === "select") return `<div class="card action ai"><div>
      <div class="label" style="color:#8A5A0E">Tu turno · Revisar selección</div>
      <h2>Revisa los ${p.selection?.selected?.length || 0} videos que eligió Claude</h2>
      <p class="muted" style="margin:6px 0 0">Quita o agrega videos tocando las tarjetas en la pestaña “Videos del perfil”, y confirma. La descarga arranca sola después de confirmar.</p></div>
      <button class="btn btn-dark btn-sm" data-tab="videos">Revisar</button></div>`;
  if (s.status === "waiting_user" && s.id === "figma") {
    const pr = `Corre SKILL CREATOR, paso "figjam", proyecto ${p.slug}`;
    return `<div class="card action ai"><div>
      <div class="label" style="color:#8A5A0E">Tu turno · FigJam</div>
      <h2>Armar el jam “${esc(p.styleName)}”</h2>
      <p class="muted" style="margin:6px 0 0">Corre el plugin (pestaña FigJam) o pídele a Claude que lo arme desde su navegador:</p>
      <div class="prompt">${esc(pr)}</div></div>${copyBtn(pr, "Copiar", "btn btn-dark btn-sm")}</div>`;
  }
  if (s.status === "error") return `<div class="card action err"><div>
      <div class="label" style="color:var(--red)">Error · ${esc(s.label)}</div>
      <h2>Algo falló en “${esc(s.label)}”</h2>
      ${errBox(s.id)}</div>
      <button class="btn btn-sm" data-run="${s.id}">Reintentar</button></div>`;
  const isAi = s.kind === "ai";
  return `<div class="card action"><div>
      <div class="label">${isAi ? "Claude trabajando" : "Corriendo"} · ${esc(s.label)}</div>
      <h2>${esc(s.label)}</h2>
      ${progBox(isAi ? `${s.id}.claude` : s.id, procTitle(p, isAi ? `${s.id}.claude` : s.id), isAi && state.auto?.running?.key === `${p.slug}:${s.id}` ? state.auto.running.startedAt : null)}
      <p class="muted" style="margin:8px 0 0">${esc(helpFor(p, s.id))}</p></div><div></div></div>`;
}

function actionCards(p) {
  const active = p.steps.filter((s) => ["running", "ready", "waiting_ai", "waiting_user", "error"].includes(s.status));
  if (active.length) return active.map((s) => stepCard(p, s)).join("");
  if (p.steps.some((s) => s.status !== "done")) return "";
  const test = `Prueba la skill "${p.styleName}" con un clip de demo y compárala con el mejor video de referencia del proyecto ${p.slug}`;
  const pub = `Publica la skill "${p.styleName}" en el marketplace agencia-skills (proyecto ${p.slug} de SKILL CREATOR)`;
  return `<div class="card action done-card"><div>
    <div class="label" style="color:#145C3A">Proceso completo</div>
    <h2>La skill “${esc(p.styleName)}” está lista.</h2>
    ${p.skill?.path ? `<p class="muted" style="margin:6px 0 0">Vive en <code>${esc(p.skill.path)}</code>${p.skill.demo ? ` · demo: <code>${esc(p.skill.demo)}</code>` : ""}.</p>` : ""}
    <div class="btnrow">
      <a class="btn btn-grad btn-sm" href="#/scripts/new?style=${enc(p.slug)}">Crear guion con este estilo</a>
      ${copyBtn(test, "Probar la skill (copiar prompt)")}
      ${copyBtn(pub, "Publicar en el marketplace (copiar prompt)")}
    </div></div><div></div></div>`;
}

function tabVideos(p) {
  const c = p.candidates;
  const reviewing = p.steps.find((s) => s.id === "select").status === "waiting_user";
  const sel = p.selection?.selected || [];
  if (reviewing && !state.selDraft) state.selDraft = new Set(sel.map((s) => s.id));
  const selIds = new Map(sel.map((s, i) => [s.id, { ...s, n: i + 1 }]));
  const best = p.hasBest ? `
    <div class="card best">
      <video src="${fileUrl(p.slug, "reference/best.mp4")}" controls preload="metadata" playsinline></video>
      <div>
        <div class="label">Mejor video de referencia</div>
        <h2 style="margin:4px 0 12px">El estilo a encontrar</h2>
        ${p.hasBestStrip ? `<img src="${fileUrl(p.slug, "reference/best_strip.jpg")}" alt="">` : ""}
        ${p.selection?.summary ? `<p class="muted">${md(p.selection.summary)}</p>` : ""}
      </div>
    </div>` : "";
  const local = p.source === "local";
  if (!c) return best + `<div class="empty">${local ? "Leyendo el material…" : "Escaneando el perfil del creador…"}</div>`;
  let items = c.items;
  if (state.onlySel && selIds.size && !reviewing) items = items.filter((x) => selIds.has(x.id));
  const cards = items.map((x) => {
    const s = selIds.get(x.id);
    const on = reviewing ? state.selDraft.has(x.id) : Boolean(s);
    const why = s?.reason || (p.selection?.rejected || []).find((r) => r.id === x.id)?.reason;
    return `<div class="cand ${on ? "sel" : selIds.size ? "dim" : ""} ${reviewing ? "pick" : ""}" ${reviewing ? `data-pick="${esc(x.id)}"` : ""}>
      <img class="strip" loading="lazy" src="${fileUrl(p.slug, `previews/${x.id}_strip.jpg`)}" onerror="this.onerror=null;this.src='${x.thumb ? fileUrl(p.slug, x.thumb) : ""}'" alt="">
      <div class="meta">
        <div class="top">
          ${reviewing ? `<span class="check ${on ? "on" : ""}">${on ? "✓ Elegido" : "Agregar"}</span>` : s ? `<span class="badge">Elegido · ${String(s.n).padStart(2, "0")}</span>` : `<span class="stat">${esc(x.id)}</span>`}
          <span class="stat">${x.views ? fmtNum(x.views) + " views · " : ""}${x.duration ? fmtT(Math.round(x.duration)) : ""}${x.width ? ` · ${x.width}×${x.height}` : ""}
            · <a href="${x.local ? `/api/projects/${enc(p.slug)}/source/${enc(x.id)}` : esc(x.url)}" target="_blank" rel="noopener">abrir</a></span>
        </div>
        ${why ? `<div class="why ${s ? "" : "no"}">${esc(why)}</div>` : ""}
        <div class="cap">${esc(x.caption)}</div>
      </div></div>`;
  }).join("");
  const reviewBar = reviewing ? `<div class="reviewbar"><div><b>${state.selDraft.size}</b> videos elegidos <span class="muted">(mínimo recomendado ${p.minVideos || 20})</span></div>
      <div class="btnrow"><button class="btn btn-sm" data-sel-reset>Volver a la propuesta de Claude</button>
      <button class="btn btn-dark btn-sm" data-sel-confirm ${state.selDraft.size ? "" : "disabled"}>Confirmar y descargar</button></div></div>` : "";
  return best + reviewBar + `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:12px;flex-wrap:wrap">
      <div><h2>${c.items.length} videos ${local ? "del material" : "del perfil"}</h2>${local && c.docs?.length ? `<div class="muted">Contexto: ${c.docs.map((d) => esc(d.name)).join(" · ")}</div>` : ""}<div class="muted">${reviewing ? "Toca una tarjeta para agregarla o quitarla" : selIds.size ? `${selIds.size} elegidos con el mismo estilo` : "Esperando la selección"}</div></div>
      ${selIds.size && !reviewing ? `<label class="chip"><input type="checkbox" id="onlySel" ${state.onlySel ? "checked" : ""}> Solo elegidos</label>` : ""}
    </div>
    <div class="grid g-cands">${cards}</div>`;
}

function pacingBlock(p) {
  const pc = p.pacing;
  if (!pc) return "";
  const s = pc.summary || {};
  const stat = (v, l) => `<div class="kpi"><b>${v ?? "–"}</b><span>${l}</span></div>`;
  return `<div class="card" style="margin-bottom:22px">
    <div class="label">Ritmo promedio del estilo</div>
    <div class="kpis">
      ${stat(s.duration ? fmtT(s.duration) : null, "duración")}
      ${stat(s.words, "palabras")}
      ${stat(s.wpm, "palabras / min")}
      ${stat(s.changesPerMin, "cambios visuales / min")}
      ${stat(s.cutsPerMin, "cortes duros / min")}
      ${stat(s.avgShot ? s.avgShot + " s" : null, "toma promedio")}
      ${stat(s.firstWordAt != null ? s.firstWordAt + " s" : null, "primera palabra")}
    </div>
    <details style="margin-top:14px"><summary class="label" style="cursor:pointer">Video por video</summary>
      <div class="tblwrap"><table class="tbl"><tr><th>#</th><th>Duración</th><th>Palabras</th><th>Pal/min</th><th>Cambios/min</th><th>Cortes/min</th><th>Toma</th><th>Gancho (3 s)</th></tr>
      ${pc.videos.map((v) => `<tr><td>${String(v.video).padStart(2, "0")}</td><td>${fmtT(v.duration)}</td><td>${v.words}</td><td>${v.wpm ?? "–"}</td><td>${v.changesPerMin ?? "–"}</td><td>${v.cutsPerMin ?? "–"}</td><td>${v.avgShot ?? "–"} s</td><td class="hookcell">${esc(v.hook3s)} <a href="${fileUrl(p.slug, `transcripts/r${String(v.video).padStart(2, "0")}.txt`)}" target="_blank">transcripción</a></td></tr>`).join("")}
      </table></div></details></div>`;
}

const ytId = (u) => (String(u || "").match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/) || [])[1];
function tabRefs(p) {
  const r = p.references;
  const title = esc(p.referencesDir || p.creator.name + " References");
  if (!r) return `<h2>${title}</h2><div class="empty" style="margin-top:14px">Los videos elegidos se descargan aquí.</div>`;
  return pacingBlock(p) + `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
      <div><h2>${title}</h2><div class="muted">${r.videos.length} videos · ${r.stream ? "por streaming, sin descargar (solo links)" : `skill-creator/projects/${esc(p.slug)}/${title}/`}${r.local ? " · copias 1080p, los originales siguen en tu carpeta" : ""}</div></div>
      <a class="btn btn-sm" href="${fileUrl(p.slug, p.referencesDir + "/fuentes.txt")}" target="_blank">fuentes.txt</a></div>
    <div class="grid g-vids">${r.videos.map((v) => `
      <div class="vid">${v.file ? `<video src="${fileUrl(p.slug, v.file)}" controls preload="metadata" playsinline></video>`
        : ytId(v.url) ? `<iframe src="https://www.youtube-nocookie.com/embed/${ytId(v.url)}" loading="lazy" allowfullscreen title="${esc(v.title || "")}"></iframe>`
        : `<a href="${esc(v.url)}" target="_blank" rel="noopener"><img src="${fileUrl(p.slug, `thumbs/${v.id}.jpg`)}" alt=""></a>`}
        <div class="meta"><b>${String(v.n).padStart(2, "0")}</b><span class="stat">${fmtT(Math.round(v.duration))} · ${v.source ? esc(v.title || v.source.split("/").pop()) : `<a href="${esc(v.url)}" target="_blank" rel="noopener">link</a>`}</span></div></div>`).join("")}</div>`;
}

const catsOf = (p) => (p.categoryList || []).map((c) => ({ ...c, id: String(c.id).padStart(2, "0") }));
const shotsOf = (p, catId) => (p.shots?.shots || []).filter((s) => s.file && !s.deleted && String(s.category).padStart(2, "0") === catId);
const swatches = (list) => list?.length ? `<div class="swatches">${list.map((c) => `<span class="sw"><i style="background:${esc(c.hex || c)}"></i>${esc(c.hex || c)}${c.share ? ` <em>${Math.round(c.share * 100)}%</em>` : ""}</span>`).join("")}</div>` : "";

function tabShots(p) {
  if (!p.shots?.shots?.some((s) => s.file)) {
    const sheets = p.sheets?.sheets?.length;
    return `<div class="empty">${sheets ? `${sheets} hojas de contacto listas. Esperando a que Claude elija y categorice los screenshots.` : "Los screenshots aparecen aquí después de descargar los videos."}</div>`;
  }
  const cats = catsOf(p);
  const opts = cats.map((c) => `<option value="${c.id}">${c.id} · ${esc(c.name)}</option>`).join("") + `<option value="__new">+ Nueva categoría…</option>`;
  const dirty = p.shotsDirty ? `<div class="reviewbar"><div>Moviste o quitaste screenshots. Aplica los cambios para regenerar los archivos y la paleta.</div>
    <button class="btn btn-dark btn-sm" data-run="apply">Aplicar cambios</button></div>` : "";
  return dirty + `<p class="muted" style="margin-top:0">Pasa el mouse sobre un screenshot para moverlo de categoría o quitarlo.</p>` + cats.map((c) => {
    const ss = shotsOf(p, c.id);
    if (!ss.length) return "";
    return `<div class="catblock"><div class="cathead"><span class="catnum">${c.id}</span><h3>${esc(c.name)}</h3>
      ${c.added ? `<span class="new-tag">CATEGORÍA NUEVA</span>` : ""}<span class="stat">${ss.length} screenshots</span></div>
      ${swatches(p.palette?.[c.id])}
      <div class="grid g-shots" style="margin-top:10px">${ss.map((s) => `<div class="shot" data-zoom="${fileUrl(p.slug, s.file)}" data-cap="${esc(`r${s.video} · ${fmtT(s.t)} · ${s.note || ""}`)}">
        <img loading="lazy" src="${fileUrl(p.slug, s.file)}" alt=""><span>r${s.video} · ${fmtT(s.t)}</span>
        <div class="shot-tools"><select data-move="${esc(s.file)}"><option value="">Mover a…</option>${opts}</select><button data-del="${esc(s.file)}" title="Quitar">×</button></div></div>`).join("")}</div></div>`;
  }).join("");
}

function tabCats(p) {
  const cats = catsOf(p);
  if (!cats.some((c) => c.makeup)) return `<div class="empty">Claude describe aquí cada categoría (de qué está hecha, fuentes, colores, tamaños y patrones) después de categorizar los screenshots.</div>`;
  const overview = p.categories?.overview ? `<div class="card" style="margin-bottom:22px"><div class="label">Sistema base del estilo</div><div class="qa" style="margin-top:8px"><div class="a">${md(p.categories.overview)}</div></div></div>` : "";
  return overview + cats.filter((c) => c.makeup).map((c) => {
    const ss = shotsOf(p, c.id).slice(0, 6);
    const pal = c.palette || (String(c.colors || "").match(/#[0-9A-Fa-f]{6}\b/g) || []);
    return `<div class="card catblock">
      <div class="cathead"><span class="catnum">${c.id}</span><h2>${esc(c.name)}</h2>${c.added ? `<span class="new-tag">CATEGORÍA NUEVA</span>` : ""}</div>
      <div class="desc">
        <div class="thumbs">${ss.map((s) => `<img loading="lazy" src="${fileUrl(p.slug, s.file)}" data-zoom="${fileUrl(p.slug, s.file)}" data-cap="r${s.video} · ${fmtT(s.t)}" alt="">`).join("")}</div>
        <div class="qa">
          <div><div class="q">1 · ¿De qué está hecha?</div><div class="a">${md(c.makeup)}</div></div>
          <div><div class="q">2 · Fuentes</div><div class="a">${md(c.fonts)}</div></div>
          <div><div class="q">3 · Colores</div><div class="a">${md(c.colors)}</div>${swatches([...new Set(pal.map((h) => h.toUpperCase()))])}</div>
          <div><div class="q">4 · Tamaños y patrones</div><div class="a">${md(c.sizes)}</div></div>
        </div>
      </div></div>`;
  }).join("");
}

function tabStructure(p) {
  const st = p.structure;
  if (!st) return `<div class="empty">Cuando estén las transcripciones y las categorías, Claude saca aquí la estructura de guion del estilo (ganchos, bloques, duración, CTA). Es la base de SCRIPT CREATOR.</div>`;
  const list = (arr) => (arr || []).map((x) => `<li>${md(typeof x === "string" ? x : x.text || JSON.stringify(x))}</li>`).join("");
  const examples = (arr) => arr?.length ? `<div class="examples">${arr.map((e) => `<span>“${esc(e)}”</span>`).join("")}</div>` : "";
  return `<div class="card" style="margin-bottom:18px">
      <div class="label">Estructura del estilo</div>
      <p style="margin:8px 0 0">${md(st.summary)}</p>
      <div class="kpis" style="margin-top:14px">
        ${st.durationRange ? `<div class="kpi"><b>${esc(st.durationRange)}</b><span>duración</span></div>` : ""}
        ${st.wordsRange ? `<div class="kpi"><b>${esc(st.wordsRange)}</b><span>palabras</span></div>` : ""}
        ${st.beats ? `<div class="kpi"><b>${st.beats.length}</b><span>bloques</span></div>` : ""}
      </div>
    </div>
    ${st.beats ? `<div class="card" style="margin-bottom:18px"><div class="label">Bloques del guion</div>
      <div class="timeline">${st.beats.map((b) => `<div style="flex:${Math.max(4, Math.round((b.share || 0.1) * 100))}"><b>${esc(b.name)}</b><span>${b.share ? Math.round(b.share * 100) + "%" : ""}</span></div>`).join("")}</div>
      ${st.beats.map((b) => `<div class="beat"><h3>${esc(b.name)} <span class="stat">${esc(b.timing || "")}</span></h3><p>${md(b.purpose)}</p>${b.patterns ? `<ul>${list(b.patterns)}</ul>` : ""}${examples(b.examples)}</div>`).join("")}</div>` : ""}
    ${st.hookPatterns ? `<div class="card" style="margin-bottom:18px"><div class="label">Tipos de gancho</div>${st.hookPatterns.map((h) => `<div class="beat"><h3>${esc(h.name)}</h3>${h.template ? `<div class="prompt">${esc(h.template)}</div>` : ""}${examples(h.examples)}</div>`).join("")}</div>` : ""}
    ${st.rules ? `<div class="card" style="margin-bottom:18px"><div class="label">Reglas de escritura</div><ul class="rules">${list(st.rules)}</ul></div>` : ""}
    ${st.ctaPatterns ? `<div class="card"><div class="label">Cierres y CTA</div><ul class="rules">${list(st.ctaPatterns)}</ul></div>` : ""}`;
}

function tabFigma(p) {
  const f = p.figma;
  const pr = `Corre SKILL CREATOR, paso "figjam", proyecto ${p.slug}`;
  return `<div class="card" style="max-width:860px">
    <div class="label">Jam en FigJam</div>
    <h2 style="margin:4px 0 6px">${esc(p.styleName)}</h2>
    ${f?.url ? `<p><a class="btn btn-grad" href="${esc(f.url)}" target="_blank" rel="noopener">Abrir el jam en FigJam</a> <span class="muted" style="margin-left:8px">Armado ${esc(new Date(f.builtAt).toLocaleString())}</span></p>` : f ? `<p class="muted">Jam armado ${esc(new Date(f.builtAt).toLocaleString())}.</p>` : ""}
    <p class="muted">Una sección por categoría, con sus screenshots a la izquierda y su descripción a la derecha.</p>
    <h3 style="margin-top:18px">Opción A · Plugin de SKILL CREATOR (en Figma desktop)</h3>
    <ol class="steps-list">
      <li>Solo la primera vez: <b>Plugins → Development → Import plugin from manifest…</b> y elige <code>skill-creator/figma-plugin/manifest.json</code>.</li>
      <li>Crea un FigJam nuevo y nómbralo <b>${esc(p.styleName)}</b>.</li>
      <li>Corre <b>Plugins → Development → SKILL CREATOR</b>, pega el token la primera vez, elige <b>${esc(p.styleName)}</b> y dale <b>Armar jam</b>.</li>
    </ol>
    <p class="muted" style="margin:0">El token del plugin está en <code>skill-creator/.data/token</code> (solo en esta Mac).</p>
    <h3 style="margin-top:18px">Opción B · Que Claude lo arme</h3>
    <div class="prompt">${esc(pr)}</div>
    <p style="margin-top:12px">${copyBtn(pr)}</p>
  </div>`;
}

function renderProject(p) {
  const nShots = (p.shots?.shots || []).filter((s) => s.file && !s.deleted).length;
  const nCats = catsOf(p).filter((c) => c.makeup).length;
  const tabs = [
    ["videos", p.source === "local" ? "Material" : "Videos del perfil", p.candidates?.items.length],
    ["refs", p.referencesDir || `${p.creator.name} References`, p.references?.videos.length],
    ["shots", "Screenshots", nShots || null],
    ["cats", "Categorías", nCats || null],
    ["structure", "Estructura", p.structure?.beats?.length || null],
    ["figma", "FigJam", null],
  ];
  const body = { videos: tabVideos, refs: tabRefs, shots: tabShots, cats: tabCats, structure: tabStructure, figma: tabFigma }[state.tab](p);
  main.dataset.format = p.format || "short";
  main.innerHTML = doctorBanner() + `
    <div class="phead">
      <div>
        <div class="label">${esc(PLATFORM[p.creator.platform] || "")} · ${esc(FORMAT[p.format || "short"])}${p.source === "local" ? "" : ` · @${esc(p.creator.handle)}`}</div>
        <h1>${esc(p.styleName)}</h1>
        <div class="links">
          ${p.source === "local" ? `<span class="chip" title="${esc(p.material?.dir || "")}">${esc(p.creator.url ? p.creator.url.split("/").pop() : "Material subido")} · ${p.material?.files.videos.length || 0} videos</span>
          ${p.hasBest ? `<a class="chip" href="${fileUrl(p.slug, "reference/best.mp4")}" target="_blank">Mejor video ↗</a>` : ""}`
          : `<a class="chip" href="${esc(p.creator.url)}" target="_blank" rel="noopener">Perfil de ${esc(p.creator.name)} ↗</a>
          <a class="chip" href="${esc(p.bestUrl)}" target="_blank" rel="noopener">Mejor video de referencia ↗</a>`}
          ${p.structure ? `<a class="chip chip-grad" href="#/scripts/new?style=${enc(p.slug)}">Crear guion con este estilo →</a>` : ""}
        </div>
      </div>
    </div>
    <div class="stepper">${GROUPS.map((g) => {
      const st = groupStatus(p, g);
      return `<div class="step s-${st}"><div class="n">${g.n}</div><div class="t">${g.t === "References" ? esc(p.referencesDir || p.creator.name + " References") : g.n === "01" && p.source === "local" ? "Material" : g.n === "02" && p.source === "local" ? "Elegir videos" : g.t}</div><span class="pill">${STATUS_TXT[st]}</span></div>`;
    }).join("")}</div>
    ${actionCards(p)}
    <div class="tabs">${tabs.map(([id, t, n]) => `<button class="tab ${state.tab === id ? "on" : ""}" data-tab="${id}">${esc(t)}${n ? `<span class="count">${n}</span>` : ""}</button>`).join("")}</div>
    <div id="tabBody">${body}</div>`;
  refreshLogs();
  bindMaterialDrop(p);
}

// upload projects: files dropped on the material card go to projects/<slug>/material/
function bindMaterialDrop(p) {
  const drop = $("#pDrop");
  if (!drop) return;
  const input = $("#pFileIn");
  const send = async (files) => {
    const list = [...files].filter((f) => /\.(mp4|mov|m4v|mkv|webm|avi|pdf|txt|md|docx?|rtf)$/i.test(f.name));
    for (let i = 0; i < list.length; i++) {
      await uploadFile(p.slug, list[i], (x) => toast(`Subiendo ${i + 1}/${list.length} · ${list[i].name} · ${Math.round(x * 100)}%`)).catch((err) => toast(err.message));
    }
    toast(`${list.length} archivos subidos.`); poll(true);
  };
  $("#pPick").onclick = (e) => { e.preventDefault(); input.click(); };
  input.onchange = () => send(input.files);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); send(e.dataTransfer.files); };
}

// fill the progress boxes and error lines from the logs (the user never sees the raw log)
function paintProg(el, pct, sub, key) {
  progSince[key] ||= el.dataset.since ? Date.parse(el.dataset.since) : Date.now();
  const bar = el.querySelector(".prog-bar");
  bar.classList.toggle("indet", pct == null);
  bar.querySelector("i").style.width = pct == null ? "" : `${Math.max(3, Math.min(100, pct)).toFixed(1)}%`;
  el.querySelector(".prog-pct").textContent = pct == null ? mmss(Date.now() - progSince[key]) : `${Math.round(pct)} %`;
  el.querySelector(".prog-sub").textContent = sub || (el.dataset.prog.endsWith(".claude") ? "Puede tardar varios minutos; te aviso cuando termine." : "Trabajando…");
}
async function refreshLogs() {
  if (state.script) {
    for (const el of document.querySelectorAll("[data-prog]")) paintProg(el, null, null, `script:${state.script.id}:${el.dataset.prog}`);
    return;
  }
  if (!state.project) return;
  const p = state.project;
  for (const el of document.querySelectorAll("[data-prog]")) {
    const name = el.dataset.prog;
    const claude = name.endsWith(".claude");
    const txt = claude ? "" : await api(`/api/projects/${enc(p.slug)}/log/${name}`).catch(() => "");
    const { pct, sub } = claude ? { pct: null, sub: null } : progressOf(p, name, txt);
    paintProg(el, pct, sub, `${p.slug}:${name}`);
  }
  for (const el of document.querySelectorAll("[data-err]")) {
    const txt = await api(`/api/projects/${enc(p.slug)}/log/${el.dataset.err}`).catch(() => "");
    el.textContent = friendlyError(txt);
  }
}

// ---------- SCRIPT CREATOR ----------
const DURATIONS = {
  short: ["15–30 s", "30–45 s", "45–60 s", "60–90 s"],
  long: ["5–8 min", "8–12 min", "12–20 min", "20+ min"],
};
const GOALS = ["Ganar seguidores", "Generar leads / ventas", "Autoridad / confianza", "Comunidad / conexión", "Lanzamiento o promo", "Educar"];
const TONES = ["Cercano", "Experto", "Provocador", "Inspirador", "Divertido", "Íntimo / vulnerable"];
const ASSETS = ["Solo a cámara", "B-roll propio", "Capturas de pantalla / apps", "Locaciones / viaje", "Producto físico", "Fotos o archivo", "Clips de otros (con permiso)"];

async function renderScriptsHome() {
  const list = await api("/api/scripts").catch(() => []);
  main.dataset.format = "short";
  main.innerHTML = `
    <div class="hero">
      <div class="label" style="color:var(--navy)">SCRIPT CREATOR</div>
      <h1>Guiones nuevos con la estructura<br>de un estilo que ya funciona.</h1>
      <p>Escoge un estilo de edición entrenado, responde unas preguntas y Claude escribe el guion siguiendo la estructura real de los videos de referencia: gancho, bloques, ritmo, texto en pantalla y CTA, con cada momento marcado según las categorías de edición del estilo.</p>
      <p style="margin-top:16px"><a class="btn btn-dark" href="#/scripts/new">+ Nuevo guion</a></p>
    </div>
    ${list.length ? `<div class="grid g-scripts">${list.map((s) => `<a class="card scard s-${s.status}" href="#/scripts/${enc(s.id)}"><div class="label">${esc(s.style)}</div><h3>${esc(s.title)}</h3><span class="pill">${STATUS_TXT[s.status]}</span></a>`).join("")}</div>` : `<div class="empty">Todavía no hay guiones.</div>`}`;
}

async function renderScriptNew() {
  const [styles, brands] = await Promise.all([api("/api/styles"), api("/api/brands")]);
  const pre = new URLSearchParams(state.route.split("?")[1] || "").get("style");
  const ready = styles.filter((s) => s.ready);
  main.dataset.format = "short";
  main.innerHTML = `
    <div class="phead"><div><div class="label">SCRIPT CREATOR</div><h1>Nuevo guion</h1>
      <p class="muted" style="margin:0">Mientras más concreto, mejor calza el guion con el estilo.</p></div></div>
    <form class="card form wide" id="scriptForm">
      <div class="formsec"><div class="label">1 · Estilo y voz</div>
        <div class="row2">
          <div class="field"><label>Estilo de edición</label>
            <select name="style" required>${styles.length ? styles.map((s) => `<option value="${esc(s.slug)}" ${s.ready ? "" : "disabled"} ${s.slug === pre || (!pre && s === ready[0]) ? "selected" : ""}>${esc(s.styleName)} · ${esc(FORMAT[s.format])}${s.ready ? "" : " (falta la estructura de guion)"}</option>`).join("") : `<option value="">No hay estilos entrenados todavía</option>`}</select>
            <div class="hint">${ready.length ? "Solo se pueden elegir los estilos que ya tienen su estructura de guion." : "Primero entrena un estilo hasta el paso “Estructura de guion”."}</div></div>
          <div class="field"><label>Marca / cuenta</label>
            <select name="brand"><option value="">Sin marca</option>${brands.map((b) => `<option value="${esc(b.slug)}">${esc(b.name)}</option>`).join("")}</select>
            <div class="hint">Claude escribe con su oferta, CTA y voz, y guarda el guion en su carpeta. ¿No está? <a href="#/brands/new">Crea la marca</a>.</div></div>
        </div>
        <div class="row2">
          <div class="field"><label>¿Quién habla en el video?</label><input name="speaker" placeholder="Olger, dueño de la marca, en primera persona"></div>
          <div class="field"><label>Idioma</label><select name="language"><option value="es">Español</option><option value="en">English</option></select></div>
        </div>
      </div>
      <div class="formsec"><div class="label">2 · El video</div>
        <div class="field"><label>¿De qué quieres que sea el video?</label><input name="topic" required placeholder="Por qué tu suscripción de $3 no es lo que te hace pobre"></div>
        <div class="field"><label>¿De qué trata? La idea central</label><textarea name="about" rows="4" required placeholder="El argumento, la historia o la enseñanza principal. ¿Qué tiene que pensar o sentir la persona al terminar?"></textarea></div>
        <div class="field"><label>Puntos clave, datos, ejemplos o historias que tienen que ir</label><textarea name="keyPoints" rows="4" placeholder="Un dato concreto, una anécdota personal, 3 pasos, un caso de cliente…"></textarea></div>
        <div class="field"><label>Fuente o inspiración <span class="muted">(opcional)</span></label><input name="source" placeholder="Link de un video, un libro, un autor (ej. Ramit Sethi)…"></div>
      </div>
      <div class="formsec"><div class="label">3 · Para quién y para qué</div>
        <div class="row2">
          <div class="field"><label>Audiencia</label><input name="audience" placeholder="Emprendedores de 25–40 en Costa Rica que recién empiezan"></div>
          <div class="field"><label>Objetivo del video</label><select name="goal">${GOALS.map((g) => `<option>${g}</option>`).join("")}</select></div>
        </div>
        <div class="field"><label>Tono</label><div class="chips">${TONES.map((t) => `<label class="chipbox"><input type="checkbox" name="tone" value="${t}"><span>${t}</span></label>`).join("")}</div></div>
      </div>
      <div class="formsec"><div class="label">4 · Formato</div>
        <div class="row2">
          <div class="field"><label>Duración</label><select name="duration" id="durSel"></select>
            <div class="hint">El estilo elegido define si es vertical o largo.</div></div>
          <div class="field"><label>Cuántas versiones del guion</label><select name="variants"><option value="1">1</option><option value="2" selected>2 (ángulos distintos)</option><option value="3">3</option></select></div>
        </div>
        <div class="field long-only"><label>Escenas, lugares o momentos que vas a grabar</label><textarea name="scenes" rows="3" placeholder="Mañana en casa, café en el centro, viaje a la playa, cierre de noche…"></textarea></div>
        <div class="field"><label>Material que tienes para grabar</label><div class="chips">${ASSETS.map((a) => `<label class="chipbox"><input type="checkbox" name="assets" value="${a}"><span>${a}</span></label>`).join("")}</div>
          <div class="hint">Así el guion pide solo recursos que puedes conseguir (por ejemplo, capturas de apps si el estilo usa UI como b-roll).</div></div>
      </div>
      <div class="formsec"><div class="label">5 · Cierre</div>
        <div class="row2">
          <div class="field"><label>Llamado a la acción</label><select name="ctaType"><option>Comentar una palabra</option><option>Seguir la cuenta</option><option>Link en bio</option><option>Escribir por DM / WhatsApp</option><option>Suscribirse</option><option>Ver otro video</option><option>Sin CTA</option></select></div>
          <div class="field"><label>Palabra clave u oferta del CTA <span class="muted">(opcional)</span></label><input name="ctaDetail" placeholder="Comenta GUIA y te la mando"></div>
        </div>
        <div class="field"><label>Qué evitar <span class="muted">(opcional)</span></label><input name="avoid" placeholder="No prometer resultados, no mencionar precios, sin groserías…"></div>
      </div>
      <div style="display:flex;gap:12px;align-items:center"><button class="btn btn-grad" type="submit" ${ready.length ? "" : "disabled"}>Crear guion</button><span class="err" id="formErr"></span></div>
    </form>`;
  const form = $("#scriptForm");
  const syncFormat = () => {
    const f = styles.find((s) => s.slug === form.elements.style.value)?.format || "short";
    $("#durSel").innerHTML = DURATIONS[f].map((d, i) => `<option ${i === 1 ? "selected" : ""}>${d}</option>`).join("");
    form.querySelectorAll(".long-only").forEach((el) => (el.style.display = f === "long" ? "" : "none"));
  };
  form.elements.style.addEventListener("change", syncFormat);
  syncFormat();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd);
    data.tone = fd.getAll("tone");
    data.assets = fd.getAll("assets");
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const { id } = await post("/api/scripts", data);
      location.hash = `#/scripts/${enc(id)}`;
    } catch (err) { $("#formErr").textContent = err.message; btn.disabled = false; }
  };
}

function variantView(sc, v, vi) {
  const chosen = v.chosenHook ?? 0;
  return `<div class="card variant">
    <div class="vhead"><div><div class="label">Versión ${vi + 1}${v.angle ? ` · ${esc(v.angle)}` : ""}</div><h2>${esc(v.name || sc.script.title)}</h2></div>
      <div class="kpis small">
        ${v.estSeconds ? `<div class="kpi"><b>${fmtT(v.estSeconds)}</b><span>estimado</span></div>` : ""}
        ${v.wordCount ? `<div class="kpi"><b>${v.wordCount}</b><span>palabras</span></div>` : ""}
        ${v.beats ? `<div class="kpi"><b>${v.beats.length}</b><span>bloques</span></div>` : ""}
      </div></div>
    ${v.hooks?.length ? `<div class="label" style="margin-top:6px">Ganchos · elige uno</div>
      <div class="hooks">${v.hooks.map((h, hi) => `<button class="hook ${hi === chosen ? "on" : ""}" data-hook="${hi}" data-variant="${vi}">
        <span class="htype">${esc(h.type || `Gancho ${hi + 1}`)}</span><span class="htext">${esc(h.text)}</span>${h.onScreen ? `<span class="hos">En pantalla: ${esc(h.onScreen)}</span>` : ""}</button>`).join("")}</div>` : ""}
    <div class="label" style="margin-top:18px">Guion</div>
    <div class="beats">${(v.beats || []).map((b) => `<div class="brow">
      <div class="bt"><b>${esc(b.part || "")}</b><span>${b.start != null ? fmtT(b.start) : ""}${b.end != null ? "–" + fmtT(b.end) : ""}</span></div>
      <div class="bv">${md(b.voice || "")}</div>
      <div class="bo">${b.onScreen ? `<div><span class="q">Texto en pantalla</span>${md(b.onScreen)}</div>` : ""}
        ${b.visual ? `<div><span class="q">Edición${b.category ? ` · ${esc(b.category)}` : ""}</span>${md(b.visual)}</div>` : ""}
        ${b.broll ? `<div><span class="q">Grabar</span>${md(b.broll)}</div>` : ""}</div>
    </div>`).join("")}</div>
    ${v.cta ? `<div class="ctabox"><span class="q">CTA</span> ${md(v.cta.voice || v.cta)}${v.cta.onScreen ? ` · <em>${esc(v.cta.onScreen)}</em>` : ""}</div>` : ""}
    ${v.shootList?.length ? `<details style="margin-top:14px"><summary class="label" style="cursor:pointer">Lista de tomas</summary><ul class="rules">${v.shootList.map((x) => `<li>${md(x)}</li>`).join("")}</ul></details>` : ""}
    ${v.caption ? `<details style="margin-top:10px"><summary class="label" style="cursor:pointer">Copy para el post</summary><p>${md(v.caption)}</p></details>` : ""}
  </div>`;
}

function renderScript(sc) {
  const r = sc.request;
  main.dataset.format = "short";
  const head = `<div class="phead"><div>
      <div class="label">SCRIPT CREATOR · ${esc(r.styleName)} · ${esc(FORMAT[r.format] || "")} · ${esc(r.duration || "")}</div>
      <h1>${esc(sc.script?.title || r.topic)}</h1>
      <div class="links"><a class="chip" href="${String(r.style).startsWith("skill:") ? "#/library" : `#/p/${enc(r.style)}`}">Estilo ${esc(r.styleName)} →</a>${r.brand ? `<span class="chip">Marca: ${esc(r.brand)}</span>` : ""}</div>
    </div></div>`;
  const auto = state.auto?.running?.key === `script:${sc.id}` ? state.auto.running : null;
  const autoOn = Boolean(state.auto?.enabled && state.auto?.claude);
  const wait = sc.status === "waiting_ai" && auto ? `<div class="card action"><div>
      <div class="label">Claude trabajando · ${sc.revision ? "Revisar guion" : "Escribir guion"}</div>
      <h2>${sc.revision ? "Aplicando tus cambios" : "Escribiendo el guion"}</h2>
      ${progBox(sc.revision ? "revision.claude" : "script.claude", PROC[sc.revision ? "revision.claude" : "script.claude"], auto.startedAt)}
      ${sc.revision ? `<p class="muted" style="margin:8px 0 0">Cambios pedidos: “${esc(sc.revision.notes)}”</p>` : ""}</div><div></div></div>`
    : sc.status === "waiting_ai" && autoOn && !sc.autoFailed ? `<div class="card action"><div>
      <div class="label">Claude automático · ${sc.revision ? "Revisar guion" : "Escribir guion"}</div>
      <h2>${sc.revision ? "Aplicando tus cambios" : "Escribiendo el guion"}</h2>
      <p class="muted" style="margin:6px 0 0">${state.auto?.running ? `Claude automático está terminando otro paso (${esc(state.auto.running.label)}); este sigue después, solo.` : "Claude automático lo empieza en unos segundos. No tienes que pegar nada."}</p>
      ${sc.revision ? `<p class="muted" style="margin:6px 0 0">Cambios pedidos: “${esc(sc.revision.notes)}”</p>` : ""}</div><div></div></div>`
    : sc.status === "waiting_ai" ? `<div class="card action ai"><div>
      <div class="label" style="color:#8A5A0E">Turno de Claude · ${sc.revision ? "Revisar guion" : "Escribir guion"}</div>
      <h2>${sc.revision ? "Aplicando tus cambios" : "Escribiendo el guion"}</h2>
      ${sc.revision ? `<p class="muted" style="margin:6px 0 0">Cambios pedidos: “${esc(sc.revision.notes)}”</p>` : ""}
      ${sc.autoFailed ? `<p class="errmsg">Claude automático no terminó este guion. Reintenta o pega el prompt en Claude Code.</p>`
        : `<p class="muted" style="margin:6px 0 0">${state.auto?.claude ? "Enciende “Claude automático” en la barra lateral para que lo haga solo, o pega esto en Claude Code:" : "Pega esto en Claude Code (o instala el CLI de Claude para que la app lo haga sola):"}</p>`}
      <div class="prompt">${esc(sc.prompt)}</div></div><div class="btnrow">${sc.autoFailed && autoOn ? `<button class="btn btn-sm" id="scriptRetry">Reintentar con Claude</button>` : ""}${copyBtn(sc.prompt, "Copiar", "btn btn-dark btn-sm")}</div></div>` : "";
  const brief = `<details class="card" style="margin-bottom:18px"><summary class="label" style="cursor:pointer">Tus respuestas</summary>
    <dl class="brief">${[["De qué es", r.topic], ["De qué trata", r.about], ["Puntos clave", r.keyPoints], ["Audiencia", r.audience], ["Objetivo", r.goal], ["Tono", (r.tone || []).join(", ")], ["Duración", r.duration], ["Versiones", r.variants], ["Material", (r.assets || []).join(", ")], ["Escenas", r.scenes], ["CTA", [r.ctaType, r.ctaDetail].filter(Boolean).join(" · ")], ["Evitar", r.avoid], ["Fuente", r.source], ["Quién habla", r.speaker]].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${md(v)}</dd>`).join("")}</dl></details>`;
  const s = sc.script;
  const body = s ? `
    ${s.whyItFits ? `<div class="card" style="margin-bottom:18px"><div class="label">Por qué calza con ${esc(r.styleName)}</div><p style="margin:8px 0 0">${md(s.whyItFits)}</p></div>` : ""}
    ${(s.variants || []).map((v, i) => variantView(sc, v, i)).join("")}
    <div class="card" style="margin-top:18px">
      <div class="label">Pedir cambios</div>
      <textarea id="reviseNotes" rows="3" placeholder="Hazlo más corto, cambia el ejemplo por uno de clientes, el gancho más provocador…"></textarea>
      <div class="btnrow" style="margin-top:10px"><button class="btn btn-dark btn-sm" id="reviseBtn">Pedir cambios a Claude</button>
        <a class="btn btn-sm" href="/s/${enc(sc.id)}/script.md" target="_blank">Abrir .md</a>
        <button class="btn btn-sm" id="copyScript">Copiar guion</button></div>
    </div>` : "";
  main.innerHTML = head + wait + brief + body;
  refreshLogs();
  const rb = $("#reviseBtn");
  if (rb) rb.onclick = async () => {
    try { await post(`/api/scripts/${enc(sc.id)}/revise`, { notes: $("#reviseNotes").value }); toast(state.auto?.enabled && state.auto?.claude ? "Listo. Claude automático aplica los cambios." : "Listo. Pega el prompt en Claude Code."); poll(true); }
    catch (e) { toast(e.message); }
  };
  const sr = $("#scriptRetry");
  if (sr) sr.onclick = async () => {
    try { await post(`/api/scripts/${enc(sc.id)}/auto-retry`); toast("Claude lo vuelve a intentar en unos segundos."); poll(true); }
    catch (e) { toast(e.message); }
  };
  const cs = $("#copyScript");
  if (cs) cs.onclick = async () => {
    const txt = await fetch(`/s/${enc(sc.id)}/script.md`).then((r) => r.text());
    await navigator.clipboard.writeText(txt).catch(() => {});
    toast("Guion copiado.");
  };
}

// ---------- events ----------
document.addEventListener("click", async (e) => {
  if (e.target.closest("select")) return;
  const t = e.target.closest("[data-tab],[data-copy],[data-run],[data-del],[data-pick],[data-sel-confirm],[data-sel-reset],[data-hook],[data-zoom],[data-doctor],[data-paste-links],[data-auto-retry],[data-mat-done],[data-mat-rm]");
  if (!t) return;
  const slug = state.project?.slug;
  try {
    if ("matDone" in t.dataset) {
      t.disabled = true;
      await post(`/api/projects/${enc(slug)}/material-done`);
      toast("Leyendo el material…"); poll(true);
    } else if (t.dataset.matRm) {
      state.project = await post(`/api/projects/${enc(slug)}/material-remove`, { name: t.dataset.matRm });
      state.sig = ""; renderProject(state.project);
    } else if (t.dataset.autoRetry) {
      await post(`/api/projects/${enc(slug)}/auto-retry/${t.dataset.autoRetry}`);
      toast("Claude lo vuelve a intentar en unos segundos."); poll(true);
    } else if ("doctor" in t.dataset) {
      state.doctor = await api("/api/doctor?refresh=1");
      toast(state.doctor.ok ? "Todo instalado." : "Todavía falta algo.");
      state.sig = ""; route();
    } else if ("pasteLinks" in t.dataset) {
      const urls = $("#pasteLinks").value.split(/\s+/).filter((u) => /^https?:\/\//.test(u));
      const r = await post(`/api/projects/${enc(slug)}/candidates`, { urls });
      toast(`${r.count} videos agregados. Bajando previews…`); poll(true);
    } else if (t.dataset.tab) { state.tab = t.dataset.tab; renderProject(state.project); }
    else if (t.dataset.copy) { await navigator.clipboard.writeText(t.dataset.copy).catch(() => {}); toast("Copiado. Pégalo en Claude Code."); }
    else if (t.dataset.run) { await post(`/api/projects/${enc(slug)}/run/${t.dataset.run}`); toast("Corriendo…"); poll(true); }
    else if (t.dataset.del) {
      state.project = await post(`/api/projects/${enc(slug)}/shots`, { file: t.dataset.del, delete: true });
      state.sig = ""; renderProject(state.project);
    } else if (t.dataset.pick) {
      const id = t.dataset.pick;
      state.selDraft.has(id) ? state.selDraft.delete(id) : state.selDraft.add(id);
      renderProject(state.project);
    } else if ("selReset" in t.dataset) { state.selDraft = null; renderProject(state.project); }
    else if ("selConfirm" in t.dataset) {
      const order = state.project.candidates.items.map((x) => x.id);
      const claude = (state.project.selection?.selected || []).map((s) => s.id);
      // Claude's ranking first, then the ones added by hand in profile order
      const ids = [...claude.filter((id) => state.selDraft.has(id)), ...order.filter((id) => state.selDraft.has(id) && !claude.includes(id))];
      await post(`/api/projects/${enc(slug)}/selection`, { ids, confirm: true });
      state.selDraft = null; toast("Selección confirmada. Descargando…"); poll(true);
    } else if (t.dataset.hook) {
      state.script = await post(`/api/scripts/${enc(state.script.id)}/choose`, { variant: Number(t.dataset.variant), hook: Number(t.dataset.hook) });
      state.sig = JSON.stringify(state.script);
      renderScript(state.script);
    } else if (t.dataset.zoom) {
      if (e.target.closest(".shot-tools")) return;
      const lb = $("#lightbox");
      lb.innerHTML = `<img src="${esc(t.dataset.zoom)}" alt=""><div class="cap">${esc(t.dataset.cap || "")}</div>`;
      lb.hidden = false;
    }
  } catch (err) { toast(err.message); }
});
document.addEventListener("change", async (e) => {
  if ("autoToggle" in e.target.dataset) {
    state.auto = await post("/api/auto", { enabled: e.target.checked });
    $("#autoBox").innerHTML = autoBox();
    toast(state.auto.enabled ? "Claude automático encendido." : "Claude automático apagado.");
    state.sig = ""; poll(true);
    return;
  }
  if (e.target.id === "onlySel") { state.onlySel = e.target.checked; renderProject(state.project); }
  if (e.target.dataset.move && e.target.value) {
    let body = { file: e.target.dataset.move, category: e.target.value };
    if (e.target.value === "__new") {
      const name = prompt("Nombre de la categoría nueva");
      if (!name) return renderProject(state.project);
      body = { file: e.target.dataset.move, newCategory: name };
    }
    state.project = await post(`/api/projects/${enc(state.project.slug)}/shots`, body).catch((err) => (toast(err.message), state.project));
    state.sig = ""; renderProject(state.project);
  }
});
$("#lightbox").onclick = () => ($("#lightbox").hidden = true);

// ---------- routing + polling ----------
async function poll(force = false) {
  renderSidebar();
  const r = state.route;
  try {
    if (r.startsWith("#/p/")) {
      const p = await api(`/api/projects/${enc(decodeURIComponent(r.slice(4)))}`);
      const sig = JSON.stringify(p);
      state.project = p;
      // keep the user's in-progress selection review and open dropdowns intact
      const busy = document.activeElement?.tagName === "SELECT" || (document.activeElement?.id === "pasteLinks" && document.activeElement.value);
      if ((force || sig !== state.sig) && !busy) { state.sig = sig; renderProject(p); } else refreshLogs();
    } else if (r.startsWith("#/scripts/") && !r.startsWith("#/scripts/new")) {
      // refresh the Claude automático state too: the card turns into a progress bar when its job starts
      const [sc, auto] = await Promise.all([api(`/api/scripts/${enc(decodeURIComponent(r.slice(10)))}`), api("/api/auto").catch(() => state.auto)]);
      state.auto = auto;
      // the running Claude job is part of the signature: the card turns into a progress bar when it starts
      const sig = JSON.stringify(sc) + (state.auto?.running?.key || "");
      state.script = sc;
      const typing = document.activeElement?.id === "reviseNotes" && document.activeElement.value;
      if ((force || sig !== state.sig) && !typing) { state.sig = sig; renderScript(sc); } else refreshLogs();
    }
  } catch (err) { main.innerHTML = `<div class="empty">${esc(err.message)}</div>`; }
}
function route() {
  state.route = location.hash || "#/";
  state.sig = ""; state.project = null; state.script = null; state.selDraft = null;
  const r = state.route;
  if (typeof Editor !== "undefined" && Editor.owns(r)) return Editor.route(r);
  if (typeof Brands !== "undefined" && Brands.owns(r)) return Brands.route(r);
  if (r.startsWith("#/p/")) { state.tab = "videos"; poll(true); }
  else if (r === "#/scripts") { renderScriptsHome(); renderSidebar(); }
  else if (r.startsWith("#/scripts/new")) { renderScriptNew(); renderSidebar(); }
  else if (r.startsWith("#/scripts/")) poll(true);
  else { renderNew(); renderSidebar(); }
}
window.addEventListener("hashchange", route);
setInterval(() => {
  const r = state.route;
  if (typeof Editor !== "undefined" && Editor.owns(r)) return Editor.poll();
  if (typeof Brands !== "undefined" && Brands.owns(r)) return; // a form: don't redraw under the user
  if (r.startsWith("#/p/") || (r.startsWith("#/scripts/") && !r.startsWith("#/scripts/new"))) poll();
  else renderSidebar();
}, 2500);
Promise.all([loadMe(), api("/api/doctor").then((d) => (state.doctor = d)).catch(() => null)]).then(() => {
  if (state.me?.enabled && !state.me.user) location.href = "/login.html";
  else { if (!location.hash) location.hash = "#/editor"; route(); }
});
