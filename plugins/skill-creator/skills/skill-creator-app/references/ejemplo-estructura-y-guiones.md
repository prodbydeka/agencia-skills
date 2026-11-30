# Olger Díaz: estructura viral + 3 guiones (ideas de Ramit Sethi)

Fuente del análisis: 19 reels de Arthur Brooks en `REFERENCES/` (los reels 8 y 21 de "adetres" quedan fuera por ser de otro estilo). Transcripciones palabra por palabra en `out/minimal-viral-refs/TRANSCRIPTS.md`.

---

## 1. Por qué funcionan los videos de Arthur Brooks

### El hook: la tesis completa en la primera frase
No hay saludo ni contexto previo. La primera frase ya es la conclusión, dicha como un hecho, en menos de 15 palabras. Se repiten 5 tipos de hook:

| Tipo | Ejemplo de Brooks | Mecanismo |
|---|---|---|
| **Paradoja** | "If you try to eliminate your unhappiness, you will eliminate your happiness." / "It's not to have more, it's to want less." | Dos ideas que parecen chocar. El cerebro necesita resolverlo. |
| **Creencia común → "eso está mal"** | "Most people assume happiness and unhappiness are opposites… But that's wrong." | Ataca algo que el espectador cree. Lo hace sentir que le falta información. |
| **Promesa total con número** | "Here's how you fix every marriage. You do four things." | Palabra absoluta ("every") + lista corta = el espectador se queda hasta el final de la lista. |
| **Consecuencia fuerte** | "People can literally get divorced because they don't know their eye-rolling is expressing hatred." | Un gesto pequeño con un costo enorme. |
| **Afirmación rotunda** | "Love is a decision and not a feeling." / "You need to be bored." | Corta, segura, casi provocadora. |

Patrones comunes en todos:
- Habla en **"tú"** desde la primera palabra.
- Usa **absolutos**: *every, never, the most important, literally*.
- **Repite el hook** en la segunda frase para fijarlo ("The most important teacher… is your suffering. The most important.").
- En la edición, el hook queda **fijo como título 2–4 s** con la palabra clave en el color de acento.

### El desarrollo: una pregunta, una prueba, un ejemplo concreto
1. **Bucle abierto con una pregunta corta**: "More what?", "Why?", "Give me an example.", "Now what does that mean?". Una sola pregunta, 2–3 palabras, que empuja al siguiente bloque.
2. **Autoridad rápida**: un estudio con año (PANAS, 1988), un experimento (Dan Gilbert y las descargas eléctricas), una parte del cerebro, o un nombre conocido (Aristóteles, Martin Luther King). Una por video basta.
3. **Lista numerada** cuando el tema lo permite (No.1 … No.5). Cada punto tiene el mismo molde de frase.
4. **Ráfagas paralelas** de 3 o más: "More power, more pleasure, more money, more honor…", "You want to cocoon? Don't cocoon. You want to isolate yourself? Don't isolate yourself."
5. **Un ejemplo concreto y un poco gracioso** que vuelve visual la idea: "I would fight a tiger for you", "nobody ever figured out what they were made of that week at the beach in Ibiza", el cirujano que entra en pánico.
6. **Metáfora que ordena la idea**: el dial, el bloque de jade frente al lienzo vacío, los "macronutrientes" de la felicidad, la rutina de gimnasio.
7. **Giro tranquilizador**: "Now don't panic. This is not a bad thing." Baja la tensión antes del cierre.

### El cierre: vuelve al hook convertido en frase citable
Terminan en una sola línea con **antítesis o estructura espejo**, casi nunca con un "sígueme":
- "You can't be happy, but you can be happier."
- "If we have a culture that tries to get rid of pain, you have a culture that gets rid of meaning."
- "You're not auditioning, you're discovering."
- "You need to chip away until you find the true you."

Esa última frase es la que la gente comparte y guarda. El final cierra el círculo con el hook.

### Ritmo y duración
- Reels de 28–110 s. Los más limpios rondan 40–55 s y 150–200 palabras en inglés.
- En español, para 30–45 s: **100–130 palabras**.
- Un corte o un elemento gráfico cada ~1.3–2 s; cada concepto tiene su "momento visual".

---

## 2. Estructura base para los guiones de Olger

```
HOOK (0–3 s)        Tesis en una frase. Paradoja o "creencia común → está mal".
                    Repetirla o rematarla en la frase 2.
                    -> Título fijo en pantalla con 1 palabra clave en azul.

BUCLE (3–6 s)       Una pregunta corta o "Te explico." que abre el desarrollo.

DESARROLLO (6–35 s) Lista numerada de 3 o un contraste A vs B.
                    + 1 dato o número concreto (contador en pantalla).
                    + 1 ejemplo personal o visual.
                    Frases paralelas, cortas, sin muletillas.

GIRO (35–40 s)      Una frase que reencuadra todo ("No gasté menos. Gasté distinto.").

CIERRE (40–45 s)    Vuelve al hook como frase citable con antítesis.
                    Sin CTA largo (opcional: palabra para comentar).
```

**Cómo se cruza con la edición minimal-viral (paleta Olger):**
- Hook → `hook-progress` + título serif (DM Serif Display) con la palabra clave en azul Olger `#4A8FC2`.
- Números y cifras → `stat-counter`.
- Palabra clave de cada bloque → `highlight-swipe` (caja azul que barre detrás de la palabra).
- Contrastes A vs B → `split-reveal`.
- Preguntas o citas dentro del guion → `typewriter` o `quote-card`.
- Evitar `card-stack` (marcado como "evitar" en el Brand Lab).
- Al escribir, marca la **palabra héroe** de cada frase: será el keyword grande del caption.

