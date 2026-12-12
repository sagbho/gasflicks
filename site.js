// Put web-ready photographs in images/ and set cover and gallery paths below.
// These paths are served as static files from the GAS Flicks Vercel deployment.
let projects = [
  { slug: 'detroit-grand-prix', title: 'Detroit Grand Prix', category: 'Motorsport', cover: '', gallery: [] },
  { slug: 'elite-tennis-academy', title: 'Elite Tennis Academy', category: 'Sports & portraits', cover: '', gallery: [] },
  { slug: 'grads-at-umich', title: 'Grads @ UMich', category: 'Portraits', cover: '', gallery: [] },
  { slug: 'imsa-board', title: 'IMSA Board', category: 'Events', cover: '', gallery: [] },
  { slug: 'mcws', title: 'MCWS / Basketball', category: 'Sports', cover: '', gallery: [] },
  { slug: 'mcws-volleyball', title: 'MCWS / Volleyball', category: 'Sports', cover: '', gallery: [] },
  { slug: 'msa-picnic', title: 'MSA Picnic', category: 'Events', cover: '', gallery: [] },
  { slug: 'psa-mock-mehndi', title: 'PSA Mock Mehndi', category: 'Events', cover: '', gallery: [] },
];
const app = document.querySelector('#app');
const sidebar = document.querySelector('#sidebar');
const menu = document.querySelector('.mobile-menu');
document.querySelector('#year').textContent = new Date().getFullYear();
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
function updateLinks() { document.querySelector('#project-links').innerHTML = projects.map(project => `<a href="/${project.slug}">${escapeHtml(project.title)}</a>`).join(''); }
updateLinks();

function tile(project, index) {
  const image = project.cover ? `<img loading="lazy" src="${escapeHtml(project.cover)}" alt="${escapeHtml(project.title)}" />` : `<div class="tile-empty"><span class="tile-number">${String(index + 1).padStart(2, '0')}</span><span class="tile-empty-title">${escapeHtml(project.title)}</span></div>`;
  return `<a class="tile tile-${index % 4}${project.cover ? ' has-image' : ''}" href="/${project.slug}" aria-label="View ${escapeHtml(project.title)}">${image}<span class="tile-overlay"><span>${escapeHtml(project.title)}</span></span></a>`;
}
function grid() {
  return `<section class="work-grid" aria-label="Selected work"><a class="grid-intro" href="/about-me"><span>GAS FLICKS</span><strong>SELECTED<br>WORKS</strong><small>PHOTO / VIDEO / DESIGN</small></a>${projects.map(tile).join('')}</section><div class="grid-end"><a href="#app">↑ Back to top</a></div>`;
}
function about() {
  return `<article class="text-page"><p class="kicker">About</p><h1>GAS Flicks</h1><p class="intro">hello, I'm Sagar / @gasflicks — a multimedia specialist based out of Michigan.</p><p>I make photo, video, and design projects, from portraits and sports to moments that bring people together. This is a selection of the work I've made along the way.</p><p><a class="underlined" href="/work">Explore the work ↗</a></p></article>`;
}
function contact() {
  return `<article class="text-page"><p class="kicker">Contact</p><h1>Say hello.</h1><p class="intro">Questions or feedback about the work? I'd love to hear from you.</p><p><a class="underlined" href="mailto:gasflicks@gmail.com">gasflicks@gmail.com ↗</a></p><p><a href="https://instagram.com/gasflicks" target="_blank" rel="noopener noreferrer">Instagram ↗</a><br><a href="https://www.youtube.com/@GASFlicks" target="_blank" rel="noopener noreferrer">YouTube ↗</a></p></article>`;
}
function detail(project) {
  const index = projects.indexOf(project);
  const hero = project.cover ? `<img src="${escapeHtml(project.cover)}" alt="${escapeHtml(project.title)}" />` : `<div class="detail-placeholder tile-${index % 4}"><span>${String(index + 1).padStart(2, '0')}</span><strong>${escapeHtml(project.title)}</strong></div>`;
  const gallery = (project.gallery || []).map((src, i) => `<figure class="gallery-frame gallery-frame-${i % 5}"><img loading="lazy" src="${escapeHtml(src)}" alt="${escapeHtml(project.title)} photograph ${i + 1}" /><figcaption>${String(i + 1).padStart(2, '0')} / ${escapeHtml(project.title)}</figcaption></figure>`).join('');
  const next = projects[(index + 1) % projects.length];
  const count = (project.gallery || []).length + (project.cover ? 1 : 0);
  return `<article class="project-page"><header class="project-header"><div class="project-index">${String(index + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}</div><div class="project-heading"><p class="kicker">Selected project</p><h1>${escapeHtml(project.title)}</h1></div><dl class="project-meta"><div><dt>Discipline</dt><dd>${escapeHtml(project.category || 'Photography')}</dd></div><div><dt>Images</dt><dd>${count ? String(count).padStart(2, '0') : '—'}</dd></div><div><dt>Studio</dt><dd>GAS Flicks</dd></div></dl></header><div class="project-hero">${hero}</div>${gallery ? `<div class="project-gallery">${gallery}</div>` : '<p class="image-note">Selected images from this project will be added here.</p>'}<footer class="next-project"><span>Next project</span><a href="/${next.slug}"><small>${String((index + 1) % projects.length + 1).padStart(2, '0')}</small><strong>${escapeHtml(next.title)} →</strong></a></footer></article>`;
}
function closeMenu() { sidebar.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open menu'); }
function render() {
  const path = decodeURIComponent(location.pathname).replace(/\/$/, '') || '/';
  const project = projects.find(item => `/${item.slug}` === path);
  app.innerHTML = path === '/' || path === '/home' || path === '/work' ? grid() : path === '/about-me' ? about() : path === '/contact' ? contact() : project ? detail(project) : `<article class="text-page"><p class="kicker">404</p><h1>Page not found.</h1><a class="underlined" href="/work">Back to the work ↗</a></article>`;
  const title = project?.title || ({ '/': 'Selected Works', '/home': 'Selected Works', '/work': 'Selected Works', '/about-me': 'About', '/contact': 'Contact' }[path] || 'Page not found');
  document.title = `${title} — GAS Flicks`;
  document.querySelectorAll('.sidebar a').forEach(link => { if (new URL(link.href).origin === location.origin && new URL(link.href).pathname === path) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); });
  closeMenu();
  window.scrollTo(0, 0);
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="/"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault(); history.pushState({}, '', link.href); render();
});
menu.addEventListener('click', () => { const open = sidebar.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); });
window.addEventListener('popstate', render);
render();
fetch('/api/albums').then(response => response.ok ? response.json() : null).then(data => {
  if (Array.isArray(data?.albums)) { projects = data.albums; updateLinks(); render(); }
}).catch(() => {});
