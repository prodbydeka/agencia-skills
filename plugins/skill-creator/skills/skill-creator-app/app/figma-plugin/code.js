// SKILL CREATOR → FigJam. Builds one section per category: screenshots on the left, description on the right.
figma.showUI(__html__, { width: 340, height: 380 });
// the local API token is kept in Figma's client storage (asked once in the plugin UI)
figma.clientStorage.getAsync("scToken").then((token) => figma.ui.postMessage({ type: "token", token: token || "" }));

let IMG_W = 216, IMG_H = 384, COLS = 5;
const GAP = 16, PAD = 48, TEXT_W = 620, SECTION_GAP = 160;
const NAVY = { r: 0x24 / 255, g: 0x4b / 255, b: 0x78 / 255 };
const INK = { r: 0x22 / 255, g: 0x22 / 255, b: 0x22 / 255 };

function text(chars, size, style, color, width) {
  const t = figma.createText();
  t.fontName = { family: "Inter", style };
  t.fontSize = size;
  t.characters = chars || " ";
  t.fills = [{ type: "SOLID", color: color || INK }];
  if (width) { t.textAutoResize = "HEIGHT"; t.resize(width, t.height); }
  return t;
}
const plain = (s) => String(s || "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1");

figma.ui.onmessage = async (msg) => {
  if (msg.type === "saveToken") { await figma.clientStorage.setAsync("scToken", msg.token || ""); return; }
  if (msg.type !== "build") return;
  try {
    const board = msg.board;
    // long horizontal videos (YouTube): 16:9 tiles in 3 columns
    if (board.format === "long") { IMG_W = 384; IMG_H = 216; COLS = 3; } else { IMG_W = 216; IMG_H = 384; COLS = 5; }
    await Promise.all([
      figma.loadFontAsync({ family: "Inter", style: "Regular" }),
      figma.loadFontAsync({ family: "Inter", style: "Bold" }),
    ]);
    // rebuild: remove what an earlier run of this plugin made for the same project
    for (const n of figma.currentPage.children.slice()) {
      if (n.getPluginData("sc-board") === board.slug) n.remove();
    }
    const vp = figma.viewport.center;
    let y = Math.round(vp.y), x0 = Math.round(vp.x - 1000);
    const made = [];

    const title = text(board.title, 120, "Bold", INK);
    title.x = x0; title.y = y; made.push(title);
    y += title.height + 8;
    const sub = text(board.creator.platform === "local" ? `Material propio · ${board.categories.reduce((a, c) => a + c.shots.length, 0)} screenshots · SKILL CREATOR` : `Referencias de ${board.creator.name} (@${board.creator.handle}) · SKILL CREATOR`, 28, "Regular", NAVY);
    sub.x = x0; sub.y = y; made.push(sub);
    y += sub.height + 40;
    if (board.overview) {
      const ov = text(plain(board.overview), 22, "Regular", INK, 1500);
      ov.x = x0; ov.y = y; made.push(ov);
      y += ov.height + 60;
    }

    let images = 0;
    for (const c of board.categories) {
      figma.ui.postMessage({ type: "progress", text: `Sección ${c.id}. ${c.name}…` });
      const sec = figma.createSection();
      sec.name = `${String(c.id).padStart(2, "0")}. ${c.name}`;
      const rows = Math.max(1, Math.ceil(c.shots.length / COLS));
      const gridW = COLS * IMG_W + (COLS - 1) * GAP;
      const gridH = rows * IMG_H + (rows - 1) * GAP;
      c.shots.forEach((s, i) => {
        const r = figma.createRectangle();
        r.resize(IMG_W, IMG_H);
        r.fills = [{ type: "IMAGE", imageHash: figma.createImage(s.bytes).hash, scaleMode: "FILL" }];
        r.name = `r${s.video} · ${s.t}s`;
        sec.appendChild(r);
        r.x = PAD + (i % COLS) * (IMG_W + GAP);
        r.y = PAD + 40 + Math.floor(i / COLS) * (IMG_H + GAP);
        images++;
      });
      let ty = PAD + 40;
      const tx = PAD + gridW + 64;
      const parts = [
        ["1. ¿De qué está hecha?", c.makeup],
        ["2. Fuentes", c.fonts],
        ["3. Colores", c.colors],
        ["4. Tamaños y patrones", c.sizes],
      ].filter(([, v]) => v);
      const head = text(sec.name, 40, "Bold", INK, TEXT_W);
      sec.appendChild(head); head.x = tx; head.y = ty; ty += head.height + 24;
      for (const [q, a] of parts) {
        const qn = text(q, 18, "Bold", NAVY, TEXT_W);
        sec.appendChild(qn); qn.x = tx; qn.y = ty; ty += qn.height + 6;
        const an = text(plain(a), 18, "Regular", INK, TEXT_W);
        sec.appendChild(an); an.x = tx; an.y = ty; ty += an.height + 22;
      }
      const w = tx + TEXT_W + PAD;
      const h = Math.max(PAD + 40 + gridH + PAD, ty + PAD);
      sec.resizeWithoutConstraints(w, h);
      sec.x = x0; sec.y = y;
      y += h + SECTION_GAP;
      made.push(sec);
    }
    for (const n of made) n.setPluginData("sc-board", board.slug);
    figma.viewport.scrollAndZoomIntoView(made);
    const url = figma.fileKey ? `https://www.figma.com/board/${figma.fileKey}` : null;
    figma.ui.postMessage({ type: "done", slug: board.slug, sections: board.categories.length, images, url });
  } catch (e) {
    figma.ui.postMessage({ type: "error", text: "Error: " + (e && e.message ? e.message : e) });
  }
};
