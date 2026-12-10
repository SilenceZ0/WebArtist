// Embeds en páginas de proyecto.
// Uso en el HTML:  <div class="embed" data-src="URL normal del vídeo o web" data-title="Texto opcional"></div>
// - YouTube (watch, youtu.be, shorts) y Vimeo: basta con pegar el enlace normal; se convierte solo.
// - Cualquier otra web: se incrusta tal cual. Algunas webs no permiten verse dentro de otra;
//   por eso siempre queda un enlace "Abrir en nueva pestaña".
// El iframe no se carga hasta que se pulsa (página más rápida y sin cookies de terceros de entrada).
(function () {
  function parse(url) {
    let u;
    try { u = new URL(url, location.href); } catch { return null; }
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host.endsWith("youtube.com")) id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/) || [])[1];
    if (id) {
      const start = parseInt(u.searchParams.get("t") || u.searchParams.get("start") || "0", 10);
      return {
        kind: "YouTube",
        src: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0" + (start ? "&start=" + start : ""),
        thumb: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
      };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vid = (u.pathname.match(/(\d+)/) || [])[1];
      if (vid) return { kind: "Vimeo", src: "https://player.vimeo.com/video/" + vid + "?autoplay=1" };
    }
    return { kind: host, src: u.href };
  }

  // Se expone para la plantilla de publicaciones, que pinta el contenido después de cargar los datos.
  window.initEmbeds = function (root) {
  (root || document).querySelectorAll(".embed[data-src]:not([data-ready])").forEach(function (box) {
    box.dataset.ready = "1";
    const info = parse(box.dataset.src);
    if (!info) return;
    const title = box.dataset.title || info.kind;

    const play = document.createElement("button");
    play.type = "button";
    play.className = "embed-play";
    play.setAttribute("aria-label", "Reproducir: " + title);
    if (info.thumb) play.style.backgroundImage = "url('" + info.thumb + "')";
    play.innerHTML = '<span class="embed-label">&gt; ' + title.replace(/</g, "&lt;") + '</span><span class="embed-btn">▶ Play</span>';

    const out = document.createElement("a");
    out.className = "embed-out";
    out.href = box.dataset.src;
    out.target = "_blank";
    out.rel = "noopener";
    out.textContent = "Abrir en " + info.kind + " ↗";

    play.addEventListener("click", function () {
      const frame = document.createElement("iframe");
      frame.src = info.src;
      frame.title = title;
      frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      play.replaceWith(frame);
    });

    box.append(play);
    box.after(out);
  });
  };
  window.initEmbeds(document);
})();