---

## 3. Guiones

> Notación: **negrita** = palabra héroe para el caption grande. `[VISUAL]` = momento gráfico sugerido. Las duraciones son estimadas a ritmo de habla natural.

### Guion 1: "Preguntas de $30,000" (~40 s, ~115 palabras)

**HOOK**
Tu café de tres dólares no te está haciendo **pobre**.
Tus **preguntas**, sí.
`[VISUAL] Título fijo: "Tu café no te está haciendo / pobre." con "pobre." en azul.`

**BUCLE**
¿Por qué?
La mayoría intenta ahorrar donde **menos** importa. El café. La suscripción. El delivery.
Esas son preguntas de **tres dólares**.
Las que de verdad importan valen **treinta mil**.
`[VISUAL] stat-counter $3 → $30,000.`

**DESARROLLO**
Número uno: ¿mis inversiones están en **automático**? Eso puede valer hasta doscientos cincuenta mil dólares en tu vida.
Número dos: ¿cuánto estoy pagando en **comisiones**? Ahí se te pueden ir más de cincuenta mil.
Número tres: ¿tengo un **plan** para salir de mis deudas? Otros cincuenta mil.
`[VISUAL] Tarjetas No.1 / No.2 / No.3, cada cifra con stat-counter. highlight-swipe en "automático", "comisiones", "plan".`

**GIRO**
Mientras tú te sientes culpable por un café, esas tres decisiones se están tomando **solas**.

**CIERRE**
Deja de cuidar los centavos. Empieza a cuidar las **decisiones**.
Haz preguntas de treinta mil, no de **tres**.
`[VISUAL] split-reveal: "$30,000" | "$3", el lado de $3 se apaga.`

Hooks alternativos:
- "El café no es tu problema. Nunca lo fue."
- "Estás ahorrando en el lugar equivocado. Y te está costando cientos de miles."

---

### Guion 2: "Gasta más, mucho más" (~40 s, ~120 palabras)

**HOOK**
Yo no quiero que gastes **menos**.
Quiero que gastes mucho **más**… en lo que amas.
`[VISUAL] Título fijo: "No gastes menos. / Gasta más." con "más." en azul.`

**BUCLE**
Te explico.
Nos enseñaron que ser bueno con el dinero es **recortar** todo. Parejo. Igual.
Y por eso nadie lo **aguanta**.

**DESARROLLO**
La idea es otra: gasta **sin culpa** en lo que te importa. Y recorta **sin piedad** en lo que no.
`[VISUAL] split-reveal: "SIN CULPA" | "SIN PIEDAD".`
Cuando fui a **Argentina** lo tuve clarísimo.
¿Comida? **Todo**. Los mejores restaurantes, el mejor asado.
¿Tours? Todos los que **quise**.
¿Lo demás? [Hotel sencillo. Cero compras. Nada que no me emocionara.]
`[VISUAL] b-roll Argentina (comida, tours). typewriter en las preguntas "¿Comida?" "¿Tours?" "¿Lo demás?".`

**GIRO**
No gasté menos. Gasté **distinto**.
`[VISUAL] highlight-swipe en "distinto".`

**CIERRE**
Escribe las dos o tres cosas que de verdad **amas**. Ahí pon tu dinero. Lo demás, recórtalo.
Una vida rica no es gastar poco en todo.
Es gastar mucho en lo que **amas**.

> Ajustar la línea entre corchetes a lo que Olger realmente no gastó en el viaje. Un detalle real y específico (ej.: "dormí en un hostal") funciona mejor que uno genérico.

Hooks alternativos:
- "Ahorrar en todo es la forma más rápida de rendirte con tu dinero."
- "En mi último viaje gasté más de lo normal. Y fue la mejor decisión financiera del año."

---

### Guion 3: "Por qué las parejas pelean por dinero" (~45 s, ~130 palabras)

**HOOK**
Las parejas no pelean por **dinero**.
Pelean porque nadie sabe quién **decide**.
`[VISUAL] Título fijo: "Las parejas no pelean por dinero. / Pelean por quién decide." con "decide." en azul.`

**BUCLE**
Así se arregla. **Tres** reglas.
`[VISUAL] hook-progress con 3 marcas.`

**DESARROLLO**
Número uno: ¿de **quién** es la decisión? Si uno maneja los viajes y el otro la casa, no todo necesita votación. A veces necesitas su **acuerdo**. A veces es solo **cortesía**. Y a veces, ni eso.
`[VISUAL] Tarjeta No.1. Tres niveles que aparecen uno por uno: Acuerdo / Cortesía / Nada.`

Número dos: conoce tus **números**. El dinero no se decide con sentimientos. Si tu pareja está dando vueltas, tienes derecho a decir: "Muéstrame los números. ¿Cómo lo estás pensando?" Eso corta el ciclo de sentirse **mal** sin saber por qué.
`[VISUAL] Tarjeta No.2. quote-card o typewriter con la frase entre comillas.`

Número tres: llévenlo a su **vida rica**. Pregúntense: ¿esto encaja en la vida que queremos? Si encaja y les alcanza, **háganlo**.
`[VISUAL] Tarjeta No.3. highlight-swipe en "vida rica".`

**CIERRE**
El problema nunca fue el **dinero**.
Fue no saber cómo **decidir**.

Hooks alternativos:
- "Si tú y tu pareja ven el dinero distinto, esto es para ustedes."
- "La pelea de dinero más común en pareja no es por cuánto se gasta."
