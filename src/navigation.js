const open = document.querySelector('#menu-open'),
  close = document.querySelector('#menu-close'),
  dialog = document.querySelector('#game-menu');
if (open && close && dialog) {
  open.addEventListener('click', () => {
    dialog.showModal();
    open.setAttribute('aria-expanded', 'true');
    close.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    open.setAttribute('aria-expanded', 'false');
    open.focus({ preventScroll: true });
  });
}
