'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const doc = document.documentElement;
const themeButton = one('.theme');
const toggle = one('.menu');
const nav = one('#navigation');
const navItems = all('a', nav);
const sections = navItems.map(link => one(link.hash));

function setTheme(dark) {
  doc.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  one('use', themeButton).setAttribute('href', dark ? '#sun' : '#moon');
}
setTheme(doc.dataset.theme === 'dark');
themeButton.addEventListener('click', () => {
  setTheme(doc.dataset.theme !== 'dark');
  try { localStorage.setItem('rb-theme', doc.dataset.theme); } catch {}
});

function menu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  one('use', toggle).setAttribute('href', open ? '#x' : '#menu');
  nav.classList.toggle('open', open);
}
toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
document.addEventListener('click', e => {
  if (nav.classList.contains('open') && !toggle.contains(e.target)) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', e => {
  if (nav.classList.contains('open') && !e.target.closest('.head')) menu(false);
});
matchMedia('(min-width: 761px)').addEventListener('change', () => menu(false));

let previous;
function syncNav() {
  const end = Math.ceil(scrollY + innerHeight) >= doc.scrollHeight - 2;
  let active = sections.filter(s => s.getBoundingClientRect().top <= innerHeight * .36).length - 1;
  if (end) {
    // Two short sections can share the same final scroll position.
    const chosen = navItems.findIndex(link => link.hash === location.hash);
    const visible = chosen >= 0 && sections[chosen].getBoundingClientRect().top >= -1;
    active = visible ? chosen : sections.length - 1;
  } else {
    active = Math.max(0, active);
  }
  if (previous === active) return;
  previous = active;
  navItems.forEach((item, i) => {
    if (i === active) item.setAttribute('aria-current', 'location');
    else item.removeAttribute('aria-current');
  });
}
addEventListener('scroll', syncNav, {passive:true});
addEventListener('resize', syncNav);
addEventListener('load', syncNav);
addEventListener('hashchange', syncNav);
syncNav();

const filters = all('[data-filter]');
const papers = all('.publication');
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  const kind = button.dataset.filter;
  papers.forEach(p => { p.hidden = kind !== 'all' && kind !== p.dataset.kind; });
  const count = papers.filter(p => !p.hidden).length;
  one('#filter-status').textContent = count + (count === 1 ? ' publication' : ' publications') + ' shown';
  syncNav();
}));

const dialog = one('#citation');
const bib = one('code', dialog);
const download = one('.download', dialog);
const notice = one('.notice', dialog);
papers.forEach(paper => one('button', paper).addEventListener('click', () => {
  const text = one('template', paper).content.textContent.trim();
  bib.textContent = text;
  download.download = text.split('{')[1].split(',')[0] + '.bib';
  download.href = URL.createObjectURL(new Blob([text + '\n'], {type:'text/plain;charset=utf-8'}));
  notice.textContent = '';
  dialog.showModal();
}));
one('.close', dialog).addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => URL.revokeObjectURL(download.href));
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
const timers = new WeakMap();
async function copy(source, status, success) {
  clearTimeout(timers.get(status));
  try {
    await navigator.clipboard.writeText(source.textContent.trim());
    status.textContent = success;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(source);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Text selected. Use your device’s copy command.';
  }
  timers.set(status, setTimeout(() => { status.textContent = ''; }, 4000));
}
one('.copy-citation').addEventListener('click', () => copy(bib, notice, 'Citation copied'));
one('.copy-email').addEventListener('click', () => copy(one('.contact-link a'), one('.feedback'), 'Email address copied'));
