/* Sistema de publicaciones.
   Los datos viven en data/proyectos.json (se editan con admin.html).
   - En las galerías (<section class="gallery" data-category="...">) añade una casilla por publicación.
   - En proyecto.html?p=<slug> pinta la publicación con la plantilla común. */
(() => {
  const SITE = { author: 'Rubén Ramos', email: 'TU-EMAIL@ejemplo.com' };
  const CATEGORIES = {
    environments: { name: 'Environments', page: 'environments.html', code: 'ENV' },
    assets: { name: 'Assets', page: 'assets.html', code: 'AST' },
    materials: { name: 'Materials', page: 'materials.html', code: 'MAT' },
    personajes: { name: 'Personajes', page: 'personajes.html', code: 'CHR' },
    minis: { name: 'Minis', page: 'minis.html', code: 'MIN' },
    'impresion-3d': { name: 'Impresión 3D', page: 'impresion-3d.html', code: '3DP' },
    // Arte personal: sin ficha obligatoria ni llamada a contratar. El campo «Tipo» sirve de etiqueta (WIP, Boceto, Experimento…).
    lab: { name: 'Lab', page: 'lab.html', code: 'LAB', free: true },
  };
  window.RR_PUB = { SITE, CATEGORIES };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => fetch('data/proyectos.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => d.proyectos || []);
  // Más recientes primero.
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const images = (p) => (p.media || []).filter((m) => m.type === 'image');
  const coverOf = (p) => { const im = images(p); return im[p.cover] || im[0] || null; };

  /* ---------- Galerías ---------- */
  function gallery(section) {
    const cat = section.dataset.category, free = CATEGORIES[cat] && CATEGORIES[cat].free;
    // Aviso de sección vacía: el CSS lo oculta en cuanto hay alguna publicación.
    if (!section.querySelector('.gallery-empty')) {
      const empty = document.createElement('p');
      empty.className = 'gallery-empty';
      empty.innerHTML = '&gt; Directorio vacío. Próximamente nuevas publicaciones<span>_</span>';
      section.append(empty);
    }
    load().then((all) => {
      const list = all.filter((p) => p.category === cat && !p.draft).sort(byDate);
      const frag = document.createDocumentFragment();
      for (const p of list) {
        const cv = coverOf(p);
        const a = document.createElement('a');
        a.className = 'artwork';
        a.href = 'proyecto.html?p=' + encodeURIComponent(p.slug);
        a.innerHTML =
          (cv ? `<img src="${esc(cv.src)}" alt="${esc(cv.alt || p.title)}"${cv.w ? ` width="${cv.w}" height="${cv.h}"` : ''}>` : '') +
          `<span class="badge">${free ? esc(p.type && p.type !== 'Proyecto personal' ? p.type : 'Lab') : 'Portfolio'}</span><span class="caption"><strong>${esc(p.title)}</strong><small>${esc(SITE.author)}${p.year ? ' · ' + esc(p.year) : ''}</small></span>`;
        frag.append(a);
      }
      section.prepend(frag);
      const count = document.querySelector('.count');
      if (count) {
        // Singular/plural según el total: «1 imagen», «2 imágenes».
        const n = section.querySelectorAll('.artwork').length, PL = { imagen: 'imágenes', pieza: 'piezas' };
        count.textContent = count.textContent.replace(/^\d+\s+(\S+)/, (_, w) => {
          const s = Object.keys(PL).find((k) => k === w || PL[k] === w);
          return `${n} ${s ? (n === 1 ? s : PL[s]) : w}`;
        });
      }
    }).catch(() => {});
  }

  /* ---------- Página de publicación ---------- */
  function project(root) {
    const slug = new URLSearchParams(location.search).get('p');
    const fail = (msg) => { root.innerHTML = `<p class="notice" style="padding:40px 28px">${esc(msg)} <a href="index.html">Volver al inicio</a></p>`; };
    load().then((all) => {
      const p = all.find((x) => x.slug === slug);
      if (!p) return fail('No se ha encontrado esta publicación.');
      const cat = CATEGORIES[p.category] || { name: p.category, page: 'index.html', code: '' };
      const siblings = all.filter((x) => x.category === p.category && (!x.draft || x === p)).sort(byDate);
      const i = siblings.findIndex((x) => x.slug === p.slug), num = String(i + 1).padStart(2, '0');
      const prev = siblings[i - 1], next = siblings[i + 1];

      document.title = `${p.title} — ${SITE.author}`;
      const md = document.querySelector('meta[name="description"]');
      if (md) md.content = p.summary || p.title;
      document.querySelectorAll('[data-cat-link]').forEach((a) => { a.href = cat.page; if (a.dataset.catLink === 'text') a.textContent = `↖ Volver a ${cat.name.toLowerCase()}`; });

      let n = 0;
      const shots = (p.media || []).map((m) => {
        n++;
        const id = (m.type === 'image' ? 'img-' : 'video-') + String(n).padStart(2, '0');
        const cap = `<figcaption><span>${esc(m.caption || '')}</span><span>${esc(m.note || '')}</span></figcaption>`;
        if (m.type === 'image') {
          const lazy = n === 1 ? ' fetchpriority="high"' : ' loading="lazy"';
          return `<li class="shot" id="${id}"><figure style="margin:0"><a href="${esc(m.src)}"><img src="${esc(m.src)}" alt="${esc(m.alt || m.caption || p.title)}"${m.w ? ` width="${m.w}" height="${m.h}"` : ''}${lazy}></a>${cap}</figure></li>`;
        }
        return `<li class="shot" id="${id}"><figure style="margin:0"><div class="embed${m.tall ? ' tall' : ''}" data-src="${esc(m.url)}" data-title="${esc(m.caption || 'Vídeo')}"></div>${cap}</figure></li>`;
      }).join('');

      const paras = String(p.description || '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((t) => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`).join('');
      const chips = (arr, cls = '') => (arr && arr.length ? `<ul class="chips${cls}">${arr.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
      // En el Lab la ficha es opcional: solo lo que se haya rellenado, sin categoría ni recuento.
      const specRows = cat.free
        ? [['Año', p.year], ['Tipo', p.type], ...(p.specs || []).map((s) => [s.label, s.value])]
        : [['Categoría', cat.name], ['Año', p.year], ['Tipo', p.type], ...(p.specs || []).map((s) => [s.label, s.value]), ['Imágenes', images(p).length]];
      const specs = specRows
        .filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
      const mail = `mailto:${SITE.email}?subject=${encodeURIComponent('Proyecto: ' + p.title)}`;

      root.innerHTML = `
        <nav class="crumbs" aria-label="Ruta"><a href="index.html">Inicio</a> / <a href="${cat.page}">${esc(cat.name)}</a> / ${num}</nav>
        <div class="project">
          <ol class="shots" aria-label="Imágenes del proyecto">${shots}</ol>
          <aside class="sheet" aria-label="Información del proyecto">
            <p class="kicker">${esc(cat.name)} / ${num}${cat.free ? ' · Arte personal' : ''}</p>
            <h1>${esc(p.title)}<span>_</span></h1>
            <p class="author">${esc(SITE.author)}${p.role ? `<small>${esc(p.role)}</small>` : ''}</p>
            ${paras ? `<div class="desc">${paras}</div>` : ''}
            ${p.software && p.software.length ? `<section class="block"><h2>Software</h2>${chips(p.software, ' tools')}</section>` : ''}
            ${specs ? `<section class="block"><h2>Ficha</h2><dl class="specs">${specs}</dl></section>` : ''}
            ${p.tags && p.tags.length ? `<section class="block"><h2>Tags</h2>${chips(p.tags)}</section>` : ''}
            ${cat.free ? '' : `<a class="cta" href="${mail}">&gt; Contactar sobre este proyecto</a>`}
            <nav class="pager" aria-label="Otros proyectos">
              ${prev ? `<a href="proyecto.html?p=${encodeURIComponent(prev.slug)}">← Anterior</a>` : '<span>← Anterior</span>'}
              ${next ? `<a href="proyecto.html?p=${encodeURIComponent(next.slug)}">Siguiente →</a>` : '<span>Siguiente →</span>'}
            </nav>
          </aside>
        </div>`;
      if (window.initEmbeds) window.initEmbeds(root);
      if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    }).catch(() => fail('No se han podido cargar las publicaciones.'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const g = document.querySelector('.gallery[data-category]');
    if (g) gallery(g);
    const r = document.getElementById('project-root');
    if (r) project(r);
  });
})();
