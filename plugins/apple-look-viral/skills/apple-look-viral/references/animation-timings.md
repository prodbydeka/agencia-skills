# Timings de animación medidos (tiras a 30 fps)

Medido recorriendo las copias 1080p a 30 fps (`ffmpeg -ss T -t 0.8 -vf fps=30,scale=180:-1,tile=12x2`). f = frames a 30 fps. Los reels son `Apple Look Viral References/NN.mp4` del proyecto `apple-look-viral-2`. El helper del kit que lo recrea va en la última columna.

| Movimiento | Referencia | Medido | Sensación | Recrear (kit `alv.tsx`) |
|---|---|---|---|---|
| Frase del gancho palabra por palabra | R01 0.0–0.8 'Why do traders choose' | cada palabra cae desde ~60 px más arriba y se asienta en su línea en ~4 f; la siguiente empieza ~3 f después ('Why' f1, 'do' f4, 'traders' f7, 'choose' f10). Mientras entran, las palabras quedan a alturas distintas (escalera) y se alinean al final. La frase queda chica (~40 px) centrada | ligera, rápida, 'se enfoca' | `Phrase` con `at` cada 3 f (opacity + blur 10→0 + translateY −60→0 en 5 f, outExpo) |
| Frase que se asienta | R01 3.4–4.0 'More power' | entra ~1.3× más grande e inclinada −3° y se asienta a 1× y 0° en ~6 f; luego queda quieta ~6 f | aterrizaje suave | `Phrase settle` (1.28→1, −3°→0, 7 f) |
| Texto → pill (morph) | R01 3.8–4.2 | la pill azul nace sobre 'power' desde ancho 0 y crece en ~8 f tapando la palabra; al mismo tiempo aparecen pills chicas de ratios arriba, que llegan deslizando ~10 f | la palabra se vuelve UI | `Pill` / `PillRow` con `at` justo después de la frase (focusIn dx −40, 9 f) |
| Contador | R01 9.0–9.3 '81% → 100%' | sube ~3 puntos por frame, 81→100 en ~7 f, ease-out; al llegar, la etiqueta 'Deposit Bonus' aparece | rápido y seco | `Counter dur=8` |
| Eco del número | R01 9.3–9.8 | al llegar a la cifra aparece un duplicado más grande (~1.25×), desplazado ~40 px a la derecha, blur ~8 px, 40% de opacidad, que converge al número en ~14 f y desaparece | vibración de impacto | `Counter echo` |
| Subrayado de garabato | R01 27.4–28.2 | el garabato azul (zigzag de 3 tramos, ~3 px) ya está dibujado cuando la frase llega; se dibujó en ~9 f justo después de la palabra clave y se queda quieto hasta el corte | marca a mano | `Scribble len=9` |
| Salida que encoge | R01 31.0–31.4 'This isn't just another broker.' | la frase entera se encoge a ~30% en ~12 f (ease-in) y desaparece en los últimos 3 f; el fondo sigue | se va hacia el fondo | `Phrase exit="shrink"` |
| Entrada tras la salida | R01 31.4–31.8 'This is the future' | la frase nueva entra palabra por palabra cada ~3 f, cada palabra desde blur fuerte (~12 px) y ~40 px de desfase vertical; la clave 'future' en azul y algo más arriba hasta asentarse | se enfoca | `Phrase` (at cada 3 f, `k: "key"`) |
| Barrido con motion blur | R02 6.8–7.0 'just to move their money' | la frase se estira en horizontal con motion blur hacia la derecha en ~3 f y en el corte entra el mundo oscuro | empujón | `Phrase exit="smear"` (feGaussianBlur sólo en X) |
| Pill de vidrio que entra | R02 7.0–7.6 'Uncertainty' | entra desde el borde izquierdo deslizando ~300 px con blur en ~10 f, ease-out fuerte, y queda con un brillo cian en el borde derecho | vidrio | `PillStack` / `Pill kind="glass"` |
| Feature Apple | R05 3.6–4.4 'Find photos.' | corte seco del b-roll a #F5F5F7; 'Find' aparece en gris claro y se oscurece a negro en ~4 f, 'photos.' sigue ~3 f después con el mismo paso gris→negro; el ícono (lupa naranja) aparece **después** del texto, ~6–7 f más tarde, con fade de ~5 f | sobrio, keynote | `AppleFeature` (gap 4 f, ícono at+6) |
| Tap con onda | R12 1.6–2.4 'Posted!' | al clic, un anillo blanco sale de ~1.3× el botón y crece a ~2.5× en ~14 f mientras se desvanece; el botón se agranda un poco (~1.2×) y el cursor de mano se queda encima | respuesta de UI | `TapRipple` + `Cursor clickAt` |
| Cursor | R09 1.0, R14 5.5–6.0, R18 6.0 | trayectoria curva con ease-in-out, ~0.4–0.6 s por desplazamiento; se detiene 3–5 f antes del clic; el clic cae en la sílaba fuerte del VO | guía la mirada | `Cursor path` (12–18 f por tramo) |
| Objeto de vidrio 3D | R01 1.5, R02 5.0/16.0, R03 0.5 | entra con blur y sube ~50 px en ~14 f; después gira lento en Y (~15–30°/s, ida y vuelta) y flota ±10 px | producto de estudio | `GlassObject` |
| Logo que se arma | R01 34.0–35.0, R21 0.5–2.0 | piezas que convergen en ~0.6–1 s con ease-out; el logo queda quieto ~1 s al final | firma | `EndCard` (blur 40→0 en 14 f + `LightSweep`) |
| Barrido de luz | R02 7.0 / 13.0 | franja de luz diagonal (~22°) que cruza la pantalla en ~10–14 f y termina donde aparece el objeto siguiente | transición limpia | `LightSweep` |
| Cambio de escena con blur | R02 11.5, R09 2.0 | la escena sale con blur creciente (~4–6 f) y la siguiente enfoca desde blur en ~5–6 f; casi nunca un corte seco entre ideas | se transforma, no corta | `blurPass(frame, cut)` sobre un `backdropFilter` |

## Estadísticas de ritmo (`pacing.json`)
- Media del set: 20.9 s, 100 palabras/min (muchos reels sin voz), **22.7 cambios visuales/min** contra **11.7 cortes duros/min**: la escena se transforma en vez de cortar.
- Reels con voz en off de marca (R01–R04, R14, R19, R20): 165–223 palabras/min; primera palabra a 0.0–0.16 s.
- R01 (modelo): 35.5 s, 18.6 cambios/min y **un solo corte duro** (en 33.2 s, al logo).
- Reels solo música más densos: R05 iPhone 16e 45 cambios/min (una feature cada ~2–3 s), R06 Apple Music 72 cambios/min (cortes al beat).
