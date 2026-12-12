import { Router } from 'express';
import { getSupabaseServerConfig, ADMIN_EMAIL } from '../supabaseServer';

export const statusRouter = Router();

/**
 * GET /api/status
 * Retorna o status de configuração do Supabase no ambiente de servidor do AI Studio.
 * Não expõe segredos nem chaves completas para o cliente.
 */
statusRouter.get('/', (_req, res) => {
  const { url, anonKey, isConfigured } = getSupabaseServerConfig();

  return res.json({
    configured: isConfigured,
    hasUrl: Boolean(url),
    hasKey: Boolean(anonKey),
    urlMasked: url ? url.replace(/(https?:\/\/).*/, '$1***.supabase.co') : '',
    adminEmail: ADMIN_EMAIL,
    serverTime: new Date().toISOString(),
  });
});
