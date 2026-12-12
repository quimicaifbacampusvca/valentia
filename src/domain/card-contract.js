/**
 * Contrato de leitura do catálogo oficial v1.
 * Não valida a viabilidade química de uma ligação, nem modifica as artes.
 */
export const FAMILIES = Object.freeze(['1A', '2A', '3A', '4A', '5A', '6A', '7A']);
export const GROUP_BY_FAMILY = Object.freeze({
  '1A': 1,
  '2A': 2,
  '3A': 13,
  '4A': 14,
  '5A': 15,
  '6A': 16,
  '7A': 17,
});
const ATOMIC_NUMBERS = {
  '1A': [1, 3, 11, 19, 37, 55, 87],
  '2A': [4, 12, 20, 38, 56, 88],
  '3A': [5, 13, 31, 49, 81],
  '4A': [6, 14, 32, 50, 82],
  '5A': [7, 15, 33, 51, 83],
  '6A': [8, 16, 34, 52, 84],
  '7A': [9, 17, 35, 53, 85],
};
const HINT_COUNTS = { simples: 1, duplo: 2, enigmatico: 7 };

function requireField(condition, id, field) {
  if (!condition) throw new Error(`Carta ${id}: campo inválido — ${field}.`);
}

function isAssetPath(value, directory) {
  return (
    typeof value === 'string' &&
    new RegExp('^' + directory + '/[A-Za-z0-9_-]+\\.webp$').test(value)
  );
}

/**
 * Converte somente as diferenças de representação entre os catálogos.
 * Mantém campos adicionais da fonte, inclusive status de validação.
 */
export function normalizeCard(raw, family) {
  const id = raw?.id ?? '(sem ID)';
  requireField(raw && typeof raw === 'object' && !Array.isArray(raw), id, 'registro');
  requireField(FAMILIES.includes(family) && raw.familia === family, id, 'familia');
  requireField(typeof id === 'string' && /^\d{3}-\d{2}$/.test(id), id, 'id');
  requireField(
    ATOMIC_NUMBERS[family].includes(raw.numero_atomico) &&
      id.slice(0, 3) === String(raw.numero_atomico).padStart(3, '0'),
    id,
    'numero_atomico',
  );
  requireField(typeof raw.simbolo === 'string' && /^[A-Z][a-z]?$/.test(raw.simbolo), id, 'simbolo');
  requireField(typeof raw.nome === 'string' && raw.nome.trim().length > 0, id, 'nome');
  const group = GROUP_BY_FAMILY[family];
  requireField(raw.grupo === undefined || raw.grupo === group, id, 'grupo');
  requireField(raw.eletrons_valencia === FAMILIES.indexOf(family) + 1, id, 'eletrons_valencia');
  const positions = raw.posicoes_eletrons ?? [raw.posicao_eletron];
  requireField(
    Array.isArray(positions) &&
      positions.length === raw.eletrons_valencia &&
      positions.every((p) => ['direita', 'topo', 'base', 'esquerda'].includes(p)),
    id,
    'posicoes_eletrons',
  );
  const right = positions.filter((p) => p === 'direita').length;
  requireField(raw.eletrons_a_direita === undefined || raw.eletrons_a_direita === right, id, 'eletrons_a_direita');
  const hints = raw.familias_possiveis;
  requireField(
    Object.hasOwn(HINT_COUNTS, raw.classe) &&
      Array.isArray(hints) &&
      hints.length === HINT_COUNTS[raw.classe] &&
      new Set(hints).size === hints.length &&
      hints.includes(family) &&
      hints.every((f) => FAMILIES.includes(f)),
    id,
    'familias_possiveis',
  );
  requireField(typeof raw.verso === 'string' && raw.verso.length > 0, id, 'verso');
  requireField(Array.isArray(raw.abordagens) &&
    (raw.abordagens.length > 0 || raw.validacao === 'pendente') &&
    raw.abordagens.every((a) => ['metalica', 'ionica', 'covalente'].includes(a)), id, 'abordagens');
  requireField(isAssetPath(raw.frente, 'frentes'), id, 'frente');
  requireField(isAssetPath(raw.arte_verso, 'versos'), id, 'arte_verso');
  requireField(raw.camada === undefined || isAssetPath(raw.camada, 'camadas'), id, 'camada');
  const base = `assets/cartas/${family}/`;
  return {
    ...raw,
    grupo: group,
    posicoes_eletrons: [...positions],
    eletrons_a_direita: right,
    familias_possiveis: [...hints],
    abordagens: [...raw.abordagens],
    frontUrl: base + raw.frente,
    backUrl: base + raw.arte_verso,
  };
}

export function validateCatalog(cards) {
  if (!Array.isArray(cards) || cards.length !== 98) throw new Error('Catálogo: esperado total de 98 cartas.');
  if (new Set(cards.map((c) => c.id)).size !== 98) throw new Error('Catálogo: IDs duplicados.');
  if (new Set(cards.map((c) => c.numero_atomico)).size !== 38) throw new Error('Catálogo: esperado total de 38 elementos.');
  for (const family of FAMILIES) {
    if (cards.filter((c) => c.familia === family).length !== 14) {
      throw new Error(`Catálogo: esperado total de 14 cartas em ${family}.`);
    }
  }
  return cards;
}
