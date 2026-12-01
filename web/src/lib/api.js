const TOKEN_KEY = 'taskflow_token';
const SERVER_KEY = 'taskflow_server';

export const isDesktop = window.location.protocol === 'taskflow:';

export function getServer() {
  return isDesktop ? (localStorage.getItem(SERVER_KEY) || '') : '';
}

export function hasServer() {
  return !isDesktop || Boolean(getServer());
}

export function saveServer(value) {
  const address = value.trim().replace(/\/+$/, '');
  const url = new URL(address);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!['https:', 'http:'].includes(url.protocol) || (url.protocol === 'http:' && !local)) {
    throw new Error('Utiliza HTTPS, o HTTP únicamente para localhost.');
  }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Ingresa solo la dirección principal, por ejemplo https://tu-app.onrender.com');
  }
  localStorage.setItem(SERVER_KEY, url.origin);
  localStorage.removeItem(TOKEN_KEY);
  return url.origin;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function request(path, { method = 'GET', body, token = getToken(), base } = {}) {
  const origin = base === undefined ? getServer() : base;
  const url = `${origin}/api${path}`;
  let response;
  if (isDesktop && window.taskflowDesktop?.request) {
    let result;
    try { result = await window.taskflowDesktop.request({ url, method, body, token }); }
    catch { throw new Error('No se pudo conectar con el servidor. Verifica la conexión y la dirección configurada.'); }
    response = { ok: result.ok, status: result.status, json: async () => JSON.parse(result.body) };
  } else {
    try {
      response = await fetch(url, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {})
      });
    } catch {
      throw new Error('No se pudo conectar con el servidor. Verifica la conexión y la dirección configurada.');
    }
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Error de servidor (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}
