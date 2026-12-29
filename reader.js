'use strict';

const $ = selector => document.querySelector(selector);
const pages = {
  greek: {
    file: 'images/walters-531.webp', width: 1285,
    label: 'Greek · 12th century', reference: 'W.531, fol. 175r · John 1:1–5',
    alt: 'Greek Gospel folio W.531, 175r. A small illuminated panel sits above the first lines of John.'
  },
  geez: {
    file: 'images/walters-836.webp', width: 1157,
    label: 'Geʽez · Early 14th century', reference: 'W.836, fol. 194r · John 1:1–11',
    alt: 'The opening of John in Geʽez, on folio 194r of the Ethiopian Gospel book W.836.'
  }
};

const photo = $('.photo');
const leaf = $('#folio');
const glass = $('.glass');
const lens = $('.lens');
const magnified = $('.lens img');
const picks = document.querySelectorAll('[data-page]');
let x = 0.5;
let y = 0.38;
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const translate = (a, b) => 'translate(' + a + 'px, ' + b + 'px)';

function paintLens() {
  if (lens.hidden) return;
  const { width, height } = leaf.getBoundingClientRect();
  const diameter = lens.getBoundingClientRect().width;
  if (!width || !height || !diameter) return;
  const zoom = 2.45;
  const shift = (pos, size) => clamp(pos * size - diameter / 2, 0, size - diameter);
  lens.style.transform = translate(shift(x, width), shift(y, height));
  magnified.style.width = width * zoom + 'px';
  magnified.style.transform = translate(-shift(x, width * zoom), -shift(y, height * zoom));
}

function showLens(visible) {
  lens.hidden = !visible;
  $('#lens-tip').hidden = !visible;
  glass.setAttribute('aria-pressed', String(visible));
  glass.querySelector('span').textContent = visible ? 'Hide lens' : 'Magnify';
  photo.classList.toggle('active', visible);
  if (visible) {
    photo.tabIndex = 0;
    photo.setAttribute('aria-describedby', 'lens-tip');
    photo.focus({preventScroll: true});
    paintLens();
  } else {
    photo.removeAttribute('tabindex');
    photo.removeAttribute('aria-describedby');
    glass.focus({preventScroll: true});
  }
}

for (const button of picks) {
  button.addEventListener('click', () => {
    const page = pages[button.dataset.page];
    for (const other of picks) other.setAttribute('aria-pressed', String(button === other));
    $('#entry').textContent = page.label;
    $('#shelfmark').textContent = page.reference;
    $('#open-page').href = page.file;
    leaf.alt = page.alt;
    leaf.width = page.width;
    leaf.src = magnified.src = page.file;
    x = 0.5;
    y = 0.38;
    paintLens();
  });
}

glass.addEventListener('click', () => showLens(lens.hidden));
function moveLens(event) {
  if (lens.hidden || !event.isPrimary) return;
  if (event.type === 'pointerdown') photo.setPointerCapture(event.pointerId);
  const rect = leaf.getBoundingClientRect();
  x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  paintLens();
}
photo.addEventListener('pointermove', moveLens);
photo.addEventListener('pointerdown', moveLens);
photo.addEventListener('keydown', event => {
  if (lens.hidden) return;
  const delta = event.shiftKey ? 0.14 : 0.04;
  switch (event.key) {
    case 'Escape': showLens(false); break;
    case 'ArrowLeft': x = clamp(x - delta, 0, 1); break;
    case 'ArrowRight': x = clamp(x + delta, 0, 1); break;
    case 'ArrowUp': y = clamp(y - delta, 0, 1); break;
    case 'ArrowDown': y = clamp(y + delta, 0, 1); break;
    default: return;
  }
  event.preventDefault();
  paintLens();
});
leaf.addEventListener('load', paintLens);
if (window.ResizeObserver) new ResizeObserver(paintLens).observe(leaf);
else window.addEventListener('resize', paintLens);
$('.picks').hidden = glass.hidden = false;

// Keep the images as ordinary links for browsers without a modal viewer.
const viewer = $('#viewer');
const preview = viewer.querySelector('img');
if (viewer.showModal) {
  for (const link of document.querySelectorAll('[data-zoom]')) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      preview.alt = link.dataset.description || link.querySelector('img').alt;
      preview.src = link.href;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => { if (!viewer.open) preview.removeAttribute('src'); });
}

function showCredits() {
  if (location.hash === '#credits') $('#credits').open = true;
}
window.addEventListener('hashchange', showCredits);
for (const link of document.querySelectorAll('a[href="#credits"]')) {
  link.addEventListener('click', () => { $('#credits').open = true; });
}
showCredits();

// The quotations are supplied in the page for offline reading.
// The menu only switches between the actual divisions of each edition.
const editions = $('#daniel-editions');
if (editions) {
  const changeEdition = () => {
    for (const quote of document.querySelectorAll('#daniel-words [data-edition]')) {
      quote.hidden = quote.dataset.edition !== editions.value;
    }
  };
  editions.hidden = false;
  $('label[for="daniel-editions"]').hidden = false;
  editions.addEventListener('change', changeEdition);
  window.addEventListener('pageshow', changeEdition);
  changeEdition();
}

// Both editions carry the same reviewed Open Scriptures word IDs. The order
// differs between languages. Leave both passages readable without scripting.
for (const passage of document.querySelectorAll('.passage[data-ref]')) {
  const notes = passage.querySelectorAll('[data-note]');
  const choices = passage.querySelectorAll('[data-word]');
  function selectWord(id) {
    for (const word of choices) {
      word.setAttribute('aria-pressed', String(word.dataset.word === id));
    }
    for (const note of notes) note.hidden = note.dataset.note !== id;
  }
  // An inline phrase can continue across lines, including on narrow screens.
  // The full phrase stays a single control with one accessible name.
  for (const word of choices) {
    const source = word.parentElement.classList.contains('original');
    word.id = (source ? 'original-' : 'berean-') + word.dataset.word;
    word.setAttribute('aria-describedby', (source ? 'berean-' : 'original-') + word.dataset.word);
    word.setAttribute('role', 'button');
    word.tabIndex = 0;
    word.addEventListener('click', () => selectWord(word.dataset.word));
    word.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) word.click();
      }
    });
  }
  selectWord(passage.querySelector('.original .match').dataset.word);
  passage.querySelector('.try-word').hidden = false;
}

const studyMenu = $('.study-nav .picks');
if (studyMenu) {
  const buttons = Array.from(studyMenu.querySelectorAll('button'));
  function showPassage(selected) {
    for (const button of buttons) {
      const current = button === selected;
      button.setAttribute('aria-pressed', String(current));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !current;
    }
  }
  // The support guide links straight to either example.
  function linkedPassage() {
    return buttons.find(button => location.hash === '#' + button.getAttribute('aria-controls'));
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      showPassage(button);
      if (linkedPassage()) history.replaceState(history.state, '', '#' + button.getAttribute('aria-controls'));
    });
  }
  showPassage(linkedPassage() || studyMenu.querySelector('[aria-pressed="true"]'));
  window.addEventListener('hashchange', () => {
    const linked = linkedPassage();
    if (linked) {
      showPassage(linked);
      studyMenu.scrollIntoView();
    }
  });
  studyMenu.hidden = false;
}
