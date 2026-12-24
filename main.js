const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menu.addEventListener('click', event => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && event.target !== menu) setMenu(false);
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const detail = document.querySelector('#detail');
const projectDialog = detail.closest('dialog');
for (const button of document.querySelectorAll('[data-project]')) {
  button.addEventListener('click', () => {
    const template = document.getElementById(button.dataset.project);
    detail.replaceChildren(template.content.cloneNode(true));
    projectDialog.showModal();
    projectDialog.scrollTop = 0;
  });
}

const viewer = document.querySelector('#photo-viewer');
const preview = new Image();
preview.alt = '';
viewer.querySelector('figure').prepend(preview);
for (const button of document.querySelectorAll('.award-photo')) {
  const photo = button.querySelector('img');
  button.setAttribute('aria-label', '写真を拡大　' + photo.alt);
  button.addEventListener('click', () => {
    preview.src = photo.src;
    viewer.querySelector('figcaption span').textContent = photo.alt;
    const result = viewer.querySelector('strong');
    result.textContent = button.dataset.result || '';
    result.hidden = !button.dataset.result;
    viewer.showModal();
    viewer.scrollTop = 0;
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

// Native scroll snapping handles touch, trackpads and keyboard focus.
const awards = document.querySelector('#award-list');
const items = [...awards.children];
const [previous, next] = document.querySelectorAll('.gallery-controls button');
const position = document.querySelector('.gallery-controls span');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let slide = 0;

function updatePosition() {
  const stride = items[1].offsetLeft - items[0].offsetLeft;
  if (!stride) return;
  slide = Math.max(0, Math.min(items.length - 1, Math.round(awards.scrollLeft / stride)));
  const value = String(slide + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
  if (position.textContent === value) return;
  position.textContent = value;
  previous.setAttribute('aria-disabled', String(slide === 0));
  next.setAttribute('aria-disabled', String(slide === items.length - 1));
}

function showSlide(index) {
  if (!items[index]) return;
  awards.scrollTo({
    left: items[index].offsetLeft - items[0].offsetLeft,
    behavior: reducedMotion.matches ? 'instant' : 'smooth'
  });
}

previous.addEventListener('click', () => showSlide(slide - 1));
next.addEventListener('click', () => showSlide(slide + 1));
awards.addEventListener('scroll', updatePosition, { passive: true });
new ResizeObserver(updatePosition).observe(awards);

const [boston, project] = document.querySelectorAll('.story-intro figure');
const fourthChapter = document.querySelector('.chapters li:nth-child(4)');
const wide = matchMedia('(min-width: 701px)');
function syncStory() {
  const showProject = wide.matches && !reducedMotion.matches &&
    fourthChapter.getBoundingClientRect().top < innerHeight * .55;
  boston.hidden = showProject;
  project.hidden = !showProject;
}
new IntersectionObserver(syncStory, { rootMargin: '0px 0px -45% 0px' }).observe(fourthChapter);
wide.addEventListener('change', syncStory);
reducedMotion.addEventListener('change', syncStory);
