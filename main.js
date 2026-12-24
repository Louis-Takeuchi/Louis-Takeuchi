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
  button.addEventListener('click', () => {
    const photo = button.querySelector('img');
    preview.src = photo.src;
    viewer.querySelector('figcaption').textContent = photo.alt;
    viewer.showModal();
  });
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}
