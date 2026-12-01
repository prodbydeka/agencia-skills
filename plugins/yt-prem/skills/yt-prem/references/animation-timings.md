# Timings medidos (30 fps)

Medido sobre el mejor video de referencia (https://www.youtube.com/watch?v=wLm_nFjWWZ8) con tiras de 30 fps (`ffmpeg -vf fps=30,…,tile=12x6`), en cuatro entradas de título (4 s "WITH", 2:46 "午饭 → LUNCH", 7:09 "SHANGHAI CENTRE", 11:32 "CENTRAL"). f = frames a 30 fps.

| Movimiento | Referencia | Medido | Recrear |
|---|---|---|---|
| Entrada de título amarillo | todas | **aparece de golpe en el primer frame del plano nuevo**: sin fade, sin blur, sin escala. El borde de la letra es apenas suave (~1 px) | render condicional desde el frame del corte; `filter: blur(0.6px)` |
| Light leak + flash antes del título | 7:09 "SHANGHAI CENTRE" | leak naranja cálido que crece 4 f → flash blanco/lila 4 f (el título ya se ve fantasma dentro del flash) → corte al plano nuevo con el título | `LeakFlash at={corte}` |
| Solo flash | 2:46, 11:32 | flash blanco 4 f → corte con el título | `LeakFlash leak={false}` |
| Corte seco | 0:04 "WITH" | sin transición: el título entra con el corte | nada |
| Duración del título | todas | 1.5–3 s; puede seguir sobre el plano siguiente si hay un corte dentro (午饭 cruzó un corte) | Sequence de 45–90 f |
| Traducción en el corte | 2:46 | '午饭' (0.75 s) → corte → 'LUNCH' (0.8 s) en el mismo lugar: primero el idioma local, luego el inglés | dos Sequences seguidas |
| Palabra por palabra | intros ('IN' → 'IN BALI', 'BACK' / 'IN' / 'HONG KONG') | **una palabra por plano**: la siguiente entra en el corte siguiente (~1–2.5 s por palabra), las anteriores se quedan | un Sequence por plano |
| Salida del título | todas | desaparece de golpe en un corte | fin de Sequence |
| Subtítulos | todos | entran y salen con el habla, frase por frase, corte duro | `<Subtitle>` por frase con los tiempos de whisper |

## Ritmo (pacing.json, 29 videos)
- Duración promedio 27 min (11–67). ~4.500 palabras, ~166 palabras/min.
- ~15 cambios visuales por minuto (uno cada ~4 s). La detección de cortes de ffmpeg da ~3/min porque muchos cambios son movimientos de cámara: no usar ese dato como ritmo.
- A-roll sentado: planos de 15–30 s. Bloques del día: planos de 2–6 s.
- Títulos amarillos: en días cargados ~1–2 por minuto (cada bloque abre con su hora).
