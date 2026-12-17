import { config } from './online-config.js';
import { isValentiaConfig } from './project-guard.js';
const { url, key } = config;
const slot = 'valentia.session.' + url;
let session;
try {
  session = JSON.parse(sessionStorage.getItem(slot) || 'null');
} catch {}
async function request(path, body, token) {
  const r = await fetch(url + path, {
    method: 'POST',
    headers: {
      apikey: key,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) {
    const error=Error(data.error_description || data.msg || data.message || data.error || 'Falha de conexão');
    error.status=r.status;
    throw error;
  }
  return data;
}
export const configured = isValentiaConfig(config);
async function login() {
  if (!configured)
    throw Error('Configuração online inválida: use exclusivamente o projeto Valentia.');
  if (session?.access_token && session.expires_at > Date.now() / 1000 + 60) return;
  if (session?.refresh_token) {
    session = await request('/auth/v1/token?grant_type=refresh_token', {
      refresh_token: session.refresh_token,
    });
  } else session = await request('/auth/v1/signup', {});
  if (!session.access_token) throw Error('Autenticação anônima indisponível.');
  session.expires_at =
    session.expires_at || Math.floor(Date.now() / 1000) + (session.expires_in || 3600);
  sessionStorage.setItem(slot, JSON.stringify(session));
}
export async function rpc(action, code, payload = {}, revision = null) {
  await login();
  return request(
    '/functions/v1/valentia-room',
    { action, code, payload, revision },
    session.access_token,
  );
}
