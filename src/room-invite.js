// Adaptado de roomInvite.ts do Raízes da Matéria. Valentia usa 10 caracteres.
export function roomCodeFrom(input) {
  const s = String(input ?? '').trim();
  if (/^[0-9a-f]{10}$/i.test(s)) return s.toUpperCase();
  return s.match(/(?:#|[?&])sala=([0-9a-f]{10})(?:&|$)/i)?.[1]?.toUpperCase() ?? '';
}
export function invitationUrl(href, code) {
  const valid = roomCodeFrom(code);
  if (!valid) throw Error('Código inválido.');
  const url = new URL('online.html', href);
  url.hash = 'sala=' + valid;
  return url.href;
}
