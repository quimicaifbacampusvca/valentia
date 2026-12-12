import { FAMILIES } from './card-contract.js';

/** Ordem meramente gráfica; a rotação não altera o símbolo de Lewis. */
export const SIDES = Object.freeze(['direita', 'topo', 'esquerda', 'base']);

/**
 * Distribuição convencional de pontos para um átomo neutro representativo.
 * Não representa orbitais reais nem determina a quantidade de ligações.
 */
export function conventionalLewis(valence) {
  if (!Number.isInteger(valence) || valence < 1 || valence > 7) {
    throw new Error('Lewis: valência fora do escopo do Valentia.');
  }

  const positions = Array.from({ length: valence }, (_, index) => SIDES[index % SIDES.length]);
  return countPositions(positions);
}

function countPositions(positions) {
  return Object.fromEntries(SIDES.map((side) => [side, positions.filter((p) => p === side).length]));
}

function occupancySignature(counts) {
  return Object.values(counts).sort((a, b) => a - b).join(',');
}

/**
 * Avalia a variante gráfica oficial sem alterar sua identidade ou seu desenho.
 * A concentração à direita é uma propriedade lúdica, não uma ordem de ligação.
 */
export function describeVariant(card) {
  const valence = card.eletrons_valencia;
  const expected = FAMILIES.indexOf(card.familia) + 1;
  const positions = card.posicoes_eletrons;
  if (
    expected === 0 ||
    valence !== expected ||
    !Array.isArray(positions) ||
    positions.length !== valence ||
    positions.some((side) => !SIDES.includes(side))
  ) {
    throw new Error(`Lewis: dados inconsistentes em ${card.id}.`);
  }

  const layout = countPositions(positions);
  const conventional = conventionalLewis(valence);
  if (card.eletrons_a_direita !== layout.direita) {
    throw new Error(`Lewis: contagem à direita inconsistente em ${card.id}.`);
  }

  const diagnostics = [];
  if (Object.values(layout).some((n) => n > 2)) {
    diagnostics.push('mais-de-dois-pontos-no-lado');
  }
  const matchesConvention = occupancySignature(layout) === occupancySignature(conventional);
  if (!matchesConvention) diagnostics.push('distribuicao-ludica-nao-convencional');

  return {
    cardId: card.id,
    symbol: card.simbolo,
    valence,
    conventional,
    gameLayout: layout,
    rightFacing: layout.direita,
    matchesConvention,
    diagnostics,
  };
}

export function auditLewisCatalog(cards) {
  const variants = cards.map(describeVariant);
  return {
    total: variants.length,
    conventionalCount: variants.filter((v) => v.matchesConvention).length,
    nonConventionalCount: variants.filter((v) => !v.matchesConvention).length,
    diagnostics: variants.filter((v) => v.diagnostics.length > 0),
    variants,
  };
}
