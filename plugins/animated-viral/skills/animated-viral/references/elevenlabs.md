# ElevenLabs: la voz de los reels (guía para el equipo)

Animated Viral no lleva persona a cámara: la voz en off es la mitad del video. Por eso se hace con ElevenLabs (voces naturales en español latino). Cada persona de la agencia usa **su propia cuenta**.

## 1. Crear la cuenta (una vez)
1. Entra a https://elevenlabs.io y crea una cuenta.
2. Elige el plan según para qué son los videos:
   - **Gratis:** funciona igual con la API. Pide mencionar a ElevenLabs (p. ej. «Voz: elevenlabs.io» en la descripción del post) y no incluye licencia comercial. Sirve para contenido propio que no vende nada.
   - **Starter o superior:** incluye licencia comercial. Úsalo cuando el video promociona una marca, un producto o un servicio, **aunque no te paguen por hacerlo**: lo que cuenta es para qué se usa el video.
   - Los términos pueden cambiar: revisa la página de precios de ElevenLabs al crear la cuenta.

## 2. Crear la clave para Claude (una vez)
1. En ElevenLabs: **Developers → API Keys → Create API Key**. Nombre: `Claude reels`.
2. Permisos mínimos: **Text to Speech** (obligatorio) y **Voices: Read** (recomendado, así Claude puede ver tu lista de voces). Lo demás, apagado.
3. Copia la clave **una sola vez** y pégala en un archivo llamado `.env.local` en la carpeta del proyecto de videos (la que tiene `package.json`), con esta línea:
   ```
   ELEVENLABS_API_KEY=pega_aqui_tu_clave
   ```
   Si el archivo ya existe, agrega la línea al final.
4. Asegúrate de que `.env.local` está en el `.gitignore` del proyecto (Claude lo revisa).
5. **Nunca pegues la clave en el chat de Claude**, ni en un mensaje, ni en un documento compartido. Si se filtra, bórrala en ElevenLabs y crea otra.

Claude nunca pide la clave: el script `scripts/tts.mjs` la lee solo desde `.env.local`.

## 3. Elegir la voz (una vez por marca)
1. En ElevenLabs: **Voces → Explorar**, filtra por idioma **Español** y escucha voces latinoamericanas (mujer u hombre según la marca).
2. En la voz que te guste: **⋯ → Añadir a Mis Voces**, y luego **⋯ → Copiar ID de voz** (un código de ~20 letras y números).
3. Pásale ese ID a Claude en el chat (el ID no es secreto). Claude lo guarda en `out/<marca>/brand.md` para los siguientes videos.
4. Si la voz suena muy lenta o muy rápida, Claude puede ajustar la velocidad (0,9–1,15) en la siguiente toma. Nunca se acelera el audio después: suena peor.

## 4. Cuántos videos alcanzan
ElevenLabs cobra **1 crédito por letra** del guion con los modelos de calidad (Multilingual v2, v3). Los modelos Flash/Turbo cuestan 0,5 y sirven para borradores.

| Video | Letras aprox. | Créditos por toma |
|---|---|---|
| Reel Animated Viral típico (65–80 s, ~200 palabras) | 1.200–1.500 | 1.200–1.500 |
| Reel corto (30 s) | ~500 | ~500 |

Con 40.000 créditos al mes: unas **25–30 tomas** de reel completo, o sea **12–15 reels** si cada uno necesita una toma de repetición. Con 100.000: ~35 reels.

Para gastar menos:
- Se aprueba el guion **antes** de generar la voz (la skill lo exige).
- Una sola toma por video: el reel se sincroniza solo con las palabras, no hace falta grabar por partes.
- Si una frase suena rara, se cambia esa frase y se rehace la toma una vez, no cinco.
- Claude dice cuántos créditos usó cada toma.

## 5. Problemas comunes
| Mensaje | Qué hacer |
|---|---|
| `401` / "missing the permission" | La clave no tiene el permiso **Text to Speech** (o **Voices: Read** para listar). Edítala en Developers → API Keys. |
| "quota" / "credits" | Se acabaron los créditos del mes: espera la renovación o sube de plan. |
| La voz no se encuentra | Añade la voz a **Mis Voces** con la misma cuenta de la clave. |
| Sin clave todavía | Claude puede hacer un borrador con las voces de México de macOS para medir tiempos, pero suena robótico: no es para publicar. |
