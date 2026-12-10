/* Tema claro/oscuro. Se carga en <head> (sin defer) para aplicar el tema antes de pintar. */
(() => {
  const KEY = 'rr-theme', root = document.documentElement, COLORS = { dark: '#242423', light: '#F1F3EA' };
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const apply = (t) => {
    root.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = COLORS[t];
    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      const next = t === 'dark' ? 'claro' : 'oscuro';
      btn.setAttribute('aria-label', `Activar modo ${next}`);
      btn.title = `Modo ${next}`;
      btn.querySelector('.theme-toggle-label').textContent = next;
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  };
  apply(stored() === 'light' ? 'light' : 'dark');

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header');
    if (!header) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'theme-toggle';
    btn.innerHTML =
      '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
      '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>' +
      '<span class="theme-toggle-label"></span>';
    btn.addEventListener('click', () => {
      const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, t); } catch {}
      apply(t);
    });
    header.appendChild(btn);
    apply(root.dataset.theme);
  });
})();
