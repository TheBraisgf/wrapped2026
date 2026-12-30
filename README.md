# El rebobinado 2026

Experiencia familiar estática para seis personas, con una portada, ocho diapositivas y un cierre interactivo común. Cada historia tiene una entrada animada, música compartida, navegación con gesto horizontal y una imagen opcional en cada diapositiva.

## Probar

Abre `index.html` o sirve la carpeta con cualquier servidor estático. Para abrir una historia directamente, añade `?person=<identificador>` a la URL:

- `jose-luis`
- `loli`
- `breogan`
- `ana-karla`
- `noa`
- `brais`

En móvil, desliza o toca para avanzar; el borde izquierdo retrocede. En escritorio, haz clic o usa las flechas del teclado. El audio se intenta reproducir al entrar en una historia; si el navegador bloquea el autoplay, activa la canción con el botón de música.

## Imágenes de las historias

Guarda las imágenes en `assets/images/<identificador>/` (una carpeta por persona) con esta convención:

| Número | Pantalla |
| --- | --- |
| `00` | Avatar personal (`.png` o `.webp`; se recorta como círculo) |
| `01`–`08` | Diapositivas de la historia, en orden |
Por ejemplo, la historia de Noa puede usar `assets/images/noa/00.png` para su avatar y `01.webp` … `08.webp` en la misma carpeta para las diapositivas. Los avatares admiten PNG o WebP; las diapositivas usan WebP, PNG o JPG apaisado 16:9 (ver `PROMPTS-IMAGENES.md`). Los identificadores son los mismos que aparecen en `people/index.js`. Si falta el avatar, se muestran las iniciales.

La portada usa la imagen como retrato circular. Las ocho diapositivas muestran una imagen apaisada. El cierre muestra una postal con el mensaje `closing` de cada persona.

## Música aleatoria y recuerdo final

Guarda las canciones meme en `assets/audio/` y añade sus rutas relativas a `assets/audio/playlist.json`:

```json
{
  "tracks": [
    "assets/audio/meme-01.mp3",
    "assets/audio/meme-02.mp3",
    "assets/audio/meme-03.mp3"
  ]
}
```

El reproductor mezcla la lista al azar, reproduce cada pista una vez antes de volver a mezclar y evita repetir la última al empezar la nueva vuelta. Añade un fundido de entrada y salida breve, adaptado a la duración de cada audio. Cada historia termina con su villancico, `assets/audio/roast-<identificador>.mp3` (se generan con `tools/canciones.py`). Si la lista está vacía o no se puede leer, usa `assets/audio/cumbia-navidad.mp3` como pista de reserva. El botón permite pausar o reanudar; al acabar una canción, empieza otra automáticamente.

En el cierre, cada persona puede escribir un deseo de Año Nuevo. El destino animado se elige al azar (papelera, hipopótamo, Hacienda, abducción y más). Es una broma local: el texto no se guarda ni se transmite.

## Contenido

Edita los datos de cada historia en `people/<identificador>.js`. Las cifras y rankings actuales son ejemplos creativos; sustitúyelos por recuerdos o datos reales de la familia.

## Publicar en Cloudflare Pages

Conecta el repositorio en Workers & Pages → Create → Pages → Connect to Git. Elige preset `None`, deja vacío el comando de build y usa `.` como directorio de salida.

## Imágenes ligeras para el móvil

Tras añadir imágenes en `assets/images/<persona>/`, ejecuta `python tools/optimizar-imagenes.py`: crea una copia `.webp` de cada una sin tocar el original.
