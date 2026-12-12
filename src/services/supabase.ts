/**
 * Serviço de integração com o Backend Supabase no servidor AI Studio.
 * O frontend NÃO acessa diretamente as chaves secretas do Supabase;
 * todas as requisições passam pela API interna do app (/api/*).
 */

export interface BackendStatus {
  configured: boolean;
  hasUrl: boolean;
  hasKey: boolean;
  adminEmail: string;
}

let cachedStatus: BackendStatus = {
  configured: true,
  hasUrl: true,
  hasKey: true,
  adminEmail: 'evolutionfitnesstresrios@gmail.com',
};

let statusPromise: Promise<BackendStatus> | null = null;

export async function checkBackendStatus(): Promise<BackendStatus> {
  if (statusPromise) return statusPromise;

  statusPromise = fetch('/api/status')
    .then((res) => {
      if (!res.ok) throw new Error('Status HTTP ' + res.status);
      return res.json();
    })
    .then((data) => {
      cachedStatus = {
        configured: Boolean(data.configured),
        hasUrl: Boolean(data.hasUrl),
        hasKey: Boolean(data.hasKey),
        adminEmail: data.adminEmail || 'evolutionfitnesstresrios@gmail.com',
      };
      return cachedStatus;
    })
    .catch((err) => {
      console.warn('[Backend Status] Falha ao verificar status do servidor:', err);
      return cachedStatus;
    });

  return statusPromise;
}

// Inicia verificação assíncrona imediata
if (typeof window !== 'undefined') {
  checkBackendStatus().catch(() => {});
}

export const isSupabaseConfigured = (): boolean => {
  return cachedStatus.configured;
};

// Cliente nulo para evitar chamadas diretas no frontend
export const supabase = null;
