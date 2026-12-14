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

// Consulta permanente da minuta, sem solicitar consentimento durante a partida.
if(dialog){const menu=dialog.querySelector('nav');if(menu&&!menu.querySelector('a[href="privacidade.html"]')){const section=document.createElement('section'),h=document.createElement('h3'),link=document.createElement('a');h.textContent='Privacidade';link.href='privacidade.html';link.textContent='Dados e consentimento';section.append(h,link);menu.append(section);}}
