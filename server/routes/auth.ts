import { Router } from 'express';
import {
  getServerSupabaseClient,
  getSupabaseServerConfig,
  isServerSupabaseConfigured,
  ADMIN_EMAIL,
  authenticateAdminRequest,
  registerVerifiedToken,
  invalidateVerifiedToken,
} from '../supabaseServer';

export const authRouter = Router();

/**
 * POST /api/auth/login
 * Realiza autenticação no Supabase Auth no servidor.
 * Permite estritamente o usuário evolutionfitnesstresrios@gmail.com.
 * Configura cookie HttpOnly seguro e retorna o token e dados do usuário.
 */
authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'E-mail e senha são obrigatórios.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Restrição estrita: somente o administrador oficial
    if (cleanEmail !== ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: `Acesso restrito ao administrador oficial (${ADMIN_EMAIL}).`,
      });
    }

    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'Supabase não está configurado no servidor. Verifique as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no AI Studio.',
      });
    }

    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: 'Falha ao inicializar cliente Supabase no servidor.',
      });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: String(password),
    });

    if (error || !data.user || !data.session) {
      const errorMsg = error?.message || '';
      console.warn('[Server Auth] Falha no login do Supabase:', errorMsg);

      if (errorMsg.toLowerCase().includes('invalid login credentials')) {
        return res.status(401).json({
          success: false,
          error: 'Credenciais inválidas. Verifique seu e-mail e senha.',
        });
      }

      if (errorMsg.toLowerCase().includes('email not confirmed')) {
        return res.status(403).json({
          success: false,
          error: 'E-mail do administrador ainda não confirmado no Supabase.',
        });
      }

      if (
        errorMsg.toLowerCase().includes('fetch failed') ||
        errorMsg.toLowerCase().includes('network') ||
        errorMsg.toLowerCase().includes('enotfound')
      ) {
        return res.status(503).json({
          success: false,
          error: 'Não foi possível conectar ao servidor de autenticação do Supabase. Verifique a conexão com a nuvem.',
        });
      }

      return res.status(401).json({
        success: false,
        error: errorMsg || 'Falha na autenticação. Verifique suas credenciais.',
      });
    }

    const user = data.user;
    const session = data.session;

    const adminUser = {
      uid: user.id,
      email: user.email || cleanEmail,
      displayName:
        (user.user_metadata?.full_name as string) ||
        (user.user_metadata?.name as string) ||
        'Administrador Evolution',
      role: 'admin' as const,
    };

    // Salva token verificado no cache do servidor para validações ultra-rápidas
    registerVerifiedToken(session.access_token, user);

    // Configura cookie seguro para manter a sessão no navegador (incluindo em iframes)
    res.cookie('sb_access_token', session.access_token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.json({
      success: true,
      user: adminUser,
      token: session.access_token,
      expiresAt: session.expires_at,
    });
  } catch (err: any) {
    console.error('[Server Auth] Exceção durante login:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno no servidor ao processar autenticação.',
    });
  }
});

/**
 * POST /api/auth/logout
 * Encerra a sessão no Supabase e remove o cookie.
 */
authRouter.post('/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;
    const cookieToken = req.cookies?.sb_access_token;
    const token = bearerToken || cookieToken;

    if (token) {
      invalidateVerifiedToken(token);
      const supabase = getServerSupabaseClient(token);
      if (supabase) {
        await supabase.auth.signOut().catch(() => {});
      }
    }

    res.clearCookie('sb_access_token', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
    });

    return res.json({ success: true });
  } catch (err: any) {
    console.warn('[Server Auth] Aviso ao encerrar sessão:', err?.message);
    res.clearCookie('sb_access_token', { path: '/' });
    return res.json({ success: true });
  }
});

/**
 * GET /api/auth/session
 * Retorna o estado atual da sessão do administrador.
 */
authRouter.get('/session', async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);

    if (!auth) {
      return res.json({
        authenticated: false,
        user: null,
      });
    }

    return res.json({
      authenticated: true,
      user: {
        uid: auth.user.id,
        email: auth.user.email,
        displayName: auth.user.displayName,
        role: 'admin',
      },
      token: auth.token,
    });
  } catch (err) {
    return res.json({
      authenticated: false,
      user: null,
    });
  }
});

