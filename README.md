# El rebobinado 2026

Experiencia estática de fin de año para seis personas, con ocho diapositivas en cada historia. Las seis historias comparten una canción y cada persona tiene su recuerdo final opcional. El audio se intenta reproducir al abrir el rebobinado personal; el botón ♫ permite pausarlo o reanudarlo.

Las cifras y rankings actuales son una mezcla de humor y ejemplos creativos. Edita las fichas para reflejar recuerdos o estadísticas reales de la familia.

## Probar

Abre `index.html` o publica la carpeta como sitio estático. Para ir directamente a una persona, usa `?person=<identificador>`:

- `?person=jose-luis`
- `?person=dolores-angeles`
- `?person=breogan`
- `?person=ana-karla`
- `?person=noa`
- `?person=brais`

Graba en cada NFC la URL pública con el identificador de esa persona, por ejemplo `https://TU-PROYECTO.pages.dev/?person=noa`.

## Añadir canciones

Guarda la canción común como `assets/audio/rebobinado-2026.mp3`. Esa es la ruta compartida que usa la aplicación para todas las personas. Se aceptan otros formatos compatibles con el navegador; si cambias la extensión, actualiza `SHARED_AUDIO` en `app.js`.

La portada no inicia el audio. Al abrir la página personal, se intenta iniciar la canción automáticamente. Algunos navegadores móviles bloquean el autoplay; en ese caso, toca el botón ♫ para activarla. La canción queda en bucle durante la historia.

## Añadir la foto o el vídeo final

Guarda el medio en `assets/final/` y edita el bloque `finalMedia` en el archivo de la persona.

Para una foto:

```js
"finalMedia": { "type": "photo", "src": "assets/final/noa.jpg", "poster": "" }
```

Para un vídeo:

```js
"finalMedia": { "type": "video", "src": "assets/final/noa.mp4", "poster": "assets/final/noa.jpg" }
```

Con `src` vacío se muestra un espacio reservado en la última pantalla. La propiedad `poster` es opcional y sirve como imagen previa del vídeo.

## Datos por persona

Edita el archivo correspondiente dentro de `people/` (por ejemplo, `people/brais.js`). `people/index.js` solo mantiene el listado de nombres e identificadores de la portada.

## Publicar en Cloudflare Pages

Conecta el repositorio en Workers & Pages → Create → Pages → Connect to Git. Elige preset `None`, deja vacío el comando de build y usa `.` como directorio de salida.
