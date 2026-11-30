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
```

Luego en `/plugin` → Marketplaces → agencia-skills, activa **auto-update**.

## Skills incluidas

| Plugin | Estilo | Cómo pedirlo |
|---|---|---|
| `minimal-viral` | Premium minimalista estilo Arthur Brooks: palabra protagonista, un solo azul, tarjetas con textura | "edítalo en minimal viral" |
| `ig-viral` | Dinámico estilo @josephswork: captions karaoke Creato + Garamond, tarjetas de UI, paneles split, diagramas, contadores, CTA con comentario | "edítalo en estilo IG viral" |
| `skill-creator` | App local SKILL CREATOR: entrena un estilo nuevo desde un creador de referencia (IG, TikTok o YouTube) y crea guiones con SCRIPT CREATOR | "instala SKILL CREATOR" / "abre SKILL CREATOR" |
| `animated-viral` | Historias 100 % ilustradas estilo @uncristianoinquieto: un mundo vectorial por reel, voz en off latinoamericana, captions arriba con caja de selección, badges dorados, sellos, documentos, mapas y luz | "haz un reel Animated Viral sobre…" |

La primera vez que uses `ig-viral` en un proyecto, Claude copia el kit de Remotion y la fuente Creato Display al proyecto. Apple Garamond no se incluye por licencia: si la tienes instalada se usa, si no, el kit usa EB Garamond.

La primera vez que uses `animated-viral`, Claude copia su kit de Remotion al proyecto (usa Plus Jakarta Sans de Google Fonts). Para la voz final necesita una clave de ElevenLabs (`ELEVENLABS_API_KEY`) y una voz latinoamericana; sin clave usa las voces de México de macOS como borrador.

## SKILL CREATOR

Cada quien corre su propia copia en su Mac (http://localhost:5190) y su propio Claude Code hace los pasos de IA: no hay que pagar API ni publicar nada. La primera vez, abre Claude Code en tu proyecto de videos y pídele **"instala SKILL CREATOR"**: copia la app a `skill-creator/`, revisa qué herramientas te faltan (Python con Pillow y yt-dlp, ffmpeg, Node, whisper.cpp) y te ayuda a instalarlas. Después, cuando la app diga "Turno de Claude", copia el prompt y pégalo en tu Claude Code.

Tus proyectos, videos y guiones se quedan en tu Mac. Lo que se comparte con la agencia son las skills terminadas (como nuevo plugin, por pull request).

## Actualizar a mano

```
/plugin marketplace update agencia-skills
```

## Proponer mejoras

Nadie edita `main` directamente. Si al hacer un video descubres algo que debería aplicar a todos, pídele a Claude: "propón esta mejora a la skill". Claude abre un pull request y prodbydeka lo revisa y aprueba. Al aprobarse, se sube la versión y a todos les llega con el auto-update.
