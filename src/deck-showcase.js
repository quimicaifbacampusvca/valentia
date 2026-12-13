const root = document.querySelector('.deck-showcase'),
  cards = [...root.querySelectorAll('.deck-preview-card')],
  fan = root.querySelector('.deck-fixed-fan'),
  toggle = root.querySelector('#preview-toggle'),
  preview = root.querySelector('#deck-preview');
let chosen = cards.find(c => c.getAttribute('aria-pressed') === 'true') ?? cards[0],
  hover = null,
  focused = null;
function update() {
  const active = hover ?? focused ?? chosen;
  for (const c of cards) {
    c.dataset.highlighted = String(c === active);
    c.setAttribute('aria-pressed', String(c === chosen));
  }
  root.querySelector('#preview-family').textContent = 'Família ' + active.dataset.family;
  root.querySelector('#preview-name').textContent = active.dataset.name;
  root.querySelector('#preview-inspect').href =
    'baralho.html?carta=' + encodeURIComponent(active.dataset.id);
}
for (const c of cards) {
  c.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      hover = c;
      update();
    }
  });
  c.addEventListener('focus', () => {
    if (c.matches(':focus-visible')) {
      focused = c;
      update();
    }
  });
  c.addEventListener('blur', () => {
    focused = null;
    update();
  });
  c.addEventListener('click', () => {
    chosen = c;
    hover = null;
    focused = null;
    update();
  });
}
fan.addEventListener('pointerleave', () => {
  hover = null;
  update();
});
toggle.addEventListener('click', () => {
  const expanded = preview.dataset.expanded !== 'true';
  preview.dataset.expanded = String(expanded);
  toggle.setAttribute('aria-expanded', String(expanded));
  toggle.setAttribute('aria-label', expanded ? 'Recolher prévia do baralho' : 'Expandir prévia do baralho');
});
update();
