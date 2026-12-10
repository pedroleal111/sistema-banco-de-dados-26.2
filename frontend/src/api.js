const TOKEN_KEY = 'uema_equip_token';
const USER_KEY = 'uema_equip_user';

export function getSavedSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;
    return { token, usuario: JSON.parse(rawUser) };
  } catch {
    return null;
  }
}

export function saveSession(token, usuario) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(usuario));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function apiFetch(path, options = {}) {
  const session = getSavedSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { erro: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && path !== '/api/auth/login') {
      clearSession();
      window.dispatchEvent(new Event('uema-session-expired'));
    }
    throw new Error(payload?.erro || `Erro HTTP ${response.status}`);
  }

  return payload;
}
