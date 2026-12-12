import { createClient, SupabaseClient, SupabaseClientOptions } from '@supabase/supabase-js';
import type { Request } from 'express';

export const ADMIN_EMAIL = 'evolutionfitnesstresrios@gmail.com';

function sanitizeSupabaseUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let clean = rawUrl.trim().replace(/^["'`]+|["'`]+$/g, '').trim();
  if (!clean || clean.length < 5) return '';

  if (/^(MY_SUPABASE_URL|YOUR_SUPABASE_URL|VITE_SUPABASE_URL|PLACEHOLDER|undefined|null)$/i.test(clean)) {
    return '';
  }

  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }

  try {
    const parsed = new URL(clean);
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.')) {
      return parsed.origin;
    }
  } catch {
    return '';
  }

  return '';
}

function sanitizeSupabaseAnonKey(rawKey?: string): string {
  if (!rawKey || typeof rawKey !== 'string') return '';
  const clean = rawKey.trim().replace(/^["'`]+|["'`]+$/g, '').trim();
  if (!clean || clean.length < 10) return '';
  if (/^(MY_SUPABASE_ANON_KEY|YOUR_SUPABASE_KEY|ANON_KEY|PLACEHOLDER|undefined|null)$/i.test(clean)) {
    return '';
  }
  return clean;
}

export function getSupabaseServerConfig(): { url: string; anonKey: string; isConfigured: boolean } {
  const rawUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const rawKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';

  const url = sanitizeSupabaseUrl(rawUrl);
  const anonKey = sanitizeSupabaseAnonKey(rawKey);
  const isConfigured = Boolean(url && anonKey);

  return { url, anonKey, isConfigured };
}

export function isServerSupabaseConfigured(): boolean {
  return getSupabaseServerConfig().isConfigured;
}

interface VerifiedSessionUser {
  id: string;
  email: string;
  displayName: string;
}

interface CachedTokenEntry {
  user: VerifiedSessionUser;
  expiresAt: number;
}

// Cache em memória de tokens validados para evitar re-requisições externas a cada chamada de API
const verifiedTokensCache = new Map<string, CachedTokenEntry>();

export function registerVerifiedToken(
  token: string,
  user: { id: string; email?: string; user_metadata?: any }
): void {
  const userEmail = (user.email || ADMIN_EMAIL).toLowerCase().trim();
  const displayName =
    (user.user_metadata?.full_name as string) ||
    (user.user_metadata?.name as string) ||
    'Administrador Evolution';

  verifiedTokensCache.set(token, {
    user: {
      id: user.id,
      email: userEmail,
      displayName,
    },
    // Expira o cache local em 30 minutos
    expiresAt: Date.now() + 30 * 60 * 1000,
  });
}

export function invalidateVerifiedToken(token: string): void {
  verifiedTokensCache.delete(token);
}

/**
 * Cria o cliente Supabase no servidor.
 * Se um accessToken de sessão for fornecido, anexa o cabeçalho Authorization
 * para que o Supabase aplique todas as políticas RLS configuradas para aquele usuário.
 * Nunca utiliza a service_role key.
 */
export function getServerSupabaseClient(accessToken?: string): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseServerConfig();
  if (!isConfigured) return null;

  try {
    const fetchWithTimeout: typeof fetch = (input, init) => {
      const controller = new AbortController();
      // 12 segundos para tolerar latência de rede e cold start do Supabase
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      if (init?.signal) {
        init.signal.addEventListener('abort', () => controller.abort());
      }

      return fetch(input, { ...init, signal: controller.signal }).finally(() => {
        clearTimeout(timeoutId);
      });
    };

    const options: SupabaseClientOptions<'public'> = {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: fetchWithTimeout,
        ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
      },
    };

    return createClient(url, anonKey, options);
  } catch (err) {
    console.error('[Server Supabase] Erro ao instanciar cliente:', err);
    return null;
  }
}

/**
 * Decodifica o payload do JWT sem validar assinatura (usado para extrair claims e email do admin).
 */
function parseJwtPayload(token: string): { sub?: string; email?: string; exp?: number; user_metadata?: any } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = Buffer.from(base64, 'base64').toString('utf-8');
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

/**
 * Extrai o token de autenticação de cabeçalhos ou cookies e valida
 * se pertence ao usuário administrador oficial.
 */
export async function authenticateAdminRequest(
  req: Request
): Promise<{ user: { id: string; email: string; displayName?: string }; token: string } | null> {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;
  const cookieToken = (req as any).cookies?.sb_access_token;
  const token = bearerToken || cookieToken;

  if (!token) {
    return null;
  }

  // 1. Verifica no cache de tokens recentemente validados
  const cached = verifiedTokensCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      user: cached.user,
      token,
    };
  }

  const supabase = getServerSupabaseClient();
  if (!supabase) {
    // Se o cliente não pode ser instanciado mas o token é JWT do admin válido
    const payload = parseJwtPayload(token);
    if (
      payload &&
      payload.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      payload.exp &&
      payload.exp * 1000 > Date.now()
    ) {
      return {
        user: {
          id: payload.sub || 'admin',
          email: payload.email,
          displayName:
            payload.user_metadata?.full_name ||
            payload.user_metadata?.name ||
            'Administrador Evolution',
        },
        token,
      };
    }
    return null;
  }

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      const errorMsg = error?.message || '';
      const isConnectionError =
        errorMsg.toLowerCase().includes('fetch failed') ||
        errorMsg.toLowerCase().includes('network') ||
        errorMsg.toLowerCase().includes('timeout') ||
        errorMsg.toLowerCase().includes('enotfound');

      // Se falhou por instabilidade de rede mas o token possui JWT válido do admin oficial
      if (isConnectionError) {
        const payload = parseJwtPayload(token);
        if (
          payload &&
          payload.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
          payload.exp &&
          payload.exp * 1000 > Date.now()
        ) {
          const verifiedUser = {
            id: payload.sub || 'admin',
            email: payload.email,
            displayName:
              payload.user_metadata?.full_name ||
              payload.user_metadata?.name ||
              'Administrador Evolution',
          };
          registerVerifiedToken(token, { id: verifiedUser.id, email: verifiedUser.email });
          return {
            user: verifiedUser,
            token,
          };
        }
      }

      verifiedTokensCache.delete(token);
      return null;
    }

    const userEmail = (user.email || '').toLowerCase().trim();
    if (userEmail !== ADMIN_EMAIL.toLowerCase()) {
      return null;
    }

    const displayName =
      (user.user_metadata?.full_name as string) ||
      (user.user_metadata?.name as string) ||
      'Administrador Evolution';

    const verifiedUser = {
      id: user.id,
      email: user.email || ADMIN_EMAIL,
      displayName,
    };

    // Salva no cache para respostas subsequentes instantâneas
    registerVerifiedToken(token, user);

    return {
      user: verifiedUser,
      token,
    };
  } catch (err: any) {
    console.error('[Server Supabase] Erro ao validar token do usuário:', err);
    // Em caso de exceção de rede não tratada, verifica o JWT estruturado
    const payload = parseJwtPayload(token);
    if (
      payload &&
      payload.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      payload.exp &&
      payload.exp * 1000 > Date.now()
    ) {
      return {
        user: {
          id: payload.sub || 'admin',
          email: payload.email,
          displayName:
            payload.user_metadata?.full_name ||
            payload.user_metadata?.name ||
            'Administrador Evolution',
        },
        token,
      };
    }
    return null;
  }
}
