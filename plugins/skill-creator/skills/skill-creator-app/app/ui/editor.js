// SKILL CREATOR · EDITOR (raw footage -> scene plan -> edit -> export) + skills library.
// Uses the helpers defined in app.js ($, api, post, esc, md, toast, copyBtn, fmtT, enc, state, autoBox).
const Editor = (() => {
  const E = { refSel: {}, edit: null, sig: "", tab: null, files: [], library: null, brands: null, draft: null, fbItems: [], transcript: null };
  const GROUPS = [
    { n: "01", t: "Brutos", steps: ["upload"] },
    { n: "02", t: "Preparar", steps: ["prepare", "audioprep", "enhance", "audiomix", "transcribe", "cut"] },
    { n: "03", t: "Scene plan", steps: ["plan"] },
    { n: "04", t: "Construir", steps: ["build"] },
    { n: "05", t: "Vista previa", steps: ["preview", "review"] },
    { n: "06", t: "Exportar", steps: ["export"] },
  ];
  const HELP = {
    prepare: "Convirtiendo los brutos a H.264 a 30 fps para editarlos.",
    audioprep: "Sacando el audio de la voz para mejorarlo en Adobe Podcast.",
    audiomix: "Poniendo el audio mejorado en el video (el original queda guardado como .orig).",
    transcribe: "Transcribiendo con whisper palabra por palabra (los tiempos de cada palabra guían las animaciones).",
    cut: "Cortando los silencios según el estilo elegido.",
    plan: "Claude lee la skill del estilo y la transcripción y arma el scene plan: qué se ve en cada frase, qué animación, qué toma y qué referencia.",
    build: "Claude construye la edición en Remotion siguiendo el plan aprobado.",
    revise: "Claude aplica tus notas a la edición.",
    preview: "Renderizando una vista previa a media resolución.",
    export: "Renderizando el video final en calidad completa.",
  };
  const DECISIONS = [["build", "Construir"], ["simplify", "Simplificar"], ["skip", "Saltar"]];
  const FMT = { vertical: "Vertical 9:16", horizontal: "Horizontal 16:9" };
  const INPUT = { camera: "Video a cámara", voice: "Voz en off (audio)" };
  const efile = (rel) => `/e/${enc(E.edit.id)}/${String(rel).split("/").map(enc).join("/")}`;
  const pubFile = (rel) => "/pub/" + String(rel).replace(/^public\//, "").split("/").map(enc).join("/");
  const fmtSize = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + " GB" : Math.round(b / 1e6) + " MB";
  const BRAND_ROLE = { primary: "principal", secondary: "secundario", light: "fondo claro", dark: "fondo oscuro", text: "texto" };
  const owns = (r) => r.startsWith("#/editor") || r.startsWith("#/library");
  const st = (id) => E.edit?.steps.find((s) => s.id === id);

  // ---------- sidebar ----------
  async function sidebar() {
    const r = state.route;
    const nav = r.startsWith("#/library") ? "library" : "editor";
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === nav));
    if (nav === "library") {
      $("#sideList").innerHTML = `<a class="btn btn-grad new-btn" href="#/new">+ Entrenar skill nueva</a>
        <div class="proj-sub" style="padding:0 6px">Las skills que entrenas en “Skills de edición” aparecen aquí cuando terminan.</div>`;
      return;
    }
    const list = await api("/api/edits").catch(() => []);
    const id = r.startsWith("#/editor/") ? decodeURIComponent(r.slice(9)) : null;
    $("#sideList").innerHTML = `<a class="btn btn-grad new-btn" href="#/editor">+ Nueva edición</a>
      <div class="label side-label">Ediciones</div>
      <nav class="projects">${list.length ? list.map((e) => `
        <a class="proj ${e.id === id ? "active" : ""}" href="#/editor/${enc(e.id)}">
          <button class="proj-del" type="button" title="Eliminar edición" aria-label="Eliminar ${esc(e.title)}" data-e-delete="${esc(e.id)}" data-title="${esc(e.title)}">×</button>
          <div class="proj-name">${esc(e.title)}</div>
          <div class="proj-sub">${esc(e.styleName)}${e.brand ? " · " + esc(e.brand) : ""} · ${e.current ? esc(STATUS_TXT[e.current.status] + ": " + e.current.label) : "Exportado"}</div>
          <div class="bar"><i style="width:${Math.round(e.progress * 100)}%"></i></div>
        </a>`).join("") : `<div class="proj-sub" style="padding:0 6px">Todavía no hay ediciones.</div>`}</nav>`;
    $("#sideList").querySelectorAll("[data-e-delete]").forEach((b) => b.onclick = async (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      const eid = b.dataset.eDelete;
      if (!window.confirm(`¿Eliminar la edición "${b.dataset.title}"?\n\nSu carpeta, su código y sus archivos de trabajo van a la Papelera. Los videos exportados en EXPORTS se quedan.`)) return;
      try {
        await post(`/api/edits/${enc(eid)}/delete`);
        toast("Edición enviada a la Papelera.");
        if (eid === id) { E.edit = null; E.sig = ""; location.hash = "#/editor"; }
        sidebar();
      } catch (ex) { toast(ex.message); }
    });
  }

  // ---------- new edit ----------
  async function renderNew() {
    E.library = await api("/api/library").catch(() => []);
    E.brands = await api("/api/brands").catch(() => []);
    E.files = [];
    const pre = new URLSearchParams(state.route.split("?")[1] || "").get("style");
    main.dataset.format = "short";
    main.innerHTML = `
      <div class="hero">
        <div class="label" style="color:var(--navy)">EDITOR</div>
        <h1>Del bruto a la edición,<br>siempre con el mismo proceso.</h1>
        <p>Sube los brutos y elige el tipo de edición. La app los prepara, los transcribe y corta los silencios sola; Claude arma el scene plan para que decidas animaciones y tomas, construye la edición, y tú la revisas y la exportas a EXPORTS.</p>
      </div>
      <form class="card form" id="editForm">
        <div class="field"><label>Título del video</label>
          <input name="title" placeholder="La natación es mi terapia" required>
          <div class="hint">Es el nombre de la edición y, al final, del archivo en EXPORTS.</div></div>
        <div class="field"><label>Tipo de edición</label>
          <div class="stylegrid">${E.library.map((s, i) => `
            <label class="stylecard"><input type="radio" name="style" value="${esc(s.slug)}" ${(pre ? pre === s.slug : i === 0) ? "checked" : ""}>
              <span><b>${esc(s.name)}</b><em>${esc(FMT[s.format])} · ${esc(INPUT[s.input])}</em><small>${esc(s.pitch)}</small></span></label>`).join("")}
          </div></div>
        <div class="row2">
          <div class="field"><label>Marca</label>
            <select name="brand" id="brandSel"><option value="">Sin marca</option>${E.brands.map((b) => `<option value="${esc(b.slug)}">${esc(b.name)}</option>`).join("")}</select>
            <div class="hint">¿No está? <a href="#/brands/new">Crea la marca</a> con sus colores y logo.</div></div>
          <div class="field"><label>Idioma del video</label>
            <select name="language"><option value="es">Español</option><option value="en">Inglés</option><option value="auto">Detectar</option></select></div>
        </div>
        <div class="field" id="colorsBox" hidden><label>Colores</label>
          <div class="seg">
            <label><input type="radio" name="colors" value="brand" checked><span><b>Los de la marca</b><em id="brandSw" class="swatches"></em></span></label>
            <label><input type="radio" name="colors" value="style"><span><b>Los del estilo</b>Se usa la paleta original del tipo de edición</span></label>
          </div>
          <div class="hint" id="colorsHint"></div></div>
        <div class="field"><label>Notas para Claude <span class="muted">(opcional)</span></label>
          <textarea name="notes" rows="3" placeholder="Qué quieres resaltar, el CTA, assets que tienes (fotos, capturas), palabras mal dichas…"></textarea></div>
        <div class="field"><label>¿Mejorar audio?</label>
          <div class="seg">
            <label><input type="radio" name="enhanceAudio" value="no" checked><span><b>No</b>Se usa el audio tal como viene</span></label>
            <label><input type="radio" name="enhanceAudio" value="yes"><span><b>Sí, con Adobe Podcast</b>Quita fondo y viento, voz natural (Speech 10–20 %)</span></label>
          </div></div>
        <div class="field"><label>¿Colorizar el video? <span class="muted">CINEMATIC COLOR</span></label>
          <div class="seg" id="colorSeg">
            <label><input type="radio" name="color" value="no" checked><span><b>No</b>Se deja el color como viene</span></label>
            <label><input type="radio" name="color" value="yes"><span><b>Sí, CINEMATIC COLOR</b>Look de película para Log (Apple Log, S-Log3…) o Rec709</span></label>
          </div></div>
        <div class="field" id="colorBox" hidden>
          <div class="grid3">
            <div><label>Cámara</label><select name="colorCam">
              <option value="auto">Detectar sola</option><option value="applelog">Apple Log (iPhone)</option><option value="slog3">Sony S-Log3</option>
              <option value="dlog">DJI D-Log</option><option value="vlog">Panasonic V-Log</option><option value="clog3">Canon C-Log3</option><option value="clog2">Canon C-Log2</option>
              <option value="flog2">Fujifilm F-Log2</option><option value="flog">Fujifilm F-Log</option><option value="logc3">Arri LogC3</option>
              <option value="bmdfilm5">Blackmagic Film Gen5</option><option value="rec709">No es Log (Rec709)</option></select></div>
            <div><label>Película</label><select name="colorStock">
              <option value="auto">Según la luz</option><option value="250D">Kodak 250D · día</option><option value="500T">Kodak 500T · noche</option><option value="160T">Fuji Eterna 160T · suave</option></select></div>
            <div><label>Grano</label><select name="colorGrain"><option value="35mm">35mm · fino</option><option value="16mm">16mm · marcado</option><option value="none">Sin grano</option></select></div>
          </div>
          <div class="hint">Exposición y balance se ajustan solos por clip. El color se aplica al preparar los brutos.</div></div>
        <div class="field"><label>¿El video ya está cortado?</label>
          <div class="seg" id="cutSeg">
            <label><input type="radio" name="alreadyCut" value="no" checked><span><b>No, es el bruto</b>El editor lo corta: silencios, y si hay guion, las tomas repetidas</span></label>
            <label><input type="radio" name="alreadyCut" value="yes"><span><b>Sí, ya está cortado</b>No se corta nada: ni silencios ni frases</span></label>
          </div></div>
        <div class="field" id="scriptBox"><label>Guion <span class="muted">(opcional)</span></label>
          <select id="scriptPick"><option value="">Pegar el guion a mano…</option></select>
          <textarea name="script" rows="6" placeholder="Pega aquí el guion que se grabó. El editor deja solo las frases del guion (la última toma buena de cada una) en ese orden y quita lo que sobra: tomas repetidas, errores, comentarios entre tomas."></textarea>
          <div class="hint">Sin guion, solo se cortan los silencios según el estilo.</div></div>
        <div class="field"><label>Brutos</label>
          <div class="drop" id="drop"><input type="file" id="fileIn" multiple accept="video/*,audio/*" hidden>
            <b>Arrastra aquí los videos (o el audio de la voz)</b><span>o <a href="#" id="pickFiles">elígelos en la Mac</a> · mp4, mov, wav, mp3…</span></div>
          <div id="fileList" class="filelist"></div>
          <div class="hint">¿Archivos muy pesados en el disco DEKA? Pega su ruta y se copian sin pasar por el navegador:</div>
          <input name="paths" placeholder="/Users/tú/Videos/bruto.mov (una o varias, separadas por coma)"></div>
        <div style="display:flex;gap:12px;align-items:center">
          <button class="btn btn-grad" type="submit">Empezar edición</button><span class="err" id="formErr"></span></div>
      </form>`;
    const drop = $("#drop"), input = $("#fileIn");
    const add = (files) => { E.files.push(...[...files].filter((f) => /^(video|audio)\//.test(f.type) || /\.(mov|mp4|m4v|mts|mxf|wav|mp3|m4a|aiff?)$/i.test(f.name))); listFiles(); };
    $("#pickFiles").onclick = (e) => { e.preventDefault(); input.click(); };
    input.onchange = () => add(input.files);
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); };
    drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); add(e.dataTransfer.files); };
    $("#editForm").onsubmit = submitNew;
    const syncBrand = () => {
      const b = E.brands.find((x) => x.slug === $("#brandSel").value);
      $("#colorsBox").hidden = !b;
      if (!b) return;
      const pal = b.palette || {};
      $("#brandSw").innerHTML = Object.entries(pal).map(([k, v]) => `<span class="sw"><i style="background:${esc(v)}"></i>${esc(BRAND_ROLE[k] || k)}</span>`).join("");
      $("#colorsHint").innerHTML = Object.keys(pal).length
        ? "Claude cambia la paleta del estilo por la de la marca y mantiene la estructura, tipografía y movimiento."
        : `Esta marca todavía no tiene paleta en la app: <a href="#/brands/${enc(b.slug)}">ponle sus colores</a>. Si no, Claude usa lo que haya en su brand.json.`;
    };
    $("#brandSel").onchange = syncBrand;
    const syncCut = () => { $("#scriptBox").hidden = $("#cutSeg input:checked").value === "yes"; };
    $("#cutSeg").onchange = syncCut;
    $("#colorSeg").onchange = () => { $("#colorBox").hidden = $("#colorSeg input:checked").value !== "yes"; };
    api("/api/scripts").then((list) => {
      $("#scriptPick").innerHTML += list.filter((x) => x.status === "done").map((x) => `<option value="${esc(x.id)}">SCRIPT CREATOR: ${esc(x.title)}</option>`).join("");
    }).catch(() => {});
    $("#scriptPick").onchange = async (ev) => {
      if (!ev.target.value) return;
      const sc = await api(`/api/scripts/${enc(ev.target.value)}`);
      const v = sc.script?.variants?.[sc.script.chosenVariant || 0];
      if (!v) return;
      const hook = v.hooks?.[v.chosenHook || 0]?.text;
      const lines = [hook, ...(v.beats || []).map((b) => b.voice), v.cta?.voice].filter(Boolean);
      // the hook usually replaces the first beat's opening line
      $("#editForm").script.value = lines.join("\n");
      $("#editForm").dataset.scriptFrom = ev.target.value;
    };
  }
  // last export choice (resolution / codec), kept in this browser
  function exportPref(k, val) {
    let p = {}; try { p = JSON.parse(localStorage.getItem("exportPrefs") || "{}"); } catch {}
    return p[k] === val ? "selected" : "";
  }
  function listFiles(progress = {}) {
    $("#fileList").innerHTML = E.files.map((f, i) => `<div class="filerow"><span>${esc(f.name)}</span><span class="muted">${fmtSize(f.size)}</span>
      ${progress[i] != null ? `<div class="bar"><i style="width:${Math.round(progress[i] * 100)}%"></i></div>` : `<button type="button" class="btn btn-sm btn-ghost" data-e-unfile="${i}">Quitar</button>`}</div>`).join("");
  }
  function upload(id, file, onProgress) {
    return new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open("PUT", `/api/edits/${enc(id)}/upload?name=${enc(file.name)}`);
      x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      x.onload = () => (x.status < 300 ? resolve() : reject(new Error(JSON.parse(x.responseText || "{}").error || "falló la subida")));
      x.onerror = () => reject(new Error("falló la subida"));
      x.send(file);
    });
  }
  async function submitNew(e) {
    e.preventDefault();
    const form = e.target, btn = form.querySelector("button[type=submit]"), err = $("#formErr");
    const data = Object.fromEntries(new FormData(form));
    const paths = String(data.paths || "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!E.files.length && !paths.length) { err.textContent = "Agrega al menos un bruto."; return; }
    btn.disabled = true; err.textContent = "";
    try {
      if (form.dataset.scriptFrom) data.scriptFrom = form.dataset.scriptFrom;
      const { id } = await post("/api/edits", data);
      const prog = {};
      for (let i = 0; i < E.files.length; i++) {
        prog[i] = 0; listFiles(prog);
        await upload(id, E.files[i], (p) => { prog[i] = p; listFiles(prog); });
        prog[i] = 1; listFiles(prog);
      }
      for (const p of paths) { err.textContent = `Copiando ${p.split("/").pop()}…`; await post(`/api/edits/${enc(id)}/import-path`, { path: p }); }
      await post(`/api/edits/${enc(id)}/start`);
      location.hash = `#/editor/${enc(id)}`;
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  }

  // ---------- edit view ----------
  function groupStatus(g) {
    const s = g.steps.map((id) => st(id).status);
    if (s.includes("error")) return "error";
    if (s.every((x) => x === "done")) return "done";
    if (s.includes("waiting_user")) return "waiting_user";
    if (s.includes("waiting_ai")) return "waiting_ai";
    if (s.includes("running") || s.includes("ready")) return "running";
    return "blocked";
  }
  // what the user sees while something runs: the process name and a progress bar, never the raw log
  const PROC = {
    prepare: "Preparando los brutos", audioprep: "Sacando el audio de la voz", audiomix: "Poniendo la voz mejorada en el video",
    transcribe: "Transcribiendo la voz", cut: "Cortando el video", preview: "Renderizando la vista previa", export: "Exportando el video final",
    "plan.claude": "Claude está armando el scene plan", "build.claude": "Claude está construyendo la edición",
    "issue.claude": "Claude está revisando el problema", "refs.claude": "Claude está buscando referencias",
  };
  const progBox = (name, title) => `<div class="prog" data-eprog="${esc(name)}"><div class="prog-head"><b>${esc(title || PROC[name] || "Trabajando")}</b><span class="prog-pct"></span></div><div class="prog-bar"><i></i></div><div class="prog-sub muted">Arrancando…</div></div>`;
  const errBox = (name) => `<p class="errmsg" data-eerr="${esc(name)}">Revisando qué pasó…</p>`;
  const since = {}; // first time this browser saw a step running (for the elapsed time)
  const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
  function progressOf(name, txt) {
    const lines = String(txt || "").trim().split("\n").filter(Boolean);
    const last = lines[lines.length - 1] || "";
    if (/^✓/.test(last) && !/fuente\(s\) listas|palabras$/.test(last) && name !== "transcribe" && name !== "prepare") return { pct: 100, sub: "Terminando…" };
    if (name === "preview" || name === "export") {
      const r = [...String(txt).matchAll(/Rendered (\d+)\/(\d+)(?:, time remaining: ([^\n]+))?/g)].pop();
      if (/Encoded|exportado|vista previa v/.test(last)) return { pct: 98, sub: "Guardando el video…" };
      if (r) return { pct: 8 + 88 * (Number(r[1]) / Number(r[2])), sub: r[3] ? `Faltan ${r[3].replace(/s$/, " s").trim()}` : `${r[1]} de ${r[2]} frames` };
      return { pct: 4, sub: "Preparando el render…" };
    }
    if (name === "prepare") {
      const m = [...String(txt).matchAll(/\[(\d+)\/(\d+)\]/g)].pop();
      if (/fuente\(s\) listas/.test(last)) return { pct: 100, sub: "Listo" };
      if (m) return { pct: 100 * (Number(m[1]) - 0.5) / Number(m[2]), sub: `Bruto ${m[1]} de ${m[2]}` };
    }
    if (name === "transcribe") {
      const n = Math.max(1, E.edit?.sources?.length || 1);
      const m = [...String(txt).matchAll(/Transcribiendo fuente (\d+)/g)].pop();
      if (/palabras$/.test(last)) return { pct: 100, sub: "Listo" };
      if (m) return { pct: 100 * (Number(m[1]) - 0.5) / n, sub: n > 1 ? `Bruto ${m[1]} de ${n}` : "Escuchando palabra por palabra" };
    }
    return { pct: null, sub: null }; // no measurable progress: animated bar + elapsed time
  }
  function friendlyError(txt) {
    const lines = String(txt || "").trim().split("\n").map((l) => l.trim()).filter(Boolean);
    const msg = [...lines].reverse().find((l) => !/^(Traceback|File |\^|raise |During handling)/.test(l) && !/^\s*at /.test(l)) || "";
    return msg.replace(/^(SystemExit|Exception|Error|RuntimeError):\s*/, "").slice(0, 220) || "El proceso se detuvo sin dar un motivo.";
  }

  function claudeCard(s, title, prompt, help, extra = "") {
    const a = state.auto;
    const autoOn = a?.enabled && a?.claude;
    const note = s.autoFailed
      ? `<p class="muted" style="margin:6px 0 0;color:var(--red)">Claude automático no terminó este paso. Reintenta o pega el prompt en Claude Code.</p>`
      : s.status === "running" ? progBox(`${s.id}.claude`, title === "Corregir la edición" ? "Claude está aplicando tus notas" : null)
      : autoOn ? `<p class="muted" style="margin:6px 0 0">${esc(help)} ${a.running ? `Claude automático está en otra tarea (${esc(a.running.label)}); sigue esta después.` : "Claude automático lo empieza en unos segundos."}</p>`
      : `<p class="muted" style="margin:6px 0 0">${esc(help)} Pega esto en Claude Code (o enciende “Claude automático”):</p>`;
    return `<div class="card action ai"><div>
      <div class="label" style="color:#8A5A0E">${s.status === "running" ? "Claude trabajando" : "Turno de Claude"} · ${esc(title)}</div>
      <h2>${esc(title)}</h2>${note}${extra}${s.status === "running" ? "" : `<div class="prompt">${esc(prompt)}</div>`}</div>
      <div class="btnrow">${s.autoFailed && a?.enabled ? `<button class="btn btn-sm" data-e-retry="${s.id}">Reintentar con Claude</button>` : ""}${s.status === "running" ? "" : copyBtn(prompt, "Copiar", "btn btn-dark btn-sm")}</div></div>`;
  }
  function cards(v) {
    const out = [];
    for (const s of v.steps) {
      if (s.status === "blocked" || s.status === "done") continue;
      if (s.id === "upload") out.push(`<div class="card action ai"><div><div class="label" style="color:#8A5A0E">Tu turno · Brutos</div>
        <h2>${v.raws.length ? `${v.raws.length} bruto(s) subidos` : "Sube los brutos"}</h2>
        <p class="muted" style="margin:6px 0 0">${v.raws.map((r) => esc(r.name)).join(" · ") || "Vuelve a “Nueva edición” para subirlos."}</p></div>
        ${v.raws.length ? `<button class="btn btn-dark btn-sm" data-e-start>Empezar</button>` : ""}</div>`);
      else if (s.id === "enhance") out.push(`<div class="card action ai"><div>
        <div class="label" style="color:#8A5A0E">Turno de Claude · Mejorar audio</div><h2>Mejorar la voz en Adobe Podcast</h2>
        <p class="muted" style="margin:6px 0 0">Claude sube el audio a Adobe Podcast con tu cuenta, lo deja natural (Speech 10–20 %, sin fondo ni viento) y lo trae de vuelta. Lo hace en tu Chrome (Claude in Chrome, con tu sesión de Adobe), así que no corre en automático: pega esto en Claude Code.</p>
        <p class="muted" style="margin:6px 0 0">${v.audio.files.map((x) => `${esc(x.wav)} ${x.enhanced ? "✓" : "· pendiente"}`).join(" · ")}</p>
        <div class="prompt">${esc(v.prompts.audio)}</div></div>${copyBtn(v.prompts.audio, "Copiar", "btn btn-dark btn-sm")}</div>`);
      else if (["prepare", "audioprep", "audiomix", "transcribe", "cut", "preview"].includes(s.id) && (s.status === "running" || s.status === "ready")) out.push(`<div class="card action"><div>
        <div class="label">Corriendo · ${esc(s.label)}</div>
        ${progBox(s.id)}<p class="muted" style="margin:8px 0 0">${esc(HELP[s.id])}</p></div><div></div></div>`);
      else if (s.status === "error") out.push(`<div class="card action err"><div>
        <div class="label" style="color:var(--red)">Error · ${esc(s.label)}</div><h2>Algo falló en “${esc(s.label)}”</h2>
        ${errBox(s.id)}
        <p class="muted" style="margin:8px 0 0">Si reintentar no lo arregla, pídele a Claude que lo revise (abajo, “¿Necesitas a Claude Code?”).</p></div>
        <div class="btnrow">${s.id === "export" ? "" : `<button class="btn btn-sm" data-e-run="${s.id}">Reintentar</button>`}<button class="btn btn-dark btn-sm" data-e-issue-quick="${esc(s.label)}">Pedirle a Claude</button></div></div>`);
      else if (s.id === "plan" && (s.status === "waiting_ai" || s.status === "running")) out.push(claudeCard(s, v.planRevision ? "Rehacer el scene plan" : "Scene plan", v.prompts.plan, HELP.plan,
        v.planRevision ? `<p class="muted" style="margin:8px 0 0"><b>Tus notas:</b> ${esc(v.planRevision.notes)}</p>` : ""));
      else if (s.id === "plan") out.push(`<div class="card action ai"><div><div class="label" style="color:#8A5A0E">Tu turno · Scene plan</div>
        <h2>Revisa el scene plan y decide escena por escena</h2>
        <p class="muted" style="margin:6px 0 0">Construir, simplificar o saltar cada escena, notas donde quieras algo distinto y las preguntas de arriba. Después “Aprobar plan y construir”.</p></div>
        <button class="btn btn-dark btn-sm" data-e-tab="plan">Ver plan</button></div>`);
      else if (s.id === "build") {
        const rev = Boolean(v.feedback);
        out.push(claudeCard(s, rev ? "Corregir la edición" : "Construir la edición", rev ? v.prompts.revise : v.prompts.build, rev ? HELP.revise : HELP.build,
          rev ? `<p class="muted" style="margin:8px 0 0"><b>Tus notas (v${v.feedback.version}):</b> ${esc(v.feedback.notes)} ${v.feedback.items.map((i) => `· ${fmtT(i.t)} ${esc(i.note)}`).join(" ")}</p>` : ""));
      } else if (s.id === "review") out.push(`<div class="card action ai"><div><div class="label" style="color:#8A5A0E">Tu turno · Vista previa v${v.preview?.version}</div>
        <h2>Mira la edición y apruébala o pide cambios</h2>
        <p class="muted" style="margin:6px 0 0">Pausa el video donde quieras cambiar algo y agrega una nota en ese segundo.</p></div>
        <button class="btn btn-dark btn-sm" data-e-tab="preview">Ver vista previa</button></div>`);
      else if (s.id === "export") out.push(v.exporting ? `<div class="card action"><div><div class="label">Corriendo · Exportar</div>
        ${progBox("export")}<p class="muted" style="margin:8px 0 0">${esc(HELP.export)}</p></div><div></div></div>`
        : `<div class="card action ai"><div><div class="label" style="color:#8A5A0E">Tu turno · Exportar</div>
        <h2>Aprobada la v${v.approved?.version}. ¿Con qué nombre va a EXPORTS?</h2>
        <input id="exportTitle" value="${esc(v.title)}" style="margin-top:10px;width:100%">
        <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap">
          <label class="muted" style="flex:1;min-width:140px">Resolución<select id="exportRes" style="width:100%;margin-top:4px">
            <option value="1080" ${exportPref("resolution", "1080")}>1080p (Full HD)</option><option value="4k" ${exportPref("resolution", "4k")}>4K (2160p)</option></select></label>
          <label class="muted" style="flex:1;min-width:140px">Códec<select id="exportCodec" style="width:100%;margin-top:4px">
            <option value="h264" ${exportPref("codec", "h264")}>H.264 (compatible con todo)</option><option value="h265" ${exportPref("codec", "h265")}>H.265 / HEVC (archivo más liviano)</option></select></label>
        </div></div>
        <button class="btn btn-grad btn-sm" data-e-export>Exportar</button></div>`);
    }
    if (!out.length && v.exported) out.push(`<div class="card action done-card"><div><div class="label" style="color:#145C3A">Exportado</div>
      <h2>${esc(v.exported.title)}</h2><p class="muted" style="margin:6px 0 0"><code>${esc(v.exported.file)}</code> · v${v.exported.version}${v.exported.resolution ? ` · ${v.exported.resolution === "4k" ? "4K" : "1080p"} · ${v.exported.codec === "h265" ? "H.265" : "H.264"}` : ""}</p>
      <div class="btnrow"><button class="btn btn-sm" data-e-reveal>Mostrar en Finder</button>
      <a class="btn btn-sm" href="#/library?improve=${enc(v.style)}&from=${enc(v.id)}">Mejorar la skill con lo aprendido</a></div></div><div></div></div>`);
    return out.join("");
  }

  // the reference clip of a scene, with buttons for its alternatives (refs/<id>-2.mp4, -3.mp4)
  function refBlock(s, refs) {
    const opts = [s.ref, ...(s.alts || []).slice(0, 2)].map((r, k) => ({ r, file: k ? `${s.id}-${k + 1}.mp4` : `${s.id}.mp4` })).filter((o) => o.r?.video && refs.has(o.file));
    if (!opts.length) return `<div class="refempty"><b>Sin referencia visual</b><span>${s.ref?.video ? "El archivo no existe" : "Claude no eligió una"}</span></div>`;
    const sel = Math.min(E.refSel[s.id] || 0, opts.length - 1);
    const o = opts[sel];
    return `<video src="${efile("refs/" + o.file)}" autoplay loop muted playsinline></video>
      ${opts.length > 1 ? `<div class="refalts">${opts.map((x, k) => `<button class="${k === sel ? "on" : ""}" data-e-refalt="${esc(s.id)}" data-k="${k}">${k ? `Alt ${k}` : "Principal"}</button>`).join("")}</div>` : ""}
      <div class="muted">${esc(o.r.note || "")} <span class="ref-src">${esc(o.r.video.split("/").pop())} · ${fmtT(o.r.t || 0)}</span></div>`;
  }
  function refsBanner(v) {
    if (v.refsRequest) return `<div class="card refbanner"><div><b>Claude está buscando referencias${v.refsRequest.scenes?.length ? ` para ${v.refsRequest.scenes.length} escena(s)` : ""}.</b>
      <span class="muted">${v.refsFailed ? "Claude automático no terminó; pega el prompt en Claude Code." : state.auto?.enabled && state.auto?.claude ? "Aparecen solas en unos minutos." : "Pega el prompt en Claude Code:"}</span>
      <div class="prompt">${esc(v.prompts.refs)}</div></div><div class="btnrow">${copyBtn(v.prompts.refs, "Copiar", "btn btn-dark btn-sm")}${v.refsFailed ? `<button class="btn btn-sm" data-e-retry="refs">Reintentar</button>` : ""}<button class="btn btn-sm btn-ghost" data-e-refs-cancel>Cancelar</button></div></div>`;
    const miss = v.missingRefs || [];
    return `<div class="card refbanner ${miss.length ? "warn" : ""}"><div>${miss.length ? `<b>${miss.length} escena(s) sin referencia visual</b> <span class="muted">(${miss.join(", ")})</span>` : `<b>Todas las escenas tienen referencia.</b>`}
      <span class="muted">Claude puede sumar 2 alternativas por escena para que elijas mejor.</span></div>
      <div class="btnrow">${miss.length ? `<button class="btn btn-dark btn-sm" data-e-refs-ask>Pedir las que faltan</button>` : ""}<button class="btn btn-sm" data-e-refs-alts>Pedir alternativas</button></div></div>`;
  }

  function planTab(v) {
    const p = v.plan;
    if (!p) return `<div class="empty">Claude todavía no arma el scene plan.</div>`;
    const d = E.draft;
    const thumbs = new Set(v.sceneMedia.thumbs), refs = new Set(v.sceneMedia.refs);
    const locked = st("plan").status !== "waiting_user";
    return `<div class="plan">
      ${refsBanner(v)}
      ${p.summary ? `<div class="card"><div class="label">Idea de la edición</div><p style="margin:6px 0 0">${md(p.summary)}</p></div>` : ""}
      ${(p.questions || []).length ? `<div class="card"><div class="label">Preguntas de Claude</div>${p.questions.map((q) => `
        <div class="field" style="margin-top:10px"><label>${esc(q.q)}</label>
        <input data-e-answer="${esc(q.id)}" value="${esc(d.answers[q.id] ?? q.answer ?? "")}" ${locked ? "disabled" : ""}></div>`).join("")}</div>` : ""}
      ${(p.scenes || []).map((s, i) => {
        const sd = d.scenes[s.id] || {};
        const dec = sd.decision || s.decision || "build";
        return `<div class="scene dec-${dec}">
          <div class="scene-media">${thumbs.has(`${s.id}.jpg`) ? `<img src="${efile("scenes/" + s.id + ".jpg")}" alt="">` : ""}
            <div class="scene-time">${String(i + 1).padStart(2, "0")} · ${fmtT(s.start)}–${fmtT(s.end)}${s.source && s.source !== 1 ? ` · fuente ${s.source}` : ""}</div></div>
          <div class="scene-body">
            <div class="scene-text">“${esc(s.text)}”</div>
            ${s.type ? `<span class="pill">${esc(s.type)}</span>` : ""}
            <dl>${[["Qué se ve", s.design], ["Animación", s.animation], ["Toma", s.shot], ["Assets", s.assets], ["Sonido", s.sfx]].filter((x) => x[1]).map(([k, val]) => `<dt>${k}</dt><dd>${md(val)}</dd>`).join("")}</dl>
            <div class="seg-mini">${DECISIONS.map(([k, t]) => `<button class="${dec === k ? "on" : ""}" data-e-dec="${esc(s.id)}" data-v="${k}" ${locked ? "disabled" : ""}>${t}</button>`).join("")}</div>
            <textarea rows="2" data-e-note="${esc(s.id)}" placeholder="Nota para esta escena" ${locked ? "disabled" : ""}>${esc(sd.notes ?? s.notes ?? "")}</textarea>
          </div>
          <div class="scene-ref">${refBlock(s, refs)}</div>
        </div>`;
      }).join("")}
      ${locked ? (p.approved ? `<div class="muted" style="padding:8px 2px">Plan aprobado ${esc(String(p.approved.at).slice(0, 16).replace("T", " "))}.${st("build").status === "done" ? ` Para cambiarlo, pide cambios en la vista previa o:` : ""}</div>
        ${st("build").status === "done" ? `<button class="btn btn-sm" data-e-reopen>Reabrir el plan</button>` : ""}` : "")
        : `<div class="card planbar"><div class="field"><label>Notas generales</label>
          <textarea id="planGeneral" rows="2" placeholder="Algo que aplique a toda la edición">${esc(d.general ?? p.generalNotes ?? "")}</textarea></div>
          <div class="btnrow"><button class="btn btn-grad" data-e-approve-plan>Aprobar plan y construir</button>
          <button class="btn" data-e-save-plan>Guardar</button><button class="btn" data-e-redo-plan>Pedir otro plan con mis notas</button></div></div>`}
    </div>`;
  }

  function previewTab(v) {
    const p = v.preview;
    if (!p) return `<div class="empty">Todavía no hay vista previa.</div>`;
    const canReview = st("review").status === "waiting_user";
    return `<div class="previewgrid">
      <div><video id="pv" src="${efile(p.file)}?v=${p.version}" controls playsinline class="pv ${E.edit.width > E.edit.height ? "h" : "v"}"></video>
        <div class="muted" style="margin-top:6px">v${p.version} · ${fmtT(p.duration)} · media resolución</div></div>
      <div>${canReview ? `<div class="card"><div class="label">Notas sobre esta versión</div>
          <div id="fbList">${E.fbItems.map((it, i) => `<div class="fbrow"><button class="chip" data-e-seek="${it.t}">${fmtT(it.t)}</button>
            <input data-e-fb="${i}" value="${esc(it.note)}" placeholder="Qué cambiar aquí"><button class="btn btn-sm btn-ghost" data-e-fbdel="${i}">×</button></div>`).join("")}</div>
          <button class="btn btn-sm" data-e-fbadd>+ Nota en el segundo actual</button>
          <textarea id="fbGeneral" rows="3" placeholder="Notas generales (ritmo, música, colores…)" style="margin-top:10px"></textarea>
          <div class="btnrow"><button class="btn btn-dark" data-e-feedback>Pedir cambios</button><button class="btn btn-grad" data-e-approve>Aprobar esta versión</button></div></div>`
        : `<div class="card"><div class="muted">${v.approved?.version === p.version ? "Esta versión está aprobada." : st("build").status !== "done" ? "Claude está aplicando tus notas; la vista previa nueva aparece sola." : ""}</div></div>`}
        ${v.history.length ? `<div class="card"><div class="label">Historial</div>${v.history.slice().reverse().map((h) => `<div class="hist">
          <b>${h.type === "approved" ? "Aprobada" : "Cambios"} v${h.version}</b> <span class="muted">${esc(String(h.at).slice(0, 16).replace("T", " "))}</span>
          ${h.notes ? `<div>${esc(h.notes)}</div>` : ""}${(h.items || []).map((i) => `<div>· ${fmtT(i.t)} ${esc(i.note)}</div>`).join("")}</div>`).join("")}</div>` : ""}
      </div></div>`;
  }

  function scriptCard(v) {
    if (v.alreadyCut) return `<div class="card"><div class="label">Corte</div><p style="margin:6px 0 0">El video venía cortado: no se cortó nada.</p></div>`;
    const m = v.scriptMatch;
    if (!v.script) return "";
    if (!m) return `<div class="card"><div class="label">Guion</div><p class="muted" style="margin:6px 0 0">El corte va a respetar el guion que pegaste.</p></div>`;
    return `<div class="card"><div class="label">Guion vs. video · ${m.found}/${m.total} frases encontradas</div>
      ${m.missing.length ? `<p style="margin:6px 0 0;color:var(--red)"><b>No encontré ${m.missing.length} frase(s) en el video.</b> Puede que no se grabaron o que se dijeron muy distinto; Claude lo revisa en el scene plan.</p>` : ""}
      <div class="matchlist">${m.lines.map((l) => `<div class="matchrow ${l.found ? "" : "miss"}">
        <span class="mnum">${l.line}</span>
        <div><div>${esc(l.text)}</div>${l.found ? `<div class="muted small">Dicho: “${esc(l.said)}” · ${fmtT(l.start)}–${fmtT(l.end)}${l.source > 1 ? ` (bruto ${l.source})` : ""}${l.takes > 1 ? ` · ${l.takes} tomas, usé la última buena` : ""} · ${Math.round(l.score * 100)}%</div>` : `<div class="small" style="color:var(--red)">No está en el video</div>`}</div>
      </div>`).join("")}</div></div>`;
  }

  function sourcesTab(v) {
    return scriptCard(v) + `<div class="card" style="margin-top:12px"><div class="label">Brutos</div>
      ${v.sources.length ? v.sources.map((s) => `<div class="srcrow">${s.kind === "video" ? `<img src="${efile("thumbs/src-" + s.n + ".jpg")}" alt="">` : `<div class="audioicon">AUDIO</div>`}
        <div><b>${s.n}. ${esc(s.name)}</b><div class="muted">${fmtT(s.duration)}${s.width ? ` · ${s.width}×${s.height}` : ""}</div>
        ${(() => { const c = v.cut?.find((x) => x.n === s.n); return c ? `<div class="muted">${c.cut ? `Cortado: ${fmtT(c.duration)} en ${c.segments} tramos` : "Sin cortes automáticos"} · ${c.words} palabras</div>` : ""; })()}</div>
        <video src="${pubFile(v.cut?.find((x) => x.n === s.n)?.file || s.file)}" controls preload="none" class="srcvid"></video></div>`).join("")
        : v.raws.map((r) => `<div class="srcrow"><div><b>${esc(r.name)}</b><div class="muted">${fmtSize(r.size)}</div></div></div>`).join("")}
      ${v.color ? `<p class="muted" style="margin:10px 0 0">Color: CINEMATIC COLOR${v.colorInfo?.clips?.length ? " · " + v.colorInfo.clips.map((c) => `bruto ${c.n}: ${esc(c.camLabel)}, ${esc(c.stock)}`).join(" · ") : " (se aplica al preparar)"}.</p>` : ""}
      ${v.enhanceAudio ? `<p class="muted" style="margin:10px 0 0">Audio: ${v.audio.done ? "mejorado con Adobe Podcast" : "se va a mejorar con Adobe Podcast"}${v.audio.target === "cut" ? " (sobre el video ya cortado)" : ""}.</p>` : ""}
      ${st("upload").status === "done" ? `<div class="btnrow">${v.enhanceAudio ? "" : `<button class="btn btn-dark btn-sm" data-e-enhance>Mejorar audio con Adobe Podcast</button>`}<button class="btn btn-sm" data-e-run="prepare">Volver a preparar todo</button><button class="btn btn-sm" data-e-run="cut">Volver a cortar</button></div>` : ""}</div>`;
  }

  function helpCard(v) {
    if (v.issue) return `<div class="card action ai"><div><div class="label" style="color:#8A5A0E">Pedido a Claude Code</div>
      <h2>${v.issueFailed ? "Claude automático no lo resolvió" : state.auto?.enabled && state.auto?.claude ? "Claude lo está revisando" : "Pega esto en Claude Code"}</h2>
      <p class="muted" style="margin:6px 0 0">${esc(v.issue.note || "Sin nota")}</p>${v.issueFailed ? `<p class="errmsg">Claude automático no pudo terminarlo; pega el prompt en Claude Code.</p>` : state.auto?.running?.key === `edit:${v.id}:issue` ? progBox("issue.claude") : ""}
      <div class="prompt">${esc(v.prompts.fix)}</div></div>
      <div class="btnrow">${copyBtn(v.prompts.fix, "Copiar", "btn btn-dark btn-sm")}${v.issueFailed ? `<button class="btn btn-sm" data-e-retry="issue">Reintentar</button>` : ""}<button class="btn btn-sm btn-ghost" data-e-issue-cancel>Ya está</button></div></div>`;
    return `<details class="card helpcard"><summary><b>¿Necesitas a Claude Code?</b> <span class="muted">Un fallo, algo que la app no deja hacer, o un cambio directo en el código.</span></summary>
      <textarea id="issueNote" rows="3" placeholder="Qué pasó o qué necesitas (ej.: el render falla en la escena 4; quiero usar mi propia música; cambia la fuente de los títulos)"></textarea>
      <div class="btnrow"><button class="btn btn-dark btn-sm" data-e-issue>Pedírselo a Claude</button>${copyBtn(v.prompts.fix, "Copiar prompt para Claude Code")}</div>
      <p class="muted" style="margin:8px 0 0">Claude lee el estado de la edición, los logs y tu nota, lo arregla y deja lo que hizo en la bitácora. Con “Claude automático” encendido lo hace solo; si no, pega el prompt en Claude Code dentro de este proyecto.</p></details>`;
  }

  function render(v) {
    if (!E.draft || E.draft.id !== v.id) E.draft = { id: v.id, scenes: {}, answers: {}, general: null };
    if (!E.tab) E.tab = v.preview ? "preview" : v.plan ? "plan" : "sources";
    const tabs = [["plan", "Scene plan", v.plan?.scenes?.length], ["preview", "Vista previa", v.preview ? `v${v.preview.version}` : null],
      ["sources", "Brutos", v.raws.length], ["transcript", "Transcripción", null], ["journal", "Bitácora", null]];
    const body = { plan: planTab, preview: previewTab, sources: sourcesTab,
      transcript: () => `<pre class="transcript">${esc(E.transcript ?? "Cargando…")}</pre>`,
      journal: () => `<pre class="transcript">${esc(v.journal || "Claude anota aquí lo que hace en cada paso.")}</pre>` }[E.tab](v);
    main.dataset.format = v.width > v.height ? "long" : "short";
    main.innerHTML = `
      <div class="phead"><div>
        <div class="label">EDITOR · ${esc(v.styleName)}${v.brandName ? " · " + esc(v.brandName) + (v.colors === "brand" ? " (colores de marca)" : v.colors === "style" ? " (colores del estilo)" : "") : ""} · ${v.width}×${v.height}</div>
        <h1>${esc(v.title)}</h1>
        <div class="links"><a class="chip" href="#/library">Skill: ${esc(v.styleName)}</a>${v.build ? `<span class="chip">Remotion: ${esc(v.build.compositionId)}</span>` : ""}</div>
      </div></div>
      <div class="stepper">${GROUPS.map((g) => { const s = groupStatus(g); return `<div class="step s-${s}"><div class="n">${g.n}</div><div class="t">${g.t}</div><span class="pill">${STATUS_TXT[s]}</span></div>`; }).join("")}</div>
      ${cards(v)}
      <div class="tabs">${tabs.map(([id, t, n]) => `<button class="tab ${E.tab === id ? "on" : ""}" data-e-tab="${id}">${esc(t)}${n ? `<span class="count">${n}</span>` : ""}</button>`).join("")}</div>
      <div id="tabBody">${body}</div>
      ${helpCard(v)}`;
    if (E.tab === "transcript" && E.transcript == null) api(`/api/edits/${enc(v.id)}/transcript`).then((t) => { E.transcript = t || "Todavía no hay transcripción."; if (E.tab === "transcript") render(E.edit); });
    logs();
  }
  async function logs() {
    if (!E.edit) return;
    for (const el of document.querySelectorAll("[data-eprog]")) {
      const name = el.dataset.eprog;
      const key = `${E.edit.id}:${name}`;
      since[key] ||= Date.now();
      const txt = await api(`/api/edits/${enc(E.edit.id)}/log/${name}`).catch(() => "");
      const { pct, sub } = progressOf(name, txt);
      const bar = el.querySelector(".prog-bar");
      bar.classList.toggle("indet", pct == null);
      bar.querySelector("i").style.width = pct == null ? "" : `${Math.max(3, Math.min(100, pct)).toFixed(1)}%`;
      el.querySelector(".prog-pct").textContent = pct == null ? mmss(Date.now() - since[key]) : `${Math.round(pct)} %`;
      el.querySelector(".prog-sub").textContent = sub || (name.endsWith(".claude") ? "Puede tardar varios minutos; te aviso cuando termine." : "Trabajando…");
    }
    for (const el of document.querySelectorAll("[data-eerr]")) {
      const txt = await api(`/api/edits/${enc(E.edit.id)}/log/${el.dataset.eerr}`).catch(() => "");
      el.textContent = friendlyError(txt);
    }
  }

  // ---------- library ----------
  async function renderLibrary() {
    const lib = await api("/api/library").catch(() => []);
    E.library = lib;
    const q = new URLSearchParams(state.route.split("?")[1] || "");
    const improve = q.get("improve"), from = q.get("from");
    main.dataset.format = "short";
    main.innerHTML = `<div class="hero"><div class="label" style="color:var(--navy)">Biblioteca de skills</div>
      <h1>Los estilos de edición que ya sabe Claude.</h1>
      <p>Cada skill es un estilo entrenado (sus reglas, referencias y kit de Remotion). El EDITOR usa la que elijas. Si una edición te enseña algo, mejora la skill aquí y todas las ediciones siguientes salen mejor.</p></div>
      <div class="libgrid">${lib.map((s) => `<div class="card libcard" id="lib-${esc(s.slug)}">
        <div class="label">${esc(FMT[s.format])} · ${esc(INPUT[s.input])}${s.cutGaps ? ` · corta silencios > ${s.cutGaps}s` : ""}${s.editingRules ? " · 6 reglas" : ""}</div>
        <h2>${esc(s.name)}</h2><p class="muted">${esc(s.pitch)}</p>
        <div class="muted small">${s.path ? `<code>${esc(s.path)}</code> · actualizada ${esc(String(s.updatedAt).slice(0, 10))}` : "Skill de plugin (se actualiza desde el marketplace)"}${s.project ? ` · <a href="#/p/${enc(s.project)}">proyecto en SKILL CREATOR</a>` : ""}</div>
        <div class="btnrow"><a class="btn btn-grad btn-sm" href="#/editor?style=${enc(s.slug)}">Nueva edición con esta skill</a></div>
        ${s.pendingUpdate ? `<div class="pending"><b>Mejora pedida:</b> ${esc(s.pendingUpdate.notes)}
            <div class="muted">${s.updateFailed ? "Claude automático no terminó; pega el prompt:" : state.auto?.enabled && state.auto?.claude ? "Claude automático la aplica en cuanto esté libre." : "Pega esto en Claude Code:"}</div>
            <div class="prompt">${esc(s.prompt)}</div><div class="btnrow">${copyBtn(s.prompt)}${s.updateFailed ? `<button class="btn btn-sm" data-l-retry="${esc(s.slug)}">Reintentar</button>` : ""}<button class="btn btn-sm btn-ghost" data-l-cancel="${esc(s.slug)}">Cancelar</button></div></div>`
          : s.local ? `<details ${improve === s.slug ? "open" : ""}><summary>Mejorar esta skill</summary>
            <textarea rows="3" data-l-notes="${esc(s.slug)}" placeholder="Qué aprendiste o qué quieres que haga distinto (ej.: los títulos deben entrar con máscara, no con fade; usar siempre música más baja)">${improve === s.slug && from ? `Lo aprendido en la edición ${esc(from)}: ` : ""}</textarea>
            <button class="btn btn-dark btn-sm" data-l-update="${esc(s.slug)}" data-from="${esc(improve === s.slug ? from || "" : "")}">Pedir la mejora</button></details>` : ""}
      </div>`).join("")}</div>`;
    if (improve) document.getElementById(`lib-${improve}`)?.scrollIntoView({ block: "center" });
  }

  // ---------- events ----------
  const id = () => E.edit?.id;
  const saveDraftFromDom = () => {
    for (const t of document.querySelectorAll("[data-e-note]")) (E.draft.scenes[t.dataset.eNote] ||= {}).notes = t.value;
    for (const t of document.querySelectorAll("[data-e-answer]")) E.draft.answers[t.dataset.eAnswer] = t.value;
    const g = $("#planGeneral"); if (g) E.draft.general = g.value;
    for (const t of document.querySelectorAll("[data-e-fb]")) E.fbItems[Number(t.dataset.eFb)].note = t.value;
  };
  const planBody = (extra) => ({
    scenes: Object.entries(E.draft.scenes).map(([sid, v]) => ({ id: sid, ...v })),
    answers: E.draft.answers, generalNotes: E.draft.general ?? undefined, ...extra,
  });
  async function onClick(e) {
    const t = e.target.closest("[data-e-tab],[data-e-enhance],[data-e-refalt],[data-e-refs-ask],[data-e-refs-alts],[data-e-refs-cancel],[data-e-start],[data-e-run],[data-e-retry],[data-e-dec],[data-e-save-plan],[data-e-approve-plan],[data-e-redo-plan],[data-e-reopen],[data-e-fbadd],[data-e-fbdel],[data-e-seek],[data-e-feedback],[data-e-approve],[data-e-export],[data-e-reveal],[data-e-issue],[data-e-issue-quick],[data-e-issue-cancel],[data-e-unfile],[data-l-update],[data-l-cancel],[data-l-retry]");
    if (!t) return;
    const D = t.dataset;
    try {
      if (D.eUnfile) { E.files.splice(Number(D.eUnfile), 1); listFiles(); return; }
      if (D.lUpdate) {
        const notes = document.querySelector(`[data-l-notes="${D.lUpdate}"]`).value;
        await post(`/api/library/${enc(D.lUpdate)}/update`, { notes, fromEdit: D.from || null });
        toast("Mejora pedida."); return renderLibrary();
      }
      if (D.lCancel) { await post(`/api/library/${enc(D.lCancel)}/cancel`); return renderLibrary(); }
      if (D.lRetry) { await post(`/api/library/${enc(D.lRetry)}/update`, { notes: "(reintento) " + (E.library?.find((s) => s.slug === D.lRetry)?.pendingUpdate?.notes || "") }); return renderLibrary(); }
      saveDraftFromDom();
      const base = `/api/edits/${enc(id())}`;
      let v = null;
      if (D.eTab) { E.tab = D.eTab; return render(E.edit); }
      if ("eEnhance" in D) { v = await post(`${base}/enhance-audio`, {}); toast("Listo: se saca el audio y Claude lo mejora en Adobe Podcast."); E.edit = v; E.sig = JSON.stringify(v); return render(v); }
      if (D.eRefalt) { E.refSel[D.eRefalt] = Number(D.k); return render(E.edit); }
      if ("eRefsAsk" in D) { v = await post(`${base}/refs-request`, {}); toast("Claude busca las referencias que faltan."); }
      else if ("eRefsAlts" in D) { v = await post(`${base}/refs-request`, { scenes: (E.edit.plan?.scenes || []).map((x) => x.id), alts: true }); toast("Claude suma alternativas a cada escena."); }
      else if ("eRefsCancel" in D) { v = await post(`${base}/refs-request`, { cancel: true }); }
      else
      if ("eStart" in D) v = await post(`${base}/start`);
      else if (D.eRun) { await post(`${base}/run/${D.eRun}`); toast("Corriendo…"); }
      else if (D.eRetry) v = await post(`${base}/auto-retry/${D.eRetry}`);
      else if (D.eDec) { (E.draft.scenes[D.eDec] ||= {}).decision = D.v; return render(E.edit); }
      else if ("eSavePlan" in D) { v = await post(`${base}/plan`, planBody()); toast("Guardado."); }
      else if ("eApprovePlan" in D) { v = await post(`${base}/plan`, planBody({ approve: true })); E.draft = null; toast("Plan aprobado. Claude construye la edición."); }
      else if ("eRedoPlan" in D) {
        const notes = E.draft.general || window.prompt("¿Qué quieres distinto en el plan nuevo?");
        if (!notes) return;
        v = await post(`${base}/plan`, planBody({ redo: notes })); E.draft = null; toast("Claude rehace el plan con tus notas.");
      } else if ("eReopen" in D) { v = await post(`${base}/plan`, { redo: window.prompt("¿Qué quieres cambiar del plan?") || "Reabrir el plan" }); }
      else if ("eFbadd" in D) { E.fbItems.push({ t: Math.round(($("#pv")?.currentTime || 0) * 10) / 10, note: "" }); render(E.edit); document.querySelector(`[data-e-fb="${E.fbItems.length - 1}"]`)?.focus(); return; }
      else if (D.eFbdel) { E.fbItems.splice(Number(D.eFbdel), 1); return render(E.edit); }
      else if (D.eSeek) { const pv = $("#pv"); if (pv) { pv.currentTime = Number(D.eSeek); pv.pause(); } return; }
      else if ("eFeedback" in D) { v = await post(`${base}/feedback`, { items: E.fbItems, notes: $("#fbGeneral")?.value || "" }); E.fbItems = []; toast("Claude aplica tus notas; la vista previa nueva sale sola."); }
      else if ("eApprove" in D) { v = await post(`${base}/approve`); toast("Aprobada. Ponle nombre y exporta."); }
      else if ("eExport" in D) {
        const title = $("#exportTitle").value;
        const resolution = $("#exportRes").value, codec = $("#exportCodec").value;
        localStorage.setItem("exportPrefs", JSON.stringify({ resolution, codec }));
        try { await post(`${base}/export`, { title, resolution, codec }); }
        catch (ex) {
          if (!/Ya existe/.test(ex.message) || !window.confirm(`${ex.message}. ¿Reemplazarlo?`)) throw ex;
          await post(`${base}/export`, { title, resolution, codec, overwrite: true });
        }
        toast("Exportando…");
      } else if ("eReveal" in D) await post(`${base}/reveal`);
      else if ("eIssue" in D) { v = await post(`${base}/issue`, { note: $("#issueNote").value }); toast("Pedido a Claude."); }
      else if (D.eIssueQuick) { v = await post(`${base}/issue`, { note: `Falló el paso "${D.eIssueQuick}" y reintentar no lo arregla.` }); toast("Pedido a Claude."); }
      else if ("eIssueCancel" in D) v = await post(`${base}/issue`, { cancel: true });
      if (v) { E.edit = v; E.sig = JSON.stringify(v); render(v); } else poll(true);
    } catch (ex) { toast(ex.message); }
  }
  document.addEventListener("click", (e) => { if (owns(state.route)) onClick(e); });

  // ---------- routing ----------
  async function poll(force = false) {
    sidebar();
    const r = state.route;
    if (!r.startsWith("#/editor/")) return;
    try {
      const v = await api(`/api/edits/${enc(decodeURIComponent(r.slice(9).split("?")[0]))}`);
      const sig = JSON.stringify(v);
      const typing = ["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement?.tagName);
      const playing = $("#pv") && !$("#pv").paused;
      if ((force || sig !== E.sig) && !typing && !playing) {
        if (E.edit && E.edit.id === v.id) saveDraftFromDom();
        const newPreview = E.edit?.preview?.version !== v.preview?.version && v.preview;
        E.edit = v; E.sig = sig;
        if (newPreview && st("review")?.status === "waiting_user") E.tab = "preview";
        if (!E.edit.plan?.approved && st("plan")?.status === "waiting_user" && E.tab === "sources") E.tab = "plan";
        render(v);
      } else logs();
    } catch (ex) { main.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; }
  }
  function route(r) {
    E.edit = null; E.sig = ""; E.tab = null; E.fbItems = []; E.transcript = null;
    if (r.startsWith("#/library")) { renderLibrary(); sidebar(); }
    else if (r.startsWith("#/editor/")) poll(true);
    else { renderNew(); sidebar(); }
  }
  return { owns, route, poll: () => (state.route.startsWith("#/editor/") ? poll() : sidebar()), sidebar };
})();
