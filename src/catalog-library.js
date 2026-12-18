import {officialStock as stock92} from './domain/stock-92.js';
export async function loadPlayingDeck(fetcher){return stock92.map(c=>({...c,familias_possiveis:[...c.familias_possiveis],abordagens:[...c.abordagens],posicoes_eletrons:[...c.posicoes_eletrons]}));}
import { FAMILIES, normalizeCard, validateCatalog } from './domain/card-contract.js';

import {expandedStock} from './domain/stock-156.js';

// loadCatalog preserva as 98 variantes históricas para auditorias e simulações.
export async function loadOfficialStock(fetcher){
 const base=await loadCatalog(fetcher),response=await fetcher('assets/cartas/variantes-aprovadas.json');
 if(!response.ok)throw Error('Não foi possível carregar as variantes homologadas.');
 return expandedStock(base,await response.json()).stock;
}

const norm = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

export async function loadCatalog(fetcher) {
  const lists = await Promise.all(
    FAMILIES.map(async (family) => {
      const response = await fetcher(`assets/cartas/${family}/catalogo_${family}.json`);
      if (!response.ok) throw new Error('Não foi possível carregar ' + family);
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error('Catálogo inválido: ' + family);
      return rows.map((card) => normalizeCard(card, family));
    }),
  );
  return validateCatalog(lists.flat());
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
