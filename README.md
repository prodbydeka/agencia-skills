# agencia-skills

Skills de Claude Code de la agencia.

## Instalar (una vez)

En Claude Code:

```
/plugin marketplace add prodbydeka/agencia-skills
/plugin install minimal-viral@agencia-skills
/plugin install ig-viral@agencia-skills
/plugin install skill-creator@agencia-skills
/plugin install animated-viral@agencia-skills
/plugin install yt-prem@agencia-skills
/plugin install apple-look-viral@agencia-skills
```

Luego en `/plugin` → Marketplaces → agencia-skills, activa **auto-update**.

## Skills incluidas

| Plugin | Estilo | Cómo pedirlo |
|---|---|---|
| `minimal-viral` | Premium minimalista estilo Arthur Brooks: palabra protagonista, un solo azul, tarjetas con textura | "edítalo en minimal viral" |
| `ig-viral` | Dinámico estilo @josephswork: captions karaoke Creato + Garamond, tarjetas de UI, paneles split, diagramas, contadores, CTA con comentario | "edítalo en estilo IG viral" |
| `skill-creator` | App local SKILL CREATOR: entrena un estilo nuevo desde un creador de referencia (IG, TikTok o YouTube) o desde tu propio material, crea guiones con SCRIPT CREATOR y edita brutos con EDITOR | "instala SKILL CREATOR" / "abre SKILL CREATOR" |
| `animated-viral` | Historias animadas estilo @uncristianoinquieto: escenas dibujadas en código con luz y cámara continua, voz en off latinoamericana (ElevenLabs), captions con caja de selección, badges, sellos, mapas | "haz un reel Animated Viral sobre…" |
| `yt-prem` | Vlogs largos de YouTube en 16:9 estilo Daniel Dalen: subtítulos en minúscula con caja negra, títulos amarillos ultra condensados para hora y lugar, nombre partido en el cold open, ventana redondeada, light leak + flash | "edítalo en estilo YT PREM" |
| `apple-look-viral` | Anuncios de producto estilo keynote de Apple, sin persona a cámara: frase chica centrada con la palabra clave en azul, fondos etéreos y navy, vidrio 3D, iPhones con UI real, pills, contadores con eco, cursor y end card con logo | "edítalo en estilo Apple look viral" |

La primera vez que uses `ig-viral` en un proyecto, Claude copia el kit de Remotion y la fuente Creato Display al proyecto. Apple Garamond no se incluye por licencia: si la tienes instalada se usa, si no, el kit usa EB Garamond.

Las referencias de `apple-look-viral` (videos y screenshots, ~340 MB) no vienen con el plugin: pídele a Marlon la carpeta `apple-look-viral-2` (la envía por Blip) y ponla en `skill-creator/projects/apple-look-viral-2/` de tu proyecto. Sin ella, la skill funciona con las notas.

La primera vez que uses `animated-viral`, Claude copia el motor de dibujo y el kit al proyecto (fuente Figtree, de Google Fonts). Para la voz cada persona necesita su propia cuenta de ElevenLabs y una clave guardada en `.env.local` del proyecto: la guía paso a paso está en `plugins/animated-viral/skills/animated-viral/references/elevenlabs.md`.

La primera vez que uses `yt-prem`, Claude copia el kit de Remotion al proyecto. Todas sus fuentes son de Google Fonts (Anton, Montserrat, Noto Sans SC, Noto Serif). Los videos y screenshots de referencia no se incluyen: están en el FigJam YT PREM.

## SKILL CREATOR

Cada quien corre su propia copia en su Mac (http://localhost:5190) y su propio Claude Code hace los pasos de IA: no hay que pagar API ni publicar nada. La primera vez, abre Claude Code en tu proyecto de videos y pídele **"instala SKILL CREATOR"**: copia la app a `skill-creator/`, revisa qué herramientas te faltan (Python con Pillow y yt-dlp, ffmpeg, Node, whisper.cpp) y te ayuda a instalarlas. Después, cuando la app diga "Turno de Claude", copia el prompt y pégalo en tu Claude Code.

Tus proyectos, videos y guiones se quedan en tu Mac. Lo que se comparte con la agencia son las skills terminadas (como nuevo plugin, por pull request).

## Actualizar a mano

```
/plugin marketplace update agencia-skills
```

## Proponer mejoras

Nadie edita `main` directamente. Si al hacer un video descubres algo que debería aplicar a todos, pídele a Claude: "propón esta mejora a la skill". Claude abre un pull request y prodbydeka lo revisa y aprueba. Al aprobarse, se sube la versión y a todos les llega con el auto-update.
