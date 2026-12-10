# WebArtist

Portfolio personal de artista. Web estática con HTML, CSS y JS, sin dependencias.

## Vista local

Las publicaciones se cargan desde `data/proyectos.json`, así que hace falta un servidor local
(abrir el HTML con doble clic no carga los datos). Desde la carpeta del proyecto:

```
python -m http.server 8765
```

y abrir http://localhost:8765/

## Publicaciones (proyectos)

Todas las publicaciones usan la misma plantilla (`proyecto.html?p=<slug>`), al estilo ArtStation:
imágenes y vídeos a la izquierda y ficha fija a la derecha (descripción, software, ficha técnica, tags,
contacto y anterior/siguiente). Las galerías de cada categoría las añaden solas.

### Crear o editar una publicación

1. Arranca el servidor local y abre http://localhost:8765/admin.html en **Chrome o Edge**.
2. Pulsa **Elegir carpeta de la web** y selecciona esta carpeta (`WebArtist`). Las siguientes veces basta con
   **Reconectar**.
3. **+ Nueva publicación**, rellena los apartados y arrastra las imágenes. Puedes reordenarlas, elegir la portada,
   añadir vídeos de YouTube/Vimeo o webs, y campos extra de ficha técnica (polígonos, texturas, motor…).
4. **Guardar** (o Ctrl+S). El editor escribe `data/proyectos.json` y copia las imágenes a `proyectos/<slug>/`
   (reducidas a 2560 px de ancho si son más grandes, opcional).
5. Marca **Borrador** para preparar una publicación sin que aparezca en las galerías.
6. Haz commit y push para publicarla.

### Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `data/proyectos.json` | Datos de todas las publicaciones |
| `proyectos/<slug>/` | Imágenes de cada publicación |
| `proyecto.html` | Plantilla común de publicación |
| `publicaciones.js` | Pinta la plantilla y rellena las galerías; lista de categorías y email de contacto |
| `admin.html`, `admin.js` | Editor local (solo funciona en tu PC; no está enlazado desde la web) |

## Publicación en GitHub Pages

Web: https://silencez0.github.io/WebArtist/

El repositorio es público. GitHub Pages publica desde la rama `main`, carpeta raíz `/`.

Los cambios enviados a `main` se publican automáticamente.
