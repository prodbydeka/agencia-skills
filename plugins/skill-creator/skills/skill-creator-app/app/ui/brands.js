// SKILL CREATOR UI: Marcas (brand/<slug>/brand.json): name, voice, offer, palette, fonts and logo.
// EDITOR swaps the style's colours for the palette; SCRIPT CREATOR writes in the brand's voice.
const Brands = (() => {
  const ROLES = [
    { k: "primary", t: "Color principal", h: "El acento: palabra clave, líneas, fondos de tarjetas. Reemplaza el azul / color fuerte del estilo." },
    { k: "secondary", t: "Color secundario", h: "Segundo acento: chips, contadores, detalles." },
    { k: "light", t: "Fondo claro", h: "Tarjetas y paneles claros (el crema / blanco del estilo)." },
    { k: "dark", t: "Fondo oscuro", h: "Tarjetas y fondos oscuros (el negro / navy del estilo)." },
    { k: "text", t: "Texto", h: "Texto sobre fondo claro." },
  ];
  const owns = (r) => r.startsWith("#/brands");
  let list = [];
  let logoFile = null;

  async function sidebar() {
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === "brands"));
    list = await api("/api/brands").catch(() => []);
    const slug = state.route.startsWith("#/brands/") ? decodeURIComponent(state.route.slice(9)) : null;
    $("#sideList").innerHTML = `<a class="btn btn-grad new-btn" href="#/brands/new">+ Nueva marca</a>
      <div class="label side-label">Marcas</div>
      <nav class="projects">${list.length ? list.map((b) => `
        <a class="proj ${b.slug === slug ? "active" : ""}" href="#/brands/${enc(b.slug)}">
          <div class="proj-name">${esc(b.name)}</div>
          <div class="proj-sub">${b.palette ? Object.values(b.palette).map((c) => `<i class="dot" style="background:${esc(c)}"></i>`).join("") : "Sin paleta"}</div>
        </a>`).join("") : `<div class="proj-sub" style="padding:0 6px">Todavía no hay marcas.</div>`}</nav>`;
  }

  async function route(r) {
    sidebar();
    if (r === "#/brands") return renderHome();
    const slug = decodeURIComponent(r.slice(9));
    if (slug === "new") return renderForm(null);
    try { renderForm(await api(`/api/brands/${enc(slug)}`)); }
    catch (err) { main.innerHTML = `<div class="empty">${esc(err.message)}</div>`; }
  }

  async function renderHome() {
    main.dataset.format = "short";
    const all = await api("/api/brands").catch(() => []);
    main.innerHTML = `
      <div class="hero">
        <div class="label" style="color:var(--navy)">MARCAS</div>
        <h1>Cada cliente con sus colores,<br>su logo y su voz.</h1>
        <p>EDITOR usa la paleta y el logo de la marca en lugar de los colores del estilo (IG Viral, Minimal Viral…). SCRIPT CREATOR escribe con su oferta, su CTA y su forma de hablar (vos, tú o usted).</p>
        <p style="margin-top:16px"><a class="btn btn-dark" href="#/brands/new">+ Nueva marca</a></p>
      </div>
      ${all.length ? `<div class="grid g-brands">${all.map((b) => `
        <a class="card bcard" href="#/brands/${enc(b.slug)}">
          ${b.hasLogo ? `<img src="/api/brands/${enc(b.slug)}/logo" alt="">` : `<div class="bnologo">${esc(b.name.slice(0, 2).toUpperCase())}</div>`}
          <div><h3>${esc(b.name)}</h3>
          <div class="swatches">${b.palette ? Object.values(b.palette).map((c) => `<span class="sw"><i style="background:${esc(c)}"></i>${esc(c)}</span>`).join("") : `<span class="muted">Sin paleta todavía</span>`}</div></div>
        </a>`).join("")}</div>` : `<div class="empty">Todavía no hay marcas.</div>`}`;
  }

  function renderForm(b) {
    main.dataset.format = "short";
    logoFile = null;
    const v = (k) => esc(b?.[k] || "");
    const pal = b?.palette || {};
    const legacy = b && !b.palette && b.colors && typeof b.colors === "object"
      ? Object.entries(b.colors).filter(([, c]) => /^#[0-9a-f]{6}$/i.test(String(c))) : [];
    main.innerHTML = `
      <div class="phead"><div><div class="label">MARCAS</div><h1>${b ? esc(b.name) : "Nueva marca"}</h1>
        <p class="muted" style="margin:0">${b ? `brand/${esc(b.slug)}/brand.json${b.guiones ? ` · ${b.guiones} guion(es) guardados` : ""}` : "Lo mínimo es el nombre y el color principal. Lo demás ayuda a que el guion y la edición suenen y se vean como la marca."}</p></div></div>
      <form class="card form wide" id="brandForm">
        <div class="formsec"><div class="label">1 · Marca</div>
          <div class="row2">
            <div class="field"><label>Nombre</label><input name="name" required value="${v("name")}" placeholder="HENKO"></div>
            <div class="field"><label>Instagram / cuenta <span class="muted">(opcional)</span></label><input name="handle" value="${v("handle")}" placeholder="@henko"></div>
          </div>
          <div class="row2">
            <div class="field"><label>Sitio web <span class="muted">(opcional)</span></label><input name="site" value="${v("site")}" placeholder="https://…"></div>
            <div class="field"><label>Idioma</label><select name="language">
              <option value="es" ${b?.language !== "en" ? "selected" : ""}>Español</option><option value="en" ${b?.language === "en" ? "selected" : ""}>English</option></select></div>
          </div>
        </div>
        <div class="formsec"><div class="label">2 · Colores</div>
          ${legacy.length ? `<div class="hint">Colores que ya tenía en su brand.json: <span class="swatches">${legacy.map(([k, c]) => `<span class="sw"><i style="background:${esc(c)}"></i>${esc(k)} ${esc(c)}</span>`).join("")}</span><br>Asígnalos abajo para que EDITOR sepa cuál va en cada lugar.</div>` : ""}
          <div class="palette">${ROLES.map((r) => `
            <div class="field pal"><label>${r.t}</label>
              <div class="colorpick"><input type="color" data-role="${r.k}" value="${esc(pal[r.k] || "#000000")}" ${pal[r.k] ? "" : "data-empty"}>
                <input type="text" name="pal_${r.k}" value="${esc(pal[r.k] || "")}" placeholder="#RRGGBB" maxlength="7" spellcheck="false"></div>
              <div class="hint">${r.h}</div></div>`).join("")}</div>
          <div class="field"><label>Vista previa</label><div id="palPreview" class="palpreview"></div></div>
        </div>
        <div class="formsec"><div class="label">3 · Logo y fuentes</div>
          <div class="row2">
            <div class="field"><label>Logo</label>
              <div class="logobox">${b?.hasLogo ? `<img id="logoImg" src="/api/brands/${enc(b.slug)}/logo?t=${Date.now()}" alt="">` : `<img id="logoImg" hidden alt="">`}
                <div><input type="file" id="logoIn" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden>
                <button type="button" class="btn btn-sm" id="logoPick">${b?.hasLogo ? "Cambiar logo" : "Subir logo"}</button>
                <div class="hint">PNG con fondo transparente o SVG es lo mejor (va sobre video y sobre colores).</div></div></div></div>
            <div class="field"><label>Fuentes <span class="muted">(opcional)</span></label>
              <input name="font_display" value="${esc(b?.typography?.display || "")}" placeholder="Títulos: Montserrat 800">
              <input name="font_body" value="${esc(b?.typography?.body || "")}" placeholder="Texto: Inter 500" style="margin-top:8px">
              <div class="hint">Vacío = se usan las fuentes del estilo.</div></div>
          </div>
        </div>
        <div class="formsec"><div class="label">4 · Negocio y voz (para SCRIPT CREATOR)</div>
          <div class="row2">
            <div class="field"><label>¿Qué vende? Oferta o producto</label><input name="offer" value="${v("offer")}" placeholder="Producto, servicio, precio de entrada…"></div>
            <div class="field"><label>Slogan <span class="muted">(opcional)</span></label><input name="tagline" value="${v("tagline")}"></div>
          </div>
          <div class="row2">
            <div class="field"><label>Cómo le habla a su gente</label><select name="voice">
              ${["", "vos", "tú", "usted"].map((x) => `<option value="${x}" ${(b?.voice || "") === x ? "selected" : ""}>${x ? `De ${x}` : "Que lo decida Claude"}</option>`).join("")}</select></div>
            <div class="field"><label>CTA habitual</label><input name="cta" value="${v("cta")}" placeholder="Escribinos por WhatsApp, link en bio…"></div>
          </div>
          <div class="field"><label>Audiencia</label><input name="audience" value="${v("audience")}" placeholder="A quién le habla"></div>
          <div class="field"><label>Contexto de la marca</label><textarea name="about" rows="5" placeholder="Qué hace, qué la diferencia, historia, tono, frases que usa…">${v("about")}</textarea></div>
          <div class="field"><label>Qué evitar <span class="muted">(opcional)</span></label><input name="avoid" value="${v("avoid")}" placeholder="Claims que no se pueden decir, palabras prohibidas, competencia…"></div>
        </div>
        <div style="display:flex;gap:12px;align-items:center"><button class="btn btn-grad" type="submit">${b ? "Guardar cambios" : "Crear marca"}</button>
          ${b ? `<a class="btn btn-ghost" href="#/editor">Usarla en EDITOR →</a><a class="btn btn-ghost" href="#/scripts/new">Usarla en SCRIPT CREATOR →</a>` : ""}
          <span class="err" id="formErr"></span></div>
      </form>`;
    const form = $("#brandForm");
    // colour picker <-> hex text stay in sync; an empty text means "no colour for this role"
    form.querySelectorAll("input[type=color]").forEach((cp) => {
      const tx = form.elements[`pal_${cp.dataset.role}`];
      cp.oninput = () => { tx.value = cp.value.toUpperCase(); preview(); };
      tx.oninput = () => { const t = tx.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(t)) { tx.value = t.startsWith("#") ? t : "#" + t; cp.value = tx.value; } preview(); };
    });
    $("#logoPick").onclick = () => $("#logoIn").click();
    $("#logoIn").onchange = () => {
      logoFile = $("#logoIn").files[0] || null;
      if (logoFile) { const img = $("#logoImg"); img.src = URL.createObjectURL(logoFile); img.hidden = false; preview(); }
    };
    preview();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const palette = {};
      for (const r of ROLES) palette[r.k] = String(d[`pal_${r.k}`] || "").trim();
      const bad = ROLES.filter((r) => palette[r.k] && !/^#[0-9a-f]{6}$/i.test(palette[r.k]));
      if (bad.length) { $("#formErr").textContent = `Revisa el color: ${bad.map((r) => r.t).join(", ")} (formato #RRGGBB).`; return; }
      const body = { name: d.name, handle: d.handle, site: d.site, language: d.language, voice: d.voice, offer: d.offer, tagline: d.tagline,
        cta: d.cta, audience: d.audience, about: d.about, avoid: d.avoid, palette, typography: { display: d.font_display, body: d.font_body } };
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true; $("#formErr").textContent = "";
      try {
        let saved = b ? await api(`/api/brands/${enc(b.slug)}`, { method: "PUT", body: JSON.stringify(body) }) : await post("/api/brands", body);
        if (logoFile) {
          const r = await fetch(`/api/brands/${enc(saved.slug)}/logo?name=${enc(logoFile.name)}`, { method: "PUT", body: logoFile });
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || "No se pudo subir el logo");
          saved = j;
        }
        toast("Marca guardada");
        if (!b) location.hash = `#/brands/${enc(saved.slug)}`; else { renderForm(saved); sidebar(); }
      } catch (err) { $("#formErr").textContent = err.message; btn.disabled = false; }
    };
  }

  // a 9:16 mock: dark card with the accent word, light card with text, logo corner
  function preview() {
    const f = $("#brandForm");
    if (!f) return;
    const c = (k, dflt) => (/^#[0-9a-f]{6}$/i.test(f.elements[`pal_${k}`].value.trim()) ? f.elements[`pal_${k}`].value.trim() : dflt);
    const p = { primary: c("primary", "#1454E7"), secondary: c("secondary", c("primary", "#1454E7")), light: c("light", "#F4EFE6"), dark: c("dark", "#0B0B0C"), text: c("text", "#111111") };
    const logo = $("#logoImg") && !$("#logoImg").hidden ? `<img src="${$("#logoImg").src}" alt="">` : "";
    $("#palPreview").innerHTML = `
      <div class="bpv" style="background:${p.dark}">${logo}<b style="color:#fff">Así se ve</b><b style="color:${p.primary}">tu marca</b><span class="pvchip" style="background:${p.secondary};color:${p.dark}">+38%</span></div>
      <div class="bpv" style="background:${p.light}">${logo}<b style="color:${p.text}">Texto sobre</b><b style="color:${p.primary}">fondo claro</b><span class="pvline" style="background:${p.primary}"></span></div>
      <div class="bpv" style="background:${p.primary}">${logo}<b style="color:${p.light}">Tarjeta</b><b style="color:${p.dark}">de color</b></div>`;
  }

  return { owns, route, sidebar, poll: sidebar };
})();
