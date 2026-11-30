# agencia-skills

Skills de Claude Code de la agencia.

## Instalar (una vez)

En Claude Code:

```
/plugin marketplace add prodbydeka/agencia-skills
/plugin install minimal-viral@agencia-skills
/plugin install ig-viral@agencia-skills
```

Luego en `/plugin` → Marketplaces → agencia-skills, activa **auto-update**.

## Skills incluidas

| Plugin | Estilo | Cómo pedirlo |
|---|---|---|
| `minimal-viral` | Premium minimalista estilo Arthur Brooks: palabra protagonista, un solo azul, tarjetas con textura | "edítalo en minimal viral" |
| `ig-viral` | Dinámico estilo @josephswork: captions karaoke Creato + Garamond, tarjetas de UI, paneles split, diagramas, contadores, CTA con comentario | "edítalo en estilo IG viral" |

La primera vez que uses `ig-viral` en un proyecto, Claude copia el kit de Remotion y la fuente Creato Display al proyecto. Apple Garamond no se incluye por licencia: si la tienes instalada se usa, si no, el kit usa EB Garamond.

## Actualizar a mano

```
/plugin marketplace update agencia-skills
```

## Proponer mejoras

Nadie edita `main` directamente. Si al hacer un video descubres algo que debería aplicar a todos, pídele a Claude: "propón esta mejora a la skill". Claude abre un pull request y prodbydeka lo revisa y aprueba. Al aprobarse, se sube la versión y a todos les llega con el auto-update.
