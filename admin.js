/* Editor local de publicaciones.
   Usa la File System Access API (Chrome/Edge/Brave, en localhost) para leer y escribir directamente
   en la carpeta de la web: data/proyectos.json y las imágenes en proyectos/<slug>/. */
(() => {
  const { CATEGORIES } = window.RR_PUB;
  const $ = (id) => document.getElementById(id);
  const form = $('form'), mediaBox = $('media'), specsBox = $('specs');
  let root = null, data = { proyectos: [] }, current = null, isNew = false, dirty = false;

  /* ---------- Carpeta: elegir, recordar (IndexedDB) y comprobar ---------- */
  const idb = (mode, fn) => new Promise((ok, ko) => {
    const rq = indexedDB.open('rr-admin', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onsuccess = () => { const tx = rq.result.transaction('kv', mode); const r = fn(tx.objectStore('kv')); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ko(tx.error); };
    rq.onerror = () => ko(rq.error);
  });
  const saveHandle = (h) => idb('readwrite', (s) => s.put(h, 'root'));
  const loadHandle = () => idb('readonly', (s) => s.get('root'));

  async function connect(handle) {
    $('connect-err').textContent = '';
    if ((await handle.queryPermission({ mode: 'readwrite' })) !== 'granted' &&
        (await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('No se ha concedido permiso de edición.');
    try { await handle.getFileHandle('index.html'); } catch { throw new Error('Esa carpeta no parece la de la web: no contiene index.html.'); }
    root = handle; await saveHandle(handle);
    data = await readJSON();
    $('folder-name').textContent = '📁 ' + handle.name;
    $('connect').hidden = true; $('app').hidden = false;
    renderList();
  }
  if (!window.showDirectoryPicker) {
    $('pick').disabled = true;
    $('connect-err').textContent = 'Este navegador no permite editar carpetas locales. Usa Chrome, Edge o Brave (con brave://flags/#file-system-access-api activado) y abre la página desde http://localhost.';
  }
  $('pick').onclick = async () => {
    try { await connect(await showDirectoryPicker({ id: 'webartist', mode: 'readwrite' })); }
    catch (e) { if (e.name !== 'AbortError') $('connect-err').textContent = e.message; }
  };
  loadHandle().then((h) => { if (h) { $('reconnect').hidden = false; $('reconnect').textContent = `Reconectar «${h.name}»`; $('reconnect').onclick = () => connect(h).catch((e) => { $('connect-err').textContent = e.message; }); } }).catch(() => {});

  /* ---------- Lectura / escritura de archivos ---------- */
  async function dirAt(path, create = true) {
    let d = root;
    for (const part of path.split('/').filter(Boolean)) d = await d.getDirectoryHandle(part, { create });
    return d;
  }
  async function readJSON() {
    try {
      const f = await (await (await dirAt('data')).getFileHandle('proyectos.json')).getFile();
      const j = JSON.parse(await f.text()); j.proyectos = j.proyectos || []; return j;
    } catch { return { proyectos: [] }; }
  }
  async function writeFile(dir, name, contents) {
    const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await w.write(contents); await w.close();
  }
  async function exists(dir, name) { try { await dir.getFileHandle(name); return true; } catch { return false; } }

  /* ---------- Lista lateral ---------- */
  function renderList() {
    const box = $('list'); box.innerHTML = '';
    for (const [key, cat] of Object.entries(CATEGORIES)) {
      const items = data.proyectos.filter((p) => p.category === key).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!items.length) continue;
      const h = document.createElement('h2'); h.textContent = `${cat.name} (${items.length})`;
      const ul = document.createElement('ul');
      for (const p of items) {
        const li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = p.title || p.slug;
        if (p.draft) { const s = document.createElement('span'); s.className = 'tag-draft'; s.textContent = 'borrador'; b.append(s); }
        if (current && !isNew && current.slug === p.slug) b.setAttribute('aria-current', 'true');
        b.onclick = () => guard() && open(p.slug);
        li.append(b); ul.append(li);
      }
      box.append(h, ul);
    }
  }
  const guard = () => !dirty || confirm('Hay cambios sin guardar. ¿Descartarlos?');
  addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Formulario ---------- */
  const sel = $('category');
  for (const [k, c] of Object.entries(CATEGORIES)) sel.add(new Option(c.name, k));
  const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const list = (s) => s.split(',').map((t) => t.trim()).filter(Boolean);
  const today = () => new Date().toISOString().slice(0, 10);

  function open(slug) {
    const p = data.proyectos.find((x) => x.slug === slug);
    current = structuredClone(p); current.media = current.media || []; current.specs = current.specs || [];
    isNew = false; fill();
  }
  $('new').onclick = () => {
    if (!guard()) return;
    current = { slug: '', title: '', category: 'environments', date: today(), year: String(new Date().getFullYear()), type: 'Proyecto personal', role: '', summary: '', description: '', software: [], tags: [], specs: [], cover: 0, draft: true, media: [] };
    isNew = true; fill(); form.title.focus();
  };

  function fill() {
    $('empty').hidden = true; form.hidden = false; $('bar').hidden = false;
    for (const k of ['title', 'category', 'date', 'year', 'type', 'role', 'slug', 'summary', 'description']) form[k].value = current[k] ?? '';
    form.software.value = (current.software || []).join(', ');
    form.tags.value = (current.tags || []).join(', ');
    form.draft.checked = !!current.draft;
    form.slug.readOnly = !isNew;
    $('slug-hint').textContent = isNew ? 'Se genera desde el título. Queda fija al guardar por primera vez.' : 'Fija: es la dirección de la publicación (proyecto.html?p=' + current.slug + ').';
    renderSpecs(); renderMedia(); setDirty(false); renderList(); updateView();
  }
  form.addEventListener('input', (e) => {
    if (e.target.name === 'title' && isNew && !form.slug.dataset.touched) form.slug.value = slugify(form.title.value);
    if (e.target.name === 'slug') form.slug.dataset.touched = '1';
    setDirty(true);
  });
  function setDirty(v, msg) {
    dirty = v;
    const st = $('status');
    st.className = 'status' + (v ? ' dirty' : msg ? ' ok' : '');
    st.textContent = msg || (v ? '● Cambios sin guardar' : isNew ? 'Nueva publicación' : 'Guardado');
    $('delete').disabled = isNew;
    onDirty(v);
  }
  function updateView() {
    const v = $('view');
    if (isNew) { v.removeAttribute('href'); v.style.opacity = .4; } else { v.href = 'proyecto.html?p=' + encodeURIComponent(current.slug); v.style.opacity = ''; }
  }

  /* Ficha técnica */
  function renderSpecs() {
    specsBox.innerHTML = '';
    current.specs.forEach((s, i) => {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<input placeholder="Campo (p. ej. Polígonos)"><input placeholder="Valor (p. ej. 120k tris)"><button type="button" class="danger" title="Quitar campo">✕</button>';
      const [a, b, x] = row.children;
      a.value = s.label || ''; b.value = s.value || '';
      a.oninput = () => { s.label = a.value; }; b.oninput = () => { s.value = b.value; };
      x.onclick = () => { current.specs.splice(i, 1); renderSpecs(); setDirty(true); };
      specsBox.append(row);
    });
  }
  $('add-spec').onclick = () => { current.specs.push({ label: '', value: '' }); renderSpecs(); setDirty(true); specsBox.lastChild.firstChild.focus(); };

  /* Medios */
  function renderMedia() {
    mediaBox.innerHTML = '';
    const imgs = current.media.filter((m) => m.type === 'image');
    if (current.cover >= imgs.length) current.cover = 0;
    current.media.forEach((m, i) => {
      const it = document.createElement('div'); it.className = 'item';
      const isImg = m.type === 'image', imgIndex = isImg ? imgs.indexOf(m) : -1;
      let thumb;
      if (isImg) { thumb = document.createElement('img'); thumb.className = 'thumb'; thumb.alt = ''; thumb.src = m._file ? (m._url ||= URL.createObjectURL(m._file)) : m.src; }
      else { thumb = document.createElement('div'); thumb.className = 'thumb'; thumb.textContent = '▶ Vídeo / web'; }
      const f = document.createElement('div'); f.className = 'fields';
      f.innerHTML = isImg
        ? '<label>Pie de imagen<input data-k="caption" placeholder="Render final"></label><label>Etiqueta derecha<input data-k="note" placeholder="Blender / WIP"></label><label class="wide">Texto alternativo (accesibilidad)<input data-k="alt" placeholder="Qué se ve en la imagen"></label>'
        : '<label class="wide">Enlace (YouTube, Vimeo o web)<input data-k="url" placeholder="https://www.youtube.com/watch?v=..."></label><label>Pie<input data-k="caption" placeholder="Turntable"></label><label>Etiqueta derecha<input data-k="note" placeholder="Vídeo"></label><label class="check wide"><input type="checkbox" data-k="tall"> Formato 4:3 (en vez de 16:9)</label>';
      f.querySelectorAll('[data-k]').forEach((inp) => {
        const k = inp.dataset.k;
        if (inp.type === 'checkbox') { inp.checked = !!m[k]; inp.onchange = () => { m[k] = inp.checked; setDirty(true); }; }
        else { inp.value = m[k] || ''; inp.oninput = () => { m[k] = inp.value; }; }
      });
      const tools = document.createElement('div'); tools.className = 'tools';
      const btn = (txt, title, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.className = cls; b.onclick = fn; tools.append(b); return b; };
      btn('↑', 'Subir', () => move(i, -1)).disabled = i === 0;
      btn('↓', 'Bajar', () => move(i, 1)).disabled = i === current.media.length - 1;
      btn('✕', 'Quitar', () => { current.media.splice(i, 1); renderMedia(); setDirty(true); }, 'danger');
      const meta = document.createElement('div'); meta.className = 'meta';
      if (isImg) {
        const lab = document.createElement('label'); lab.className = 'check';
        lab.innerHTML = `<input type="radio" name="cover-radio" ${imgIndex === current.cover ? 'checked' : ''}> Portada de la galería`;
        lab.firstChild.onchange = () => { current.cover = imgIndex; setDirty(true); };
        meta.append(lab);
        const info = document.createElement('span');
        info.textContent = m._file ? `${m._file.name} · ${m.w}×${m.h} · ${(m._file.size / 1048576).toFixed(1)} MB` : `${m.src}${m.w ? ` · ${m.w}×${m.h}` : ''}`;
        if (m._file) info.className = 'pending', info.textContent += ' · se copiará al guardar';
        meta.append(info);
      }
      it.append(thumb, f, tools, meta);
      mediaBox.append(it);
    });
  }
  function move(i, d) { const a = current.media; [a[i], a[i + d]] = [a[i + d], a[i]]; renderMedia(); setDirty(true); }
  const dims = (file) => new Promise((ok) => { const im = new Image(); im.onload = () => { ok([im.naturalWidth, im.naturalHeight]); URL.revokeObjectURL(im.src); }; im.onerror = () => ok([0, 0]); im.src = URL.createObjectURL(file); });
  async function addFiles(files) {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const [w, h] = await dims(file);
      current.media.push({ type: 'image', _file: file, src: '', alt: '', caption: '', note: '', w, h });
    }
    renderMedia(); setDirty(true);
  }
  $('add-images').onclick = () => $('files').click();
  $('files').onchange = (e) => { addFiles([...e.target.files]); e.target.value = ''; };
  $('add-video').onclick = () => { current.media.push({ type: 'video', url: '', caption: '', note: 'Vídeo', tall: false }); renderMedia(); setDirty(true); mediaBox.lastChild.querySelector('input').focus(); };
  const drop = $('drop');
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); addFiles([...e.dataTransfer.files]); };

  /* ---------- Guardar ---------- */
  const MAX_W = 2560;
  async function optimize(file, w, h) {
    if (!$('optimize').checked || w <= MAX_W || file.type === 'image/gif' || file.type === 'image/svg+xml') return { blob: file, w, h };
    const nh = Math.round(h * MAX_W / w), bmp = await createImageBitmap(file);
    const cv = new OffscreenCanvas(MAX_W, nh); cv.getContext('2d').drawImage(bmp, 0, 0, MAX_W, nh);
    const type = ['image/png', 'image/webp'].includes(file.type) ? file.type : 'image/jpeg';
    return { blob: await cv.convertToBlob({ type, quality: .9 }), w: MAX_W, h: nh };
  }
  const cleanName = (n) => { const m = n.match(/^(.*?)(\.[a-z0-9]+)?$/i); return (slugify(m[1]) || 'imagen') + (m[2] || '.jpg').toLowerCase(); };

  $('save').onclick = async () => {
    const v = (k) => form[k].value.trim();
    const slug = isNew ? slugify(v('slug') || v('title')) : current.slug;
    if (!v('title')) return alert('Falta el título.');
    if (!slug) return alert('Falta la dirección (slug).');
    if (isNew && data.proyectos.some((p) => p.slug === slug)) return alert(`Ya existe una publicación con la dirección «${slug}». Cambia el slug.`);
    if (current.media.some((m) => m.type === 'video' && !/^https?:\/\//.test(m.url || ''))) return alert('Hay un vídeo sin enlace válido (debe empezar por http).');
    const btn = $('save'); btn.disabled = true; setDirty(true, 'Guardando…');
    try {
      // Copiar imágenes nuevas a proyectos/<slug>/
      const pending = current.media.filter((m) => m._file);
      if (pending.length) {
        const dir = await dirAt('proyectos/' + slug);
        for (const m of pending) {
          let name = cleanName(m._file.name), n = 1;
          const base = name.replace(/(\.[a-z0-9]+)$/, ''), ext = name.slice(base.length);
          while (await exists(dir, name)) name = `${base}-${++n}${ext}`;
          const out = await optimize(m._file, m.w, m.h);
          await writeFile(dir, name, out.blob);
          m.src = `proyectos/${slug}/${name}`; m.w = out.w; m.h = out.h;
          if (m._url) URL.revokeObjectURL(m._url);
          delete m._file; delete m._url;
        }
      }
      const p = {
        slug, title: v('title'), category: form.category.value, date: v('date') || today(), year: v('year'), type: v('type'), role: v('role'),
        summary: v('summary'), description: form.description.value.trim(), software: list(form.software.value), tags: list(form.tags.value),
        specs: current.specs.filter((s) => (s.label || '').trim() && (s.value || '').trim()).map((s) => ({ label: s.label.trim(), value: s.value.trim() })),
        cover: current.cover || 0, draft: form.draft.checked,
        media: current.media.map(({ _file, _url, ...m }) => m),
      };
      const fresh = await readJSON();   // releer por si el archivo cambió fuera del editor
      const i = fresh.proyectos.findIndex((x) => x.slug === slug);
      if (i >= 0) fresh.proyectos[i] = p; else fresh.proyectos.push(p);
      await writeFile(await dirAt('data'), 'proyectos.json', JSON.stringify(fresh, null, 2) + '\n');
      data = fresh; current = structuredClone(p); isNew = false; delete form.slug.dataset.touched;
      fill(); setDirty(false, `✓ Guardado en data/proyectos.json${pending.length ? ` · ${pending.length} imagen(es) copiadas a proyectos/${slug}/` : ''}`);
    } catch (e) {
      setDirty(true, '✕ Error al guardar: ' + e.message);
    } finally { btn.disabled = false; }
  };

  /* ---------- Eliminar ---------- */
  $('delete').onclick = async () => {
    if (isNew || !confirm(`¿Eliminar «${current.title}»?\n\nSe quita de la web y se borra su carpeta de imágenes proyectos/${current.slug}/ (si existe). No se puede deshacer desde el editor.`)) return;
    try {
      const fresh = await readJSON();
      fresh.proyectos = fresh.proyectos.filter((x) => x.slug !== current.slug);
      await writeFile(await dirAt('data'), 'proyectos.json', JSON.stringify(fresh, null, 2) + '\n');
      try { await (await dirAt('proyectos')).removeEntry(current.slug, { recursive: true }); } catch {}
      data = fresh; current = null; isNew = false; dirty = false;
      form.hidden = true; $('bar').hidden = true; $('empty').hidden = false; renderList();
    } catch (e) { alert('No se pudo eliminar: ' + e.message); }
  };
  /* ---------- Publicar (solo con serve.py: commit + push de data/ y proyectos/) ---------- */
  var pub = $('publish'), pubCount = 0;
  async function checkPublish() {
    try {
      const r = await fetch('/__publish', { cache: 'no-store' });
      if (!r.ok) throw 0;
      const j = await r.json();
      pubCount = j.changes.length || (j.pending.length ? 1 : 0);
      pub.hidden = false;
      pub.classList.toggle('ready', pubCount > 0);
      pub.textContent = pubCount ? `Publicar en la web ↑ (${j.changes.length || 'cambios'})` : 'Web al día ✓';
      pub.title = pubCount ? 'Se subirá:\n' + (j.changes.join('\n') || j.pending.join('\n')) : 'No hay nada pendiente de publicar';
      pub.disabled = !pubCount || dirty;
    } catch { pub.hidden = true; }   // servidor sin botón (python -m http.server): se oculta
  }
  pub.onclick = async () => {
    if (dirty) return alert('Guarda primero los cambios.');
    if (!confirm(pub.title + '\n\n¿Publicar ahora? Tardará 1-2 minutos en verse en la web.')) return;
    pub.disabled = true; pub.textContent = 'Publicando…';
    try {
      const r = await fetch('/__publish', { method: 'POST', headers: { 'X-RR-Publish': '1' } });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error + (j.detail ? '\n\n' + j.detail : ''));
      setDirty(false, '✓ Publicado. En 1-2 minutos estará en la web.');
    } catch (e) {
      alert('No se pudo publicar:\n' + e.message);
    }
    checkPublish();
  };
  function onDirty(v) { if (!pub) return; if (v) pub.disabled = true; else checkPublish(); }
  checkPublish();

  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's' && !form.hidden) { e.preventDefault(); $('save').click(); } });
})();
