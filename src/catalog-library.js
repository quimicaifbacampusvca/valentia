const norm = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
export async function loadCatalog(fetcher) {
  const lists = await Promise.all(
    Array.from({ length: 7 }, async (_, i) => {
      const family = i + 1 + 'A',
        base = 'assets/cartas/' + family + '/';
      const r = await fetcher(base + 'catalogo_' + family + '.json');
      if (!r.ok) throw Error('Não foi possível carregar ' + family);
      const rows = await r.json();
      if (!Array.isArray(rows)) throw Error('Catálogo inválido: ' + family);
      return rows.map((c) => ({ ...c, frontUrl: base + c.frente, backUrl: base + c.arte_verso }));
    }),
  );
  return lists.flat();
}
export function filterCatalog(all, { family = '', query = '', back = '' } = {}) {
  const term = norm(query);
  return all.filter(
    (c) =>
      (!family || c.familia === family) &&
      (!back || c.classe === back) &&
      (!term ||
        norm(c.nome).includes(term) ||
        norm(c.simbolo).includes(term) ||
        String(c.numero_atomico) === term),
  );
}
