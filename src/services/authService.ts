import { AdminUser } from '../types';

const LOCAL_ADMIN_KEY = 'evolution_fitness_admin_session';
const LOCAL_TOKEN_KEY = 'evolution_fitness_auth_token';

export function getLocalAdminSession(): AdminUser | null {
  try {
    const token = localStorage.getItem(LOCAL_TOKEN_KEY);
    if (!token) {
      return null;
    }
    const raw = localStorage.getItem(LOCAL_ADMIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export const getCurrentUser = getLocalAdminSession;

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getAuthHeaders(): HeadersInit {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function setLocalAdminSession(user: AdminUser | null, token?: string | null) {
  if (user && token) {
    localStorage.setItem(LOCAL_ADMIN_KEY, JSON.stringify(user));
    localStorage.setItem(LOCAL_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(LOCAL_ADMIN_KEY);
    localStorage.removeItem(LOCAL_TOKEN_KEY);
  }
  window.dispatchEvent(new CustomEvent('evolution_auth_changed', { detail: user }));
}

/**
 * Realiza o login administrativo através da API interna do app (/api/auth/login).
 * O backend se comunica com o Supabase Auth preservando todas as credenciais no servidor.
 */
export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  const cleanEmail = email.trim().toLowerCase();

  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      email: cleanEmail,
      password,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success) {
    const errorMsg = data.error || 'Falha na autenticação. Verifique seu e-mail e senha.';
    throw new Error(errorMsg);
  }

  const adminUser: AdminUser = {
    uid: data.user.uid,
    email: data.user.email || cleanEmail,
    displayName: data.user.displayName || 'Administrador Evolution',
    role: 'admin',
  };

  setLocalAdminSession(adminUser, data.token);
  return adminUser;
}

/**
 * Encerra a sessão administrativa através da API interna (/api/auth/logout).
 */
export async function logoutAdmin(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
  } catch (err) {
    console.warn('Aviso ao efetuar logout remoto:', err);
  } finally {
    setLocalAdminSession(null, null);
  }
}

/**
 * Inscreve o componente às alterações de estado de autenticação.
 * Valida a sessão com o servidor em segundo plano e notifica mudanças.
 */
export function subscribeToAuth(callback: (user: AdminUser | null) => void): () => void {
  // 1. Notifica imediatamente com a sessão em cache local para hidratação instantânea
  callback(getLocalAdminSession());

  // 2. Valida a sessão com a API do servidor
  fetch('/api/auth/session', {
    headers: getAuthHeaders(),
    credentials: 'include',
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.authenticated && data.user) {
        const adminUser: AdminUser = {
          uid: data.user.uid,
          email: data.user.email,
          displayName: data.user.displayName || 'Administrador Evolution',
          role: 'admin',
        };
        setLocalAdminSession(adminUser, data.token || getAuthToken());
        callback(adminUser);
      } else {
        // Se a sessão expirou no servidor, limpa o estado
        setLocalAdminSession(null, null);
        callback(null);
      }
    })
    .catch((err) => {
      console.warn('Verificação de sessão em segundo plano:', err);
    });

  // 3. Ouve eventos locais de mudança de sessão
  const handleAuthChange = (e: Event) => {
    const customEvent = e as CustomEvent<AdminUser | null>;
    callback(customEvent.detail ?? null);
  };

  window.addEventListener('evolution_auth_changed', handleAuthChange);
  return () => {
    window.removeEventListener('evolution_auth_changed', handleAuthChange);
  };
}

export const onAuthChange = subscribeToAuth;

/**
 * Envia o e-mail de recuperação de senha pelo Supabase Auth.
 */
export async function requestPasswordReset(email: string): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();

  // URL canônica da aplicação SEM hash (#), em conformidade estrita com o Supabase Auth
  const appOrigin = window.location.origin;
  const redirectUrl = `${appOrigin}/?type=recovery`;

  const response = await fetch('/api/auth/reset-password-request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({
      email: cleanEmail,
      redirectTo: redirectUrl,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Falha ao solicitar recuperação de senha.');
  }

  return data.message || 'Link de recuperação enviado com sucesso!';
}

/**
 * Atualiza a senha no Supabase Auth usando o token de recuperação ou sessão ativa.
 */
export async function updatePasswordWithRecovery(
  password: string,
  recoveryToken?: string | null
): Promise<string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (recoveryToken) {
    headers['Authorization'] = `Bearer ${recoveryToken}`;
  }

  const response = await fetch('/api/auth/update-password', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      password,
      token: recoveryToken || undefined,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Falha ao atualizar senha no Supabase.');
  }

  return data.message || 'Senha alterada com sucesso!';
}

/**
 * Troca código de recuperação (PKCE) por access_token se aplicável.
 */
export async function exchangeCodeForRecovery(code: string): Promise<string> {
  const response = await fetch('/api/auth/exchange-code', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ code }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success || !data.token) {
    throw new Error(data.error || 'Código de autorização inválido ou expirado.');
  }

  return data.token;
}

