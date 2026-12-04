---
name: apple-look-viral
description: The "APPLE LOOK VIRAL" editing style, learned from 21 reference reels saved on Pinterest (GatesFX fintech ads, Apple iPhone 16e / Apple Music spots, app promos, SaaS UI explainers). Apple-keynote product ads with nobody on camera, carried by a fast brand voice-over or by music only. Tiny centred sans text with one key word in electric blue (#1454E7) and the negation word in red, four background worlds (ethereal white-blue gradient, night navy with light curves or a cyan eclipse, Apple grey/white/black, flat brand colour), 3D glass objects, floating iPhones with real UI, glass pills and UI chips, big numbers with an echo, node diagrams the camera travels through, a macOS cursor that taps the UI, light-sweep and blur transitions, and a logo end card on the brand colour. Use whenever the user asks for "Apple look viral", "Apple look", "estilo Apple", "look Apple", "estilo keynote", "anuncio de producto estilo Apple", "estilo GatesFX", or names this style for a reel. The user's general editing rules (≤3 words, no italics, no scale pops, square corners, cut gaps >0.1s) DO NOT apply to this style unless the user confirms otherwise.
---

# APPLE LOOK VIRAL

> **Pendiente de confirmar por el dueño:** este estilo sale de 21 reels de referencia de Pinterest (no de un solo creador), y la skill se creó en una corrida automática sin poder preguntar. Por eso se escribió con **las reglas generales de edición del usuario APAGADAS** (≤3 palabras, sin itálica, sin scale pops, esquinas rectas, gaps >0.1 s). La primera vez que se use, pregúntale al usuario si aplican. Lo que el estilo ya comparte con ellas: sin scale pops ni rebotes, sin itálica (salvo los reels de creador R19–R20). Lo que choca: pills y tarjetas con radio completo, frases de hasta ~6 palabras en pantalla.

Aprendido de 21 reels de referencia de Pinterest (`skill-creator/projects/apple-look-viral-2/`), más el breakdown de 13 categorías del proyecto SKILL CREATOR "APPLE LOOK VIRAL". Evidencia (rutas relativas a esta carpeta):
- `references/figma-board.md`: las 13 categorías (de qué están hechas, fuentes, colores, tamaños y patrones). **Si algo choca con el resto de este archivo, manda el board.**
- `references/estructura.md` + `references/structure.json`: la estructura de guion (modo voz en off y modo solo música), ganchos, reglas de escritura y CTA. `references/pacing.json` y `references/transcripts/rNN.txt` para SCRIPT CREATOR.
- `references/reel-by-reel-notes.md`: qué hace cada reel, segundo a segundo (por categoría).
- `references/animation-timings.md`: duraciones y curvas medidas a 30 fps.
- `references/reference-index.md`: los archivos originales y los mejores ejemplos de cada recurso (reel @ segundo).
- `kit/alv.tsx` + `kit/Demo.tsx`: el kit de Remotion (fuentes, cuatro fondos, frase palabra por palabra, jerarquía chica-grande, feature Apple, garabato, objeto de vidrio, pills, contador con eco, anillo, iPhone 3D, cursor y onda de tap, diagrama de nodos, barrido de luz, blur de paso, end card). Ver §0.
- Los videos y screenshots **no** se envían con la skill. Viven en la carpeta del proyecto `skill-creator/projects/apple-look-viral-2/` (videos `Apple Look Viral References/01–21.mp4` y `screenshots/`, ~340 MB).

### Carpeta de referencias: se pide a Marlon (por Blip)

Si `skill-creator/projects/apple-look-viral-2/` no existe en el proyecto actual, la skill funciona igual con las notas, pero sin los videos no se pueden cortar extractos de referencia ni comparar contra los originales. La primera vez que uses la skill en un proyecto sin esa carpeta, díselo al usuario en una línea:

> Las referencias de APPLE LOOK VIRAL (videos y screenshots) no vienen con la skill. Pídele a Marlon (GitHub `marlonpg23`) la carpeta `apple-look-viral-2`; él la envía por Blip. Cuando llegue, ponla en `skill-creator/projects/apple-look-viral-2/` dentro de este proyecto.

Mientras no la tenga, sigue con las notas (descripción del reel + segundo en vez del extracto). No busques ni descargues los videos de otro lado. Cuando la carpeta esté, verifica que exista `Apple Look Viral References/01.mp4` y úsala.

## 0. Setup en un proyecto (solo la primera vez)
1. Copia `kit/alv.tsx` y `kit/Demo.tsx` de esta carpeta al proyecto de Remotion en `src/reels/apple-look-viral-kit/`.
2. Fuentes: el kit usa **Poppins** e **Inter** de `@remotion/google-fonts` (`npm i @remotion/google-fonts`). **SF Pro Display** no se puede redistribuir; si está instalada en la Mac (`/Library/Fonts/SF-Pro-Display-*.otf` o la app de Apple), Chrome la toma por nombre y el kit la usa; si no, cae a Inter (muy parecida a tamaño chico).
3. Registra `AppleLookViralDemo` de `src/reels/apple-look-viral-kit/Demo.tsx` en `src/Root.tsx` (1080×1920, 30 fps, `DEMO_DURATION` frames) y renderiza un still para confirmar que cargan las fuentes.

## 1. Idea central
**Un anuncio de producto con look de keynote de Apple, sin nadie a cámara.** La pantalla está casi vacía (85–95% de aire): una frase chica centrada, un objeto, un número o una pantalla de app a la vez. Cada sustantivo del guion se vuelve un objeto: el beneficio es una pill, el dato es un contador, la función es la UI real en un iPhone flotando, el proceso es un diagrama que la cámara recorre, la marca es un objeto de vidrio. La escena **se transforma** (blur, morph de texto a UI, barrido de luz, zoom) en vez de cortar: ~22.7 cambios visuales por minuto con solo ~11.7 cortes duros. Todo entra enfocándose (blur → nítido con un desplazamiento corto); nada rebota. Cierra con el logo sobre el color de la marca.

Dos modos (elige según lo que pida el usuario o el material):
- **A. Voz en off de marca** (modelo: R01 GatesFX). 25–35 s, 75–100 palabras dichas rápido (165–220 palabras/min), primera palabra en el frame 0. Pregunta o dolor → la marca responde → tres beneficios en paralelo con un dato cada uno → número grande → 'no es X, es Y' → marca.
- **B. Solo música** (modelo: R05 iPhone 16e, R06 Apple Music). 7–35 s. El texto en pantalla ES el guion: objeto o 'This is' → titular de 2–6 palabras → 3–6 features de 1–3 palabras con punto final, cada una con su pantalla → remate ('Private. Secure. Period.') → logo.

## 2. Sistema de texto (no hay subtítulos de karaoke)
- **La frase chica centrada** (cat. 01): de cada frase dicha se muestra solo la parte que importa, 1–2 líneas, máximo ~6 palabras, **~38–44 px** en 1080 (una línea completa ≈ 65% del ancho), centrada al **49–51% de la altura**. Se reemplaza entera por la siguiente (0.8–2 s cada una). Regla de recorte: quedan el sustantivo y la promesa, se van los conectores ('More power with up to 1 to 1,000 leverage…' → 'More **power**' + pill '1:1000').
- **Una palabra clave por pantalla** en el acento: azul **#1454E7** sobre claro, **#3454ED** sobre navy; la palabra de negación ('isn't', 'no', 'sin') en rojo **#CF001C**. Mismo peso que la frase (o uno más), nunca otra familia.
- **Jerarquía chica-grande** (r03, r01 cierre): la palabra que vende ~2–2.5× la frase ('They give you / **The funds** / you focus on / **trading**'; '**upgrade** / the way you trade' con 'upgrade' ~150 px).
- **Feature Apple** (cat. 03/04, modo B): SF Pro Display Medium ~100 px, alineada a la izquierda con margen del 9%, 2–3 líneas, interlineado ~1, punto final siempre ('Find photos.'), bloque entre 35% y 62% de la altura; ícono degradado naranja-rojo de ~80 px arriba a la izquierda.
- **Familias**: una sola sans por video. Poppins SemiBold/Bold para marcas fintech/SaaS (claras y redondas); SF Pro Display (o Inter) para Apple/apps; grotesca apretada (SF Pro/Helvetica con tracking −3 a −5%) para titulares de noticia. Sin mayúsculas sostenidas, sin sombra. Itálica pesada solo en el sub-estilo 'creador' (R19–R20).
- El gancho sí se escribe casi completo y entra palabra por palabra.

## 3. Gancho (0–3 s)
Sin intro ni logo antes: la frase (o el objeto) está desde el frame 0.
- **Pregunta del público → la marca responde** (R01): 'Why do traders choose **GatesFX**?' palabra por palabra sobre el degradado etéreo, el logo de vidrio con '?' 3D flotando, y 'Because we **give them more.**' con un '+' de vidrio detrás.
- **Seamos honestos + dolor** (R02): 'Let's be honest' a pantalla completa (cat. 04) y el dolor en una frase larga que sale con barrido de motion blur hacia el mundo oscuro.
- **¿Y si…? + número grande** (R03): orbe-avatar con ecualizador + tarjeta glass 'Balance $100,000'.
- **Dato de noticia** (R04): titular de 2 líneas en grotesca apretada + gráfico con curva que se dibuja.
- **Presentación muda** (modo B): objeto 3D que gira o se arma (R07 líquido verde, R17 cámara SONY, R21 logo de puntos), o 'This is' blanco sobre negro (R06), y el titular a los ~2 s.

## 4. Tipos de escena (el anuncio alterna entre ellos)
| Tipo | Cuando el guion… | Receta (kit) |
|---|---|---|
| **A. Frase sola** (01) | dice la idea o la conecta | `Phrase` sobre `EtherealBg` / `NightBg`. Frase chica centrada, clave en azul, palabras escalonadas cada ~3 f. |
| **B. Tarjeta de fondo** (04) | gancho de dolor, giro, promesa | Fondo trabajado a pantalla completa (degradado con mancha que respira, navy con curvas, eclipse cian, negro/blanco Apple) + una frase. Eyebrow chico + nombre grande ('We're a / **Regulated Broker**'). |
| **C. Frase + objeto** (03, 06) | nombra la marca, una promesa o un sustantivo | `GlassObject` (logo, '+', moneda, tarjeta, wallet) al 35–55% del ancho, centrado al 45–55%, con la frase arriba o abajo. Un objeto por pantalla. |
| **D. Pills / chips** (07) | lista ventajas, ratios, opciones, dolores | `PillRow` (activa saturada #1454E7, inactivas #729CFA), `Pill selected` (borde punteado tipo Figma), `PillStack` (vidrio cian apiladas con profundidad), `ChipStack` (pastel). Las ventajas se dicen como si fueran botones. |
| **E. iPhone + UI** (08) | nombra una función de la app | `Phone` al 60–70% del ancho, inclinado 10–25°, flotando; zoom de cámara a la parte de la UI que se nombra; titular bold arriba (8–20% de la altura) opcional. Es la categoría más usada. Usa la UI real del producto (capturas o grabación) siempre que exista. |
| **F. Número** (09) | dice un %, precio, cifra | `Counter` (frase chica arriba + número 130–180 px en el acento, con `echo`), `ProgressRing` en tarjeta glass, precio bajo el logo. El número siempre junto a un objeto (regalo, tarjeta, anillo, escudo). |
| **G. Diagrama** (10) | explica el proceso de la oferta | `NodeFlow`: tarjetas blancas (Poppins Medium gris #6B7280) unidas por línea azul que se dibuja, inclinadas en 3D, y la cámara viaja por el camino. Variantes: gráfico de velas o curva en tarjeta glass sobre navy. |
| **H. Cursor / tap** (11) | 'toca', 'pide', 'busca', pasos de tutorial | `Cursor` (mano o flecha de macOS) con trayectoria curva + `TapRipple`; cada clic en una sílaba fuerte. |
| **I. B-roll de producto** (02) | modo B, demo real | Mano real con iPhone sobre gris liso, macro de producto; el b-roll muestra la función que se nombra en ese instante. Push-in lento, planos de 1.5–4 s. |
| **J. End card** (12) | últimos 1–2.5 s | `EndCard`: logo/nombre centrado al ~50% sobre el color de marca plano (o blanco/negro puros), tagline o URL a ~1/3 del tamaño, entra blur → foco con barrido de luz. La marca es el CTA. |

Esqueleto del modo A (detalle en `references/estructura.md`): gancho (0–3 s) → problema o promesa (3–8 s) → giro a la marca (8–12 s) → tres beneficios en paralelo (12–25 s, el tramo más denso, un cambio cada 1–2 s) → prueba / número grande → contraste 'no es X, es Y' → marca + CTA.

## 5. Colocación contra el guion
- **Regla del sustantivo:** cada objeto, pill, número o pantalla entra en el onset de la palabra que lo nombra (1–2 f antes) y se va cuando entra el siguiente. Una familia de objetos a la vez.
- **Los datos no se escriben en la frase: se vuelven objeto.** '1 to 1,000' → pill '1:1000'; '100% deposit bonus' → contador; 'MT5 and TradeLocker' → iPhone con la app.
- Listas de tres → tres pills/chips escalonadas una por ítem dicho.
- Mundos: el claro (degradado etéreo) es la base de las marcas fintech; el oscuro (navy/eclipse) marca el dolor y la seriedad ('regulated'); el color plano de marca solo al cierre. No pongas dos escenas oscuras seguidas sin necesidad, y no cambies de mundo dentro de una misma idea.
- Algo cambia al menos cada ~2.5 s (1–2 s en los beneficios). Los movimientos grandes (flip 3D de palabras, letras verticales gigantes, 'Big' que escala fuera de cuadro, explosión de emojis) se reservan para **un momento por video**.
- Modo B: una feature cada 2–4 s; cortes al beat de la música (R06 llega a cortes de ~0.7 s).

## 6. Lógica de animación (se enfoca, nunca rebota)
A 30 fps (detalle en `references/animation-timings.md`):
- Palabras: caen desde ~60 px arriba con blur 10→0 en 4–5 f, escalonadas ~3 f. Frases que 'aterrizan': 1.28→1 y −3°→0 en ~7 f.
- Entradas generales: opacity 0→1, blur ~20–40 px → 0, desplazamiento 30–60 px, 0.2–0.35 s, ease-out fuerte (0.16,1,0.3,1).
- Salidas: blur + fade en ~5 f; o la frase se encoge a ~30% en ~12 f; o barrido horizontal con motion blur en ~3 f antes de cambiar de mundo.
- Apple: la línea entra gris #A1A1A6 y se oscurece a #030305 en ~4–8 f; el ícono llega ~6 f después del texto.
- Pills: deslizan ~40 px con blur en ~9 f; la seleccionada se 'enciende' (color o borde punteado) ~0.2 s después.
- Contadores: sube en ~7–30 f (según el tamaño del salto) con ease-out y frena en la cifra dicha; eco desenfocado de ~14 f al llegar.
- Subrayado de garabato: se dibuja en ~9 f justo después de la palabra clave.
- Objetos de vidrio: entran con blur subiendo ~50 px en ~14 f; luego giran lento (~15–30°/s) y flotan ±10 px. iPhone: entra desde abajo ~120 px con blur en ~16 f, flota y rota lento; zoom de cámara ease-in-out en ~18 f.
- Cursor: tramos curvos de 12–18 f, ease-in-out; clic = el cursor baja a 0.85 en 2 f y vuelve; onda de ~14 f.
- Transiciones (~0.25–0.5 s): barrido de luz diagonal, blur de paso (sale 0→30 px, entra 30→0), zoom con blur hacia el objeto siguiente, escaneo de luz. La transición lleva la mirada al objeto del plano que llega.
- Nunca: scale pop, rebote, elástico, transiciones de plantilla (cubos, páginas), sombras de texto, emojis planos, stickers.

## 7. Tokens
```
fuentes  fintech  Poppins 500/600/700 (Google Fonts)
         apple    SF Pro Display 500/600/700 si está instalada; Inter como sustituto (Google Fonts)
         UI       SF Pro Text / Inter 500–600 dentro del teléfono y tarjetas
texto    negro #000409 (fintech) · #030305 (Apple) · blanco #FFFFFF sobre oscuro · gris de entrada #A1A1A6
acento   azul #1454E7 (claro) · #3454ED (navy) · negación #CF001C
etéreo   #EDF4FE arriba → #C1D5FC abajo, mancha #234FCC / #5773BC difuminada en una esquina, que respira
noche    #06101D–#0B111C con curvas de luz #163D74 → #2F6BFF · eclipse: negro + arcos #FEFFFF con halo #498EBD
apple    #F5F5F7 · #FFFFFF · #000000 · degradado 'Intelligence' #2F7BF6 → #A050E8 → #F0405A
vidrio   azul #4F76C9 con borde blanco brillante y glow · cian #4AB9EF · oscuro #2E2E33 borde blanco 20%
pills    activa #1454E7 · inactiva #729CFA · verde CTA #34DB91 · amarillo #F5991B
números  azul #294AB5–#3454ED · verde #4ADE80 con glow · anillo naranja #F47E30 (creador)
marca    color plano a pantalla completa solo al cierre (ej.: #175232, #AD001D, #4A00B4, #1B26F4)
tamaños  frase 38–44 · eyebrow ~22 · nombre 55 · hero 85–150 · Apple 100 · número 130–180
         pill 30–40 texto, 200–320 × 60–80, héroe 600–900 de ancho · teléfono 60–70% ancho
         objeto 35–55% ancho · logo 28–45% ancho al 47–52% de alto · cursor 45–60
```

## 8. Flujo cuando el usuario pide este estilo
1. **Modo y guion.** ¿Voz en off (A) o solo música (B)? Si hay que escribir el guion, sigue `references/estructura.md` (o SCRIPT CREATOR con este estilo). Para marcas del usuario, respeta su voz (tú/vos/usted) y sus claims permitidos.
2. **Transcripción** (modo A). Palabras con timestamps al milisegundo (el `scripts/transcribe.mjs` del plugin minimal-viral o el del proyecto, `--model large-v3-turbo`, `--language es`). La VO es rápida y continua: corta silencios dejando ~30 ms dentro de las frases y ~200 ms de cola tras un punto. Guarda `out/<slug>/words.json` y un `transcript.md`; marca palabras dudosas.
3. **Recorte a pantalla.** Para cada frase: qué parte se muestra (≤6 palabras), cuál es la palabra clave (azul) y si hay negación (rojo).
4. **Pasada de sustantivos.** Lista cada beneficio, dato, función, plataforma y paso → asígnale un objeto (pill, contador, iPhone + UI, diagrama, objeto de vidrio, cursor). Anota qué assets reales hacen falta (capturas o grabaciones de la app, logo en vector, color de marca exacto, precio) y qué se construye en código.
5. **Plan de escenas.** Asigna un tipo (§4) por frase con §5. Planea los mundos de fondo, el único momento 'grande', las transiciones y el end card.
6. **Página de planificación** (antes de construir, salvo que pidan ir directo). Publica una página HTML: el guion con tiempos a la derecha y el diseño recomendado por escena a la izquierda, cada uno citando un reel y segundo de referencia con un **extracto de video** en loop (2–4 s, 360 px h264, mudo) cortado de `Apple Look Viral References/NN.mp4` si el proyecto lo tiene (si no, la descripción del reel + segundo). Cada escena con botones Construir / Simplificar / Saltar, caja de notas y un botón "Copiar mis decisiones". Arriba, las preguntas abiertas (assets, color de marca, precio, música).
7. **Decisiones.** Guarda las elecciones en `out/<slug>/decisions.md`. Construye todo lo que no dependa de un asset faltante y pide solo lo que falte.
8. **Construir** en Remotion (`src/reels/<slug>/Reel.tsx`), 1080×1920 @ 30 fps, con `src/reels/apple-look-viral-kit/alv.tsx`. Para una marca, cambia el acento y el color del cierre por los de la marca, pero mantén el sistema (frase chica, una palabra en acento, vidrio, enfoque con blur). Grabaciones de pantalla en `public/screen-recordings/`.
9. **Verificar** con stills en cada cambio de escena y en el primer y último frame de cada objeto: que nada tape la frase, zona segura (y 250–1480 para texto), que cada objeto caiga en su sustantivo y que la pantalla tenga aire.
10. **Render y export.** Normaliza a −14 LUFS / −1.5 dBTP a 48 kHz, exporta plano a `EXPORTS/` con título descriptivo y conserva versiones anteriores como `… v2`.

## 9. Mejorar esta skill (compartida con toda la agencia)
Si la skill se publica en el repo privado `prodbydeka/agencia-skills` (plugin `apple-look-viral`), todos reciben las mejoras desde ahí.

**Cuándo ofrecerlo:** al terminar un reel, o si el usuario lo pide, cuando en la sesión corrigió o agregó algo sobre *el estilo en sí* que debería valer para todos los reels futuros (un timing, un tamaño, un color, una regla de colocación, un tipo de escena nuevo, un error a evitar). No para elecciones de una marca, pedidos puntuales de un cliente o gustos que contradicen `references/figma-board.md`. Pregunta una vez: "¿Quieres que lo proponga como mejora de la skill para toda la agencia?" Solo sigue con un sí claro.

**Cómo proponerlo (nunca editar `main` directo):**
1. `gh auth status` (el usuario debe estar logueado y con acceso; si falta `gh`: `brew install gh` y `gh auth login --web`).
2. Clona en una carpeta temporal: `gh repo clone prodbydeka/agencia-skills <tmp>/agencia-skills`. Nunca edites la copia instalada en `~/.claude/plugins/`.
3. Crea una rama `propuesta/<tema-corto>`.
4. Edita solo archivos bajo `plugins/apple-look-viral/skills/apple-look-viral/`, el cambio más chico que capture la lección, en el mismo tono y sección. No subas la versión de `plugin.json`.
5. Commit, push y `gh pr create --base main`. La descripción, en español: qué cambió, por qué (qué salió mal o mejor, en qué reel, con tiempos) y quién lo propuso.
6. Pasa el link del PR al usuario y dile que el dueño (prodbydeka) lo revisa; llega a todos cuando se mergea.

**Si el usuario es el dueño (`gh api user --jq .login` es `prodbydeka`):** igual usa un PR salvo que diga de pushear directo a `main`; al mergear, sube `version` en `plugins/apple-look-viral/.claude-plugin/plugin.json`.
