# WebArtist

Portfolio personal de artista. Web estática con HTML, CSS y JS, sin dependencias.

## Vista local

Las publicaciones se cargan desde `data/proyectos.json`, así que hace falta un servidor local
(abrir el HTML con doble clic no carga los datos). Lo más cómodo: doble clic en **`editor.bat`**, que arranca
el servidor (`serve.py`) y abre el editor. O a mano, desde la carpeta del proyecto:

```
python serve.py
```

y abrir http://localhost:8765/

## Publicaciones (proyectos)

Todas las publicaciones usan la misma plantilla (`proyecto.html?p=<slug>`), al estilo ArtStation:
imágenes y vídeos a la izquierda y ficha fija a la derecha (descripción, software, ficha técnica, tags,
contacto y anterior/siguiente). Las galerías de cada categoría las añaden solas.

### Crear o editar una publicación

1. Doble clic en `editor.bat` (o `python serve.py` y abrir http://localhost:8765/admin.html) en **Chrome, Edge o
   Brave** (en Brave hay que activar antes `brave://flags/#file-system-access-api`).
2. Pulsa **Elegir carpeta de la web** y selecciona esta carpeta (`WebArtist`). Las siguientes veces basta con
   **Reconectar**.
3. **+ Nueva publicación**, rellena los apartados y arrastra las imágenes. Puedes reordenarlas, elegir la portada,
   añadir vídeos de YouTube/Vimeo o webs, y campos extra de ficha técnica (polígonos, texturas, motor…).
4. **Guardar** (o Ctrl+S). El editor escribe `data/proyectos.json` y copia las imágenes a `proyectos/<slug>/`
   (reducidas a 2560 px de ancho si son más grandes, opcional).
5. Marca **Borrador** para preparar una publicación sin que aparezca en las galerías.
6. **Publicar en la web ↑** hace commit y push de `data/` y `proyectos/` a GitHub; en 1-2 minutos se ve en la web.
   Solo aparece con `serve.py` (no con `python -m http.server`) y usa las credenciales de git de este PC.

### Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `data/proyectos.json` | Datos de todas las publicaciones |
| `proyectos/<slug>/` | Imágenes de cada publicación |
| `proyecto.html` | Plantilla común de publicación |
| `serve.py`, `editor.bat` | Servidor local con el botón Publicar, y lanzador de doble clic |
| `publicaciones.js` | Pinta la plantilla y rellena las galerías; lista de categorías y email de contacto |
| `admin.html`, `admin.js` | Editor local (solo funciona en tu PC; no está enlazado desde la web) |

## Publicación en GitHub Pages

Web: https://silencez0.github.io/WebArtist/

El repositorio es público. GitHub Pages publica desde la rama `main`, carpeta raíz `/`.

Los cambios enviados a `main` se publican automáticamente.