/**
 * Determina a URL canônica de redirecionamento da aplicação sem fragmento hash,
 * garantindo compatibilidade estrita com a RFC 6749 e o Supabase Auth,
 * evitando redirecionamento para localhost:3000 em ambientes de nuvem.
 */
function resolveCanonicalAppRedirect(req: any, clientRedirect?: string): string {
  // 1. Se o cliente enviou uma URL válida, limpa qualquer hash (#...)
  if (clientRedirect && typeof clientRedirect === 'string') {
    const withoutHash = clientRedirect.split('#')[0].trim();
    if (withoutHash.startsWith('http') && !withoutHash.includes('localhost:3000')) {
      try {
        const urlObj = new URL(withoutHash);
        if (!urlObj.searchParams.has('type')) {
          urlObj.searchParams.set('type', 'recovery');
        }
        return urlObj.toString();
      } catch {
        return withoutHash;
      }
    }
  }

  // 2. Extrai de cabeçalhos de proxy (Cloud Run / Nginx)
  const forwardedHost =
    (req.headers['x-forwarded-host'] as string) ||
    req.get('host');
  const forwardedProto =
    (req.headers['x-forwarded-proto'] as string) ||
    req.protocol ||
    'https';

  if (forwardedHost && !forwardedHost.includes('localhost:3000')) {
    return `${forwardedProto}://${forwardedHost}/?type=recovery`;
  }

  // 3. Extrai de Origin ou Referer
  const originHeader = req.get('origin') || req.get('referer');
  if (originHeader && originHeader.startsWith('http') && !originHeader.includes('localhost:3000')) {
    try {
      const parsed = new URL(originHeader);
      return `${parsed.protocol}//${parsed.host}/?type=recovery`;
    } catch {}
  }

  // 4. Se a variável APP_URL estiver injetada no ambiente Cloud Run
  if (process.env.APP_URL && !process.env.APP_URL.includes('localhost:3000')) {
    const base = process.env.APP_URL.replace(/\/+$/, '');
    return `${base}/?type=recovery`;
  }

  // 5. Fallback para dev local
  if (clientRedirect) {
    return clientRedirect.split('#')[0].trim();
  }

  return `${req.protocol}://${req.get('host')}/?type=recovery`;
}

/**
 * POST /api/auth/reset-password-request
 * Envia o e-mail de recuperação de senha pelo Supabase Authentication.
 * Restrito estritamente ao e-mail oficial: evolutionfitnesstresrios@gmail.com
 */
authRouter.post('/reset-password-request', async (req, res) => {
  try {
    const { email, redirectTo } = req.body || {};

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'O e-mail é obrigatório.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Restrição estrita de segurança: somente o administrador oficial
    if (cleanEmail !== ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: `Apenas o e-mail oficial do administrador (${ADMIN_EMAIL}) pode solicitar a recuperação de senha.`,
      });
    }

    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'Supabase não está configurado no servidor.',
      });
    }

    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: 'Falha ao inicializar o cliente Supabase no servidor.',
      });
    }

    // Resolve a URL de redirecionamento canônica SEM fragmentos de hash (#)
    const targetRedirectUrl = resolveCanonicalAppRedirect(req, redirectTo);
    console.log('[Server Auth] Solicitando reset de senha com redirectTo:', targetRedirectUrl);

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: targetRedirectUrl,
    });

    if (error) {
      console.warn('[Server Auth] Erro no resetPasswordForEmail do Supabase:', error.message);
      const errorMsg = error.message || '';

      if (errorMsg.toLowerCase().includes('rate limit') || errorMsg.toLowerCase().includes('too many')) {
        return res.status(429).json({
          success: false,
          error: 'Muitas tentativas em pouco tempo. Por favor, aguarde alguns instantes antes de tentar novamente.',
        });
      }

      if (
        errorMsg.toLowerCase().includes('fetch failed') ||
        errorMsg.toLowerCase().includes('network') ||
        errorMsg.toLowerCase().includes('enotfound')
      ) {
        return res.status(503).json({
          success: false,
          error: 'Não foi possível conectar ao Supabase Auth. Verifique se o projeto Supabase está ativo.',
        });
      }

      return res.status(400).json({
        success: false,
        error: error.message || 'Falha ao enviar e-mail de recuperação pelo Supabase.',
      });
    }

    return res.json({
      success: true,
      message: `Link de recuperação de senha enviado com sucesso para ${cleanEmail}. Por favor, verifique sua caixa de entrada e spam.`,
      targetRedirectUrl,
    });
  } catch (err: any) {
    console.error('[Server Auth] Exceção em reset-password-request:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno no servidor ao processar recuperação de senha.',
    });
  }
});

