# Guía rápida para crear un roast

Esta guía sirve para escribir las ocho slides de una persona sin tocar el diseño ni el funcionamiento de la web. La idea es reírse **con** la persona: usar anécdotas reales, exagerarlas un poco y rematar con cariño.

## Qué archivo editar

Para preparar el roast de Brais, abre `people/brais.js`. Cambia el contenido dentro de `window.WRAPPED_PERSON`; no hace falta tocar `app.js`, `styles.css` ni el selector `people/index.js`.

| Campo general | Dónde aparece |
| --- | --- |
| `name` | Nombre en la portada y en la historia. |
| `intro` | Frase breve de la pantalla de entrada. |
| `slides` | Las ocho diapositivas del roast. |

`closing` es el mensaje final: aparece en la última pantalla y en la postal. Mejor corto (menos de 120 caracteres). Para los chistes, céntrate en `intro`, `slides` y `closing`.

## La forma de una slide

```text
┌──────────────────────────────┐
│ EYEBROW · el tema             │  etiqueta pequeña
│                              │
│ BIG                          │  dato o frase enorme
│ Titular del roast            │  la broma principal
│ Una frase que la remata.     │  contexto y punchline
│ [gráfico opcional]            │  medidor, barras, anillo o ranking
└──────────────────────────────┘
```

| Campo | Qué poner | Truco fácil |
| --- | --- | --- |
| `eyebrow` | Categoría breve: `HÁBITO DEL AÑO`, `NUEVO HOBBY` | Como el título de una sección. |
| `big` | Una cifra, palabra o frase muy corta | Mejor que se lea de un vistazo. |
| `headline` | El titular de la broma | Una sola idea, directa. |
| `body` | El detalle y el remate | Una o dos frases cortas. |
| `tone` | Color de la slide | Elige `lime`, `pink`, `orange` o `blue`. |
| `visual` | Gráfico opcional | Úsalo si ayuda al chiste; si no, se puede quitar. |

## Antes de escribir

Pídele a quien conoce a la persona que te dé algunos recuerdos. No hace falta que sean grandes acontecimientos.

- Una frase que repite.
- Una manía, afición o compra reciente.
- Algo que hizo muchas veces este año.
- Una anécdota concreta que dé risa.
- Temas que hay que evitar.
- El nivel de caña que le hará gracia.

Una fórmula que suele funcionar:

> **Detalle real** + **exageración evidente** + **remate corto**

Ejemplo inventado: “Abrió una pestaña para buscar una receta. Tres días después tenía 46 pestañas y todavía no había cenado.”

Las estadísticas pueden ser inventadas si se entienden como parte del chiste. No presentes cifras falsas como datos reales.

## Ocho ideas para las ocho slides

Las slides no tienen un tema obligatorio. Este orden ayuda a que el roast tenga ritmo:

1. **Presentación:** ¿cuál es su personaje de este año?
2. **Costumbre:** ¿qué hace una y otra vez?
3. **Frase o momento:** ¿qué cita merece quedar para la posteridad?
4. **Afición o talento:** ¿qué se toma demasiado en serio o todavía está aprendiendo?
5. **Estadística absurda:** exagera un patrón que todo el mundo reconoce.
6. **Plot twist:** una compra, plan o promesa que se fue de las manos.
7. **Premio inventado:** dale un título que solo esa persona podría ganar.
8. **Resumen final:** junta sus mejores bromas en una última frase.

## Los gráficos

`visual` es opcional. Si lo incluyes, usa uno de estos cuatro formatos:

### Medidor

Muestra un porcentaje de 0 a 100.

```js
visual: {
  type: "meter",
  value: 96,
  label: "Probabilidad de decir «ahora voy»",
},
```

### Anillo

También muestra un porcentaje de 0 a 100, dentro de un círculo.

```js
visual: {
  type: "ring",
  value: 88,
  label: "Nivel de confianza sin haber leído las instrucciones",
},
```

### Barras

Compara entre dos y cuatro cosas. Las barras se ajustan a los números y cada número aparece escrito.

```js
visual: {
  type: "bars",
  items: [
    { label: "Investigar", value: 90 },
    { label: "Empezar", value: 70 },
    { label: "Terminar", value: 12 },
  ],
},
```

### Ranking

Lista entre dos y cuatro frases, sin números inventados.

```js
visual: {
  type: "ranking",
  items: ["Tener una idea", "Anunciarla", "Dejarla para mañana"],
},
```

## Juegos y golpes de efecto

Son opcionales y se añaden a una slide. Usa uno o dos por slide como mucho, o no cabrá en el móvil.

```js
// Pregunta con respuestas. answer empieza a contar en 0.
quiz: { question: "¿Dónde estaban las llaves?", options: ["En su sitio", "En tu bolsillo"], answer: 1, comeback: "Cómo no." },

// Botón que destapa el remate.
reveal: { button: "Ver el secreto", text: "No hay secreto." },

// Mensajes que van llegando uno a uno (máximo tres).
notifications: [ { app: "Alexa", text: "Perdona, no te he entendido" } ],

// Sello que cae sobre la slide.
stamp: "Canonizada",
```

Un `big` que sea solo un número (`"847"`) sube contando desde cero.

Cada persona tiene ya su archivo escrito en `people/`: edítalo directamente.

## Imágenes opcionales

En `assets/slides/` puedes añadir imágenes con el identificador de la persona:

| Archivo | Para qué sirve |
| --- | --- |
| `brais-00.png` | Avatar de la portada y de la postal. También acepta `.webp`. |
| `brais-01.webp` | Imagen de la primera slide (también `.png` o `.jpg`). |
| `brais-02.webp` … `brais-08.webp` | Imágenes de las slides siguientes. |

Las imágenes de las slides deben ser apaisadas, idealmente en formato 16:9. Si no tienes una imagen, puedes dejarla fuera. No cambies el número: `01` siempre acompaña a la primera slide.

## Cómo probarlo

Desde la carpeta del proyecto, inicia un servidor local:

```bash
python -m http.server 8000
```

Abre `http://localhost:8000/?person=brais` y avanza con las flechas del teclado. Revisa las ocho slides y corrige frases que sean demasiado largas para leerse de un vistazo.

## Revisión rápida antes de darlo por terminado

- [ ] Hay exactamente ocho objetos dentro de `slides`.
- [ ] Cada slide tiene `eyebrow`, `big`, `headline`, `body` y `tone`.
- [ ] Si usa gráfico, el `type` está escrito como `meter`, `ring`, `bars` o `ranking`.
- [ ] Los recuerdos son reconocibles y las cifras claramente humorísticas.
- [ ] Se han evitado los temas que la persona pidió no usar.
- [ ] El roast es cañero, pero la persona también se reiría al verlo.
