import { loadPlayingDeck, filterCatalog } from './catalog-library.js';
const family = document.querySelector('#family'),
  search = document.querySelector('#search'),
  back = document.querySelector('#back-type'),
  cards = document.querySelector('#cards'),
  count = document.querySelector('#count'),
  dialog = document.querySelector('#inspect'),
  prev = document.querySelector('#detail-prev'),
  next = document.querySelector('#detail-next');
try {
  const all = await loadPlayingDeck(fetch);
  let items = [],
    index = 0;
  function inspect(i) {
    if (i < 0 || i >= items.length) return;
    index = i;
    const c = items[i];
    document.querySelector('#detail-title').textContent = c.nome + ' — ' + c.simbolo;
    document.querySelector('#detail-front').src = c.frontUrl;
    document.querySelector('#detail-back').src = c.backUrl;
    document.querySelector('#detail-position').textContent = i + 1 + ' / ' + items.length;
    prev.disabled = i === 0;
    next.disabled = i === items.length - 1;
    if (!dialog.open) dialog.showModal();
  }
  function render() {
    items = filterCatalog(all, { family: family.value, query: search.value, back: back.value });
    count.textContent = items.length + ' de ' + all.length + ' cartas do baralho oficial';
    cards.replaceChildren();
    for (const [i, c] of items.entries()) {
      const b = document.createElement('button');
      b.className = 'library-item';
      b.type = 'button';
      b.dataset.id = c.id;
      const img = document.createElement('img');
      img.src = c.frontUrl;
      img.alt = c.nome + ' — ' + c.simbolo;
      img.loading = 'lazy';
      const label = document.createElement('small');
      label.textContent = c.nome + ' · ' + c.familia;
      b.append(img, label);
      b.onclick = () => inspect(i);
      cards.append(b);
    }
  }
  prev.onclick = () => inspect(index - 1);
  next.onclick = () => inspect(index + 1);
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      inspect(index + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  family.addEventListener('change', render);
  back.addEventListener('change', render);
  search.addEventListener('input', render);
  render();
  const id = new URLSearchParams(location.search).get('carta');
  if (id) {
    const i = items.findIndex((c) => c.id === id);
    if (i >= 0) inspect(i);
  }
} catch (e) {
  count.textContent = e.message;
}