/**
 * POST /api/auth/update-password
 * Define a nova senha do administrador no Supabase Auth através do token de recuperação.
 */
authRouter.post('/update-password', async (req, res) => {
  try {
    const { password, token: bodyToken } = req.body || {};

    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;
    const cookieToken = req.cookies?.sb_access_token;
    const token = bearerToken || bodyToken || cookieToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Token de recuperação não identificado ou expirado. Por favor, acesse novamente através do link recebido no e-mail.',
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: 'A nova senha deve ter no mínimo 6 caracteres.',
      });
    }

    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'Supabase não está configurado no servidor.',
      });
    }

    // Atualiza a senha via REST direto do Supabase Auth.
    // supabase.auth.updateUser() exige uma sessão no cliente (setSession);
    // apenas o header Authorization gera "Auth session missing!".
    // O PUT /auth/v1/user aceita o access token de recuperação no Bearer.
    const { url: supabaseUrl, anonKey } = getSupabaseServerConfig();
    const updateRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: String(password) }),
    });

    if (!updateRes.ok) {
      const errData: any = await updateRes.json().catch(() => ({}));
      const errorMsg = String(errData?.msg || errData?.message || errData?.error_description || '');
      const errorCode = String(errData?.error_code || errData?.code || '');
      console.warn('[Server Auth] Erro ao atualizar senha no Supabase:', errorCode, errorMsg);

      if (
        errorCode.toLowerCase().includes('same_password') ||
        errorMsg.toLowerCase().includes('same_password') ||
        errorMsg.toLowerCase().includes('different')
      ) {
        return res.status(400).json({
          success: false,
          error: 'A nova senha deve ser diferente da senha anterior.',
        });
      }

      if (
        updateRes.status === 401 ||
        errorMsg.toLowerCase().includes('token is expired') ||
        errorMsg.toLowerCase().includes('invalid token') ||
        errorMsg.toLowerCase().includes('jwt expired') ||
        errorMsg.toLowerCase().includes('invalid jwt')
      ) {
        return res.status(401).json({
          success: false,
          error: 'O link de recuperação expirou. Por favor, solicite um novo link.',
        });
      }

      return res.status(400).json({
        success: false,
        error: errorMsg || 'Falha ao atualizar a senha no Supabase Authentication.',
      });
    }

    // Invalida sessões antigas
    invalidateVerifiedToken(token);

    // Limpa o cookie de sessão para exigir login com a nova senha
    res.clearCookie('sb_access_token', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
    });

    return res.json({
      success: true,
      message: 'Senha atualizada com sucesso no Supabase! Você já pode entrar com sua nova senha.',
    });
  } catch (err: any) {
    console.error('[Server Auth] Exceção em update-password:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno no servidor ao definir nova senha.',
    });
  }
});

/**
 * POST /api/auth/exchange-code
 * Para links PKCE do Supabase Auth que enviam '?code=...'.
 */
authRouter.post('/exchange-code', async (req, res) => {
  try {
    const { code } = req.body || {};
    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Código de autorização não fornecido.',
      });
    }

    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: 'Supabase não inicializado no servidor.',
      });
    }

    const { data, error } = await supabase.auth.exchangeCodeForSession(String(code));
    if (error || !data.session) {
      return res.status(400).json({
        success: false,
        error: error?.message || 'Código de autorização inválido ou expirado.',
      });
    }

    return res.json({
      success: true,
      token: data.session.access_token,
      user: data.user,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro ao trocar código por sessão.',
    });
  }
});
