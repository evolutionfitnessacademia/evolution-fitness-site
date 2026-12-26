// api/index.ts
import express from "express";
import cookieParser from "cookie-parser";

// server/routes/auth.ts
import { Router } from "express";

// server/supabaseServer.ts
import { createClient } from "@supabase/supabase-js";
var ADMIN_EMAIL = "evolutionfitnesstresrios@gmail.com";
function sanitizeSupabaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  let clean = rawUrl.trim().replace(/^["'`]+|["'`]+$/g, "").trim();
  if (!clean || clean.length < 5) return "";
  if (/^(MY_SUPABASE_URL|YOUR_SUPABASE_URL|VITE_SUPABASE_URL|PLACEHOLDER|undefined|null)$/i.test(clean)) {
    return "";
  }
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }
  try {
    const parsed = new URL(clean);
    if ((parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.includes(".")) {
      return parsed.origin;
    }
  } catch {
    return "";
  }
  return "";
}
function sanitizeSupabaseAnonKey(rawKey) {
  if (!rawKey || typeof rawKey !== "string") return "";
  const clean = rawKey.trim().replace(/^["'`]+|["'`]+$/g, "").trim();
  if (!clean || clean.length < 10) return "";
  if (/^(MY_SUPABASE_ANON_KEY|YOUR_SUPABASE_KEY|ANON_KEY|PLACEHOLDER|undefined|null)$/i.test(clean)) {
    return "";
  }
  return clean;
}
function getSupabaseServerConfig() {
  const rawUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const rawKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
  const url = sanitizeSupabaseUrl(rawUrl);
  const anonKey = sanitizeSupabaseAnonKey(rawKey);
  const isConfigured = Boolean(url && anonKey);
  return { url, anonKey, isConfigured };
}
function isServerSupabaseConfigured() {
  return getSupabaseServerConfig().isConfigured;
}
var verifiedTokensCache = /* @__PURE__ */ new Map();
function registerVerifiedToken(token, user) {
  const userEmail = (user.email || ADMIN_EMAIL).toLowerCase().trim();
  const displayName = user.user_metadata?.full_name || user.user_metadata?.name || "Administrador Evolution";
  verifiedTokensCache.set(token, {
    user: {
      id: user.id,
      email: userEmail,
      displayName
    },
    // Expira o cache local em 30 minutos
    expiresAt: Date.now() + 30 * 60 * 1e3
  });
}
function invalidateVerifiedToken(token) {
  verifiedTokensCache.delete(token);
}
function getServerSupabaseClient(accessToken) {
  const { url, anonKey, isConfigured } = getSupabaseServerConfig();
  if (!isConfigured) return null;
  try {
    const fetchWithTimeout = (input, init) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12e3);
      if (init?.signal) {
        init.signal.addEventListener("abort", () => controller.abort());
      }
      return fetch(input, { ...init, signal: controller.signal }).finally(() => {
        clearTimeout(timeoutId);
      });
    };
    const options = {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      },
      global: {
        fetch: fetchWithTimeout,
        ...accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}
      }
    };
    return createClient(url, anonKey, options);
  } catch (err) {
    console.error("[Server Supabase] Erro ao instanciar cliente:", err);
    return null;
  }
}
async function authenticateAdminRequest(req) {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.sb_access_token;
  const token = bearerToken || cookieToken;
  if (!token) {
    return null;
  }
  const cached = verifiedTokensCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      user: cached.user,
      token
    };
  }
  const supabase = getServerSupabaseClient();
  if (!supabase) {
    return null;
  }
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      verifiedTokensCache.delete(token);
      return null;
    }
    const userEmail = (user.email || "").toLowerCase().trim();
    if (userEmail !== ADMIN_EMAIL.toLowerCase()) {
      return null;
    }
    const displayName = user.user_metadata?.full_name || user.user_metadata?.name || "Administrador Evolution";
    const verifiedUser = {
      id: user.id,
      email: user.email || ADMIN_EMAIL,
      displayName
    };
    registerVerifiedToken(token, user);
    return {
      user: verifiedUser,
      token
    };
  } catch (err) {
    console.error("[Server Supabase] Erro ao validar token do usu\xE1rio:", err);
    return null;
  }
}

// server/routes/auth.ts
var authRouter = Router();
authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "E-mail e senha s\xE3o obrigat\xF3rios."
      });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (cleanEmail !== ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: `Acesso restrito ao administrador oficial (${ADMIN_EMAIL}).`
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: "Supabase n\xE3o est\xE1 configurado no servidor. Verifique as vari\xE1veis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no AI Studio."
      });
    }
    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: "Falha ao inicializar cliente Supabase no servidor."
      });
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: String(password)
    });
    if (error || !data.user || !data.session) {
      const errorMsg = error?.message || "";
      console.warn("[Server Auth] Falha no login do Supabase:", errorMsg);
      if (errorMsg.toLowerCase().includes("invalid login credentials")) {
        return res.status(401).json({
          success: false,
          error: "Credenciais inv\xE1lidas. Verifique seu e-mail e senha."
        });
      }
      if (errorMsg.toLowerCase().includes("email not confirmed")) {
        return res.status(403).json({
          success: false,
          error: "E-mail do administrador ainda n\xE3o confirmado no Supabase."
        });
      }
      if (errorMsg.toLowerCase().includes("fetch failed") || errorMsg.toLowerCase().includes("network") || errorMsg.toLowerCase().includes("enotfound")) {
        return res.status(503).json({
          success: false,
          error: "N\xE3o foi poss\xEDvel conectar ao servidor de autentica\xE7\xE3o do Supabase. Verifique a conex\xE3o com a nuvem."
        });
      }
      return res.status(401).json({
        success: false,
        error: errorMsg || "Falha na autentica\xE7\xE3o. Verifique suas credenciais."
      });
    }
    const user = data.user;
    const session = data.session;
    const adminUser = {
      uid: user.id,
      email: user.email || cleanEmail,
      displayName: user.user_metadata?.full_name || user.user_metadata?.name || "Administrador Evolution",
      role: "admin"
    };
    registerVerifiedToken(session.access_token, user);
    res.cookie("sb_access_token", session.access_token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1e3,
      path: "/"
    });
    return res.json({
      success: true,
      user: adminUser,
      token: session.access_token,
      expiresAt: session.expires_at
    });
  } catch (err) {
    console.error("[Server Auth] Exce\xE7\xE3o durante login:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Erro interno no servidor ao processar autentica\xE7\xE3o."
    });
  }
});
authRouter.post("/logout", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const cookieToken = req.cookies?.sb_access_token;
    const token = bearerToken || cookieToken;
    if (token) {
      invalidateVerifiedToken(token);
      const supabase = getServerSupabaseClient(token);
      if (supabase) {
        await supabase.auth.signOut().catch(() => {
        });
      }
    }
    res.clearCookie("sb_access_token", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/"
    });
    return res.json({ success: true });
  } catch (err) {
    console.warn("[Server Auth] Aviso ao encerrar sess\xE3o:", err?.message);
    res.clearCookie("sb_access_token", { path: "/" });
    return res.json({ success: true });
  }
});
authRouter.get("/session", async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.json({
        authenticated: false,
        user: null
      });
    }
    return res.json({
      authenticated: true,
      user: {
        uid: auth.user.id,
        email: auth.user.email,
        displayName: auth.user.displayName,
        role: "admin"
      },
      token: auth.token
    });
  } catch (err) {
    return res.json({
      authenticated: false,
      user: null
    });
  }
});
function resolveCanonicalAppRedirect(req, clientRedirect) {
  if (clientRedirect && typeof clientRedirect === "string") {
    const withoutHash = clientRedirect.split("#")[0].trim();
    if (withoutHash.startsWith("http") && !withoutHash.includes("localhost:3000")) {
      try {
        const urlObj = new URL(withoutHash);
        if (!urlObj.searchParams.has("type")) {
          urlObj.searchParams.set("type", "recovery");
        }
        return urlObj.toString();
      } catch {
        return withoutHash;
      }
    }
  }
  const forwardedHost = req.headers["x-forwarded-host"] || req.get("host");
  const forwardedProto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  if (forwardedHost && !forwardedHost.includes("localhost:3000")) {
    return `${forwardedProto}://${forwardedHost}/?type=recovery`;
  }
  const originHeader = req.get("origin") || req.get("referer");
  if (originHeader && originHeader.startsWith("http") && !originHeader.includes("localhost:3000")) {
    try {
      const parsed = new URL(originHeader);
      return `${parsed.protocol}//${parsed.host}/?type=recovery`;
    } catch {
    }
  }
  if (process.env.APP_URL && !process.env.APP_URL.includes("localhost:3000")) {
    const base = process.env.APP_URL.replace(/\/+$/, "");
    return `${base}/?type=recovery`;
  }
  if (clientRedirect) {
    return clientRedirect.split("#")[0].trim();
  }
  return `${req.protocol}://${req.get("host")}/?type=recovery`;
}
authRouter.post("/reset-password-request", async (req, res) => {
  try {
    const { email, redirectTo } = req.body || {};
    if (!email) {
      return res.status(400).json({
        success: false,
        error: "O e-mail \xE9 obrigat\xF3rio."
      });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (cleanEmail !== ADMIN_EMAIL.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: `Apenas o e-mail oficial do administrador (${ADMIN_EMAIL}) pode solicitar a recupera\xE7\xE3o de senha.`
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: "Supabase n\xE3o est\xE1 configurado no servidor."
      });
    }
    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: "Falha ao inicializar o cliente Supabase no servidor."
      });
    }
    const targetRedirectUrl = resolveCanonicalAppRedirect(req, redirectTo);
    console.log("[Server Auth] Solicitando reset de senha com redirectTo:", targetRedirectUrl);
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: targetRedirectUrl
    });
    if (error) {
      console.warn("[Server Auth] Erro no resetPasswordForEmail do Supabase:", error.message);
      const errorMsg = error.message || "";
      if (errorMsg.toLowerCase().includes("rate limit") || errorMsg.toLowerCase().includes("too many")) {
        return res.status(429).json({
          success: false,
          error: "Muitas tentativas em pouco tempo. Por favor, aguarde alguns instantes antes de tentar novamente."
        });
      }
      if (errorMsg.toLowerCase().includes("fetch failed") || errorMsg.toLowerCase().includes("network") || errorMsg.toLowerCase().includes("enotfound")) {
        return res.status(503).json({
          success: false,
          error: "N\xE3o foi poss\xEDvel conectar ao Supabase Auth. Verifique se o projeto Supabase est\xE1 ativo."
        });
      }
      return res.status(400).json({
        success: false,
        error: error.message || "Falha ao enviar e-mail de recupera\xE7\xE3o pelo Supabase."
      });
    }
    return res.json({
      success: true,
      message: `Link de recupera\xE7\xE3o de senha enviado com sucesso para ${cleanEmail}. Por favor, verifique sua caixa de entrada e spam.`,
      targetRedirectUrl
    });
  } catch (err) {
    console.error("[Server Auth] Exce\xE7\xE3o em reset-password-request:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Erro interno no servidor ao processar recupera\xE7\xE3o de senha."
    });
  }
});
authRouter.post("/update-password", async (req, res) => {
  try {
    const { password, token: bodyToken } = req.body || {};
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const cookieToken = req.cookies?.sb_access_token;
    const token = bearerToken || bodyToken || cookieToken;
    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Token de recupera\xE7\xE3o n\xE3o identificado ou expirado. Por favor, acesse novamente atrav\xE9s do link recebido no e-mail."
      });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: "A nova senha deve ter no m\xEDnimo 6 caracteres."
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: "Supabase n\xE3o est\xE1 configurado no servidor."
      });
    }
    const { url: supabaseUrl, anonKey } = getSupabaseServerConfig();
    const updateRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ password: String(password) })
    });
    if (!updateRes.ok) {
      const errData = await updateRes.json().catch(() => ({}));
      const errorMsg = String(errData?.msg || errData?.message || errData?.error_description || "");
      const errorCode = String(errData?.error_code || errData?.code || "");
      console.warn("[Server Auth] Erro ao atualizar senha no Supabase:", errorCode, errorMsg);
      if (errorCode.toLowerCase().includes("same_password") || errorMsg.toLowerCase().includes("same_password") || errorMsg.toLowerCase().includes("different")) {
        return res.status(400).json({
          success: false,
          error: "A nova senha deve ser diferente da senha anterior."
        });
      }
      if (updateRes.status === 401 || errorMsg.toLowerCase().includes("token is expired") || errorMsg.toLowerCase().includes("invalid token") || errorMsg.toLowerCase().includes("jwt expired") || errorMsg.toLowerCase().includes("invalid jwt")) {
        return res.status(401).json({
          success: false,
          error: "O link de recupera\xE7\xE3o expirou. Por favor, solicite um novo link."
        });
      }
      return res.status(400).json({
        success: false,
        error: errorMsg || "Falha ao atualizar a senha no Supabase Authentication."
      });
    }
    invalidateVerifiedToken(token);
    res.clearCookie("sb_access_token", {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/"
    });
    return res.json({
      success: true,
      message: "Senha atualizada com sucesso no Supabase! Voc\xEA j\xE1 pode entrar com sua nova senha."
    });
  } catch (err) {
    console.error("[Server Auth] Exce\xE7\xE3o em update-password:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Erro interno no servidor ao definir nova senha."
    });
  }
});
authRouter.post("/exchange-code", async (req, res) => {
  try {
    const { code } = req.body || {};
    if (!code) {
      return res.status(400).json({
        success: false,
        error: "C\xF3digo de autoriza\xE7\xE3o n\xE3o fornecido."
      });
    }
    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: "Supabase n\xE3o inicializado no servidor."
      });
    }
    const { data, error } = await supabase.auth.exchangeCodeForSession(String(code));
    if (error || !data.session) {
      return res.status(400).json({
        success: false,
        error: error?.message || "C\xF3digo de autoriza\xE7\xE3o inv\xE1lido ou expirado."
      });
    }
    return res.json({
      success: true,
      token: data.session.access_token,
      user: data.user
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err?.message || "Erro ao trocar c\xF3digo por sess\xE3o."
    });
  }
});

// server/routes/siteContent.ts
import { Router as Router2 } from "express";
import fs from "fs";
import path from "path";

// src/data/initialData.ts
var initialSiteData = {
  hero: {
    headline: "Cada treino \xE9 um passo na sua evolu\xE7\xE3o.",
    subtitle: "Muscula\xE7\xE3o e aulas coletivas com acompanhamento de verdade, em um ambiente moderno e acolhedor.",
    primaryButtonText: "FALAR NO WHATSAPP",
    secondaryButtonText: "VER MODALIDADES",
    imageUrl: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=2000&q=85"
  },
  about: {
    title: "A sua evolu\xE7\xE3o come\xE7a aqui",
    philosophy: "O aluno n\xE3o compra muscula\xE7\xE3o. Ele compra transforma\xE7\xE3o, pertencimento, autoestima, sa\xFAde e acompanhamento.",
    story: "Localizada no cora\xE7\xE3o de Tr\xEAs Rios - RJ, a Academia Evolution Fitness nasceu com a proposta de oferecer mais do que um espa\xE7o de treino: proporcionamos uma experi\xEAncia de cuidado, evolu\xE7\xE3o e acolhimento humano. Nossa estrutura foi pensada para atender desde quem est\xE1 dando os primeiros passos at\xE9 quem busca superar seus limites.",
    pillars: [
      {
        title: "Acompanhamento de Verdade",
        description: "Orienta\xE7\xE3o pr\xF3xima e atenta dos instrutores para garantir execu\xE7\xE3o segura, corre\xE7\xE3o de movimentos e progresso cont\xEDnuo."
      },
      {
        title: "Ambiente Acolhedor",
        description: "Um espa\xE7o livre de julgamentos, onde voc\xEA se sente pertencente desde o primeiro dia de treino."
      },
      {
        title: "Sa\xFAde e Qualidade de Vida",
        description: "Foco no bem-estar f\xEDsico e mental, prevenindo les\xF5es e construindo longevidade saud\xE1vel."
      },
      {
        title: "Evolu\xE7\xE3o Consciente",
        description: "Respeito ao seu ritmo individual com metas sustent\xE1veis e resultados s\xF3lidos."
      }
    ]
  },
  modalities: [
    {
      id: "musculacao",
      name: "Muscula\xE7\xE3o",
      description: "Treinamento resistido com acompanhamento individualizado para fortalecimento, hipertrofia, melhora postural e preven\xE7\xE3o de les\xF5es.",
      isActive: true,
      order: 1,
      isReturningSoon: false
    },
    {
      id: "gap",
      name: "GAP",
      description: "Aula din\xE2mica com foco no fortalecimento e tonifica\xE7\xE3o de Gl\xFAteos, Abd\xF4men e Pernas, com alto gasto cal\xF3rico e condicionamento.",
      isActive: true,
      order: 2,
      isReturningSoon: false
    },
    {
      id: "spinning",
      name: "Spinning",
      description: "Treino cardiovascular indoor intenso e motivador sobre a bicicleta, aprimorando a capacidade cardiorrespirat\xF3ria e a queima cal\xF3rica.",
      isActive: true,
      order: 3,
      isReturningSoon: false
    },
    {
      id: "circuito",
      name: "Circuito",
      description: "Treino funcional em esta\xE7\xF5es din\xE2micas que trabalham agilidade, for\xE7a, resist\xEAncia e capacidade pulmonar de forma integrada.",
      isActive: true,
      order: 4,
      isReturningSoon: false
    },
    {
      id: "funcional",
      name: "Funcional",
      description: "Exerc\xEDcios integrados que trabalham for\xE7a, equil\xEDbrio, coordena\xE7\xE3o motora e mobilidade utilizando movimentos naturais do corpo, adapt\xE1veis a diferentes idades e n\xEDveis de condicionamento.",
      isActive: true,
      order: 5,
      isReturningSoon: false
    },
    {
      id: "reabilitacao-cardiaca",
      name: "Reabilita\xE7\xE3o card\xEDaca e grupos especiais",
      description: "Atendimento seguro, humanizado e supervisionado para pessoas com condi\xE7\xF5es cardiovasculares, idosos e p\xFAblicos que necessitam de cuidados espec\xEDficos e progress\xE3o individualizada.",
      isActive: true,
      order: 6,
      isReturningSoon: false
    },
    {
      id: "jump",
      name: "Jump",
      description: "Aula sobre minitrampolim para alta queima cal\xF3rica e coordena\xE7\xE3o motora.",
      isActive: true,
      order: 7,
      isReturningSoon: false
    }
  ],
  gallery: [],
  // STRICT: No fake photos! Photos to be added via admin panel or real upload.
  videos: [],
  // STRICT: No fake videos! Videos to be added via admin panel or real upload.
  testimonials: [],
  // STRICT: No fake testimonials! To be added via admin panel when real students provide them.
  hours: [
    { id: "mon", dayKey: "segunda", dayLabel: "Segunda-feira", hours: "06:00 \xE0s 22:00", isOpen: true, order: 1 },
    { id: "tue", dayKey: "terca", dayLabel: "Ter\xE7a-feira", hours: "06:00 \xE0s 22:00", isOpen: true, order: 2 },
    { id: "wed", dayKey: "quarta", dayLabel: "Quarta-feira", hours: "06:00 \xE0s 22:00", isOpen: true, order: 3 },
    { id: "thu", dayKey: "quinta", dayLabel: "Quinta-feira", hours: "06:00 \xE0s 22:00", isOpen: true, order: 4 },
    { id: "fri", dayKey: "sexta", dayLabel: "Sexta-feira", hours: "06:00 \xE0s 22:00", isOpen: true, order: 5 },
    { id: "sat", dayKey: "sabado", dayLabel: "S\xE1bado", hours: "08:00 \xE0s 13:00", isOpen: true, order: 6 },
    { id: "sun", dayKey: "domingo", dayLabel: "Domingo", hours: "Fechado", isOpen: false, order: 7 }
  ],
  contact: {
    studioName: "Academia Evolution Fitness",
    address: "Rua Doutor Valmir Pe\xE7anha, 50",
    cityState: "Tr\xEAs Rios - RJ",
    zipCode: "25802-180",
    phoneDisplay: "(24) 98143-3386",
    whatsappNumber: "5524981433386",
    instagramHandle: "@evolutionfitness_tr",
    instagramUrl: "https://www.instagram.com/evolutionfitness_tr/",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Rua+Doutor+Valmir+Pe%C3%A7anha+50+Tr%C3%AAs+Rios+RJ+25802-180"
  }
};

// server/routes/siteContent.ts
var siteContentRouter = Router2();
var DATA_DIR = path.join(process.cwd(), "server", "data");
var DATA_FILE = path.join(DATA_DIR, "site_content.json");
function loadLocalStoredContent() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("[Server Content] Aviso ao ler arquivo local de conte\xFAdo:", e);
  }
  return null;
}
function persistLocalStoredContent(content) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(content, null, 2), "utf-8");
  } catch (e) {
    console.warn("[Server Content] Aviso ao persistir arquivo local de conte\xFAdo:", e);
  }
}
var cachedSiteContentId = null;
function withoutGluteosModality(content) {
  const modalities = content.modalities;
  if (!Array.isArray(modalities)) return content;
  return {
    ...content,
    modalities: modalities.filter(
      (m) => m && m.id !== "gluteos" && m.name !== "Gl\xFAteos"
    )
  };
}
var cachedContent = withoutGluteosModality(
  loadLocalStoredContent() || initialSiteData
);
var lastFetchedAt = 0;
var CACHE_TTL_MS = 2e4;
siteContentRouter.get("/", async (_req, res) => {
  try {
    if (cachedContent && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return res.json({
        success: true,
        id: cachedSiteContentId || "cached",
        content: cachedContent,
        cached: true
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.json({
        success: true,
        source: "local_storage",
        content: cachedContent
      });
    }
    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.json({
        success: true,
        source: "local_storage",
        content: cachedContent
      });
    }
    try {
      const { data, error } = await supabase.from("site_content").select("*").order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (error) {
        lastFetchedAt = Date.now();
        return res.json({
          success: true,
          source: "local_resilience",
          content: cachedContent
        });
      }
      if (!data) {
        lastFetchedAt = Date.now();
        return res.json({
          success: true,
          id: "initial",
          content: cachedContent
        });
      }
      cachedSiteContentId = data.id;
      let rawContent = data.content || {};
      const existingHero = rawContent.hero || {};
      const mergedHero = {
        ...initialSiteData.hero || {},
        ...existingHero
      };
      if (data.botao_secundario !== void 0 && data.botao_secundario !== null) {
        mergedHero.secondaryButtonText = data.botao_secundario;
      } else if (data.secondary_button_text !== void 0 && data.secondary_button_text !== null) {
        mergedHero.secondaryButtonText = data.secondary_button_text;
      }
      if (data.botao_primario !== void 0 && data.botao_primario !== null) {
        mergedHero.primaryButtonText = data.botao_primario;
      } else if (data.primary_button_text !== void 0 && data.primary_button_text !== null) {
        mergedHero.primaryButtonText = data.primary_button_text;
      }
      if (data.titulo !== void 0 && data.titulo !== null) {
        mergedHero.headline = data.titulo;
      } else if (data.headline !== void 0 && data.headline !== null) {
        mergedHero.headline = data.headline;
      }
      if (data.subtitulo !== void 0 && data.subtitulo !== null) {
        mergedHero.subtitle = data.subtitulo;
      } else if (data.subtitle !== void 0 && data.subtitle !== null) {
        mergedHero.subtitle = data.subtitle;
      }
      if (data.imagem_url !== void 0 && data.imagem_url !== null) {
        mergedHero.imageUrl = data.imagem_url;
      } else if (data.image_url !== void 0 && data.image_url !== null) {
        mergedHero.imageUrl = data.image_url;
      }
      rawContent = withoutGluteosModality({
        ...initialSiteData,
        ...rawContent,
        hero: mergedHero
      });
      cachedContent = rawContent;
      persistLocalStoredContent(rawContent);
      lastFetchedAt = Date.now();
      return res.json({
        success: true,
        id: data.id,
        content: cachedContent
      });
    } catch (queryErr) {
      lastFetchedAt = Date.now();
      return res.json({
        success: true,
        source: "local_resilience",
        content: cachedContent
      });
    }
  } catch (err) {
    return res.json({
      success: true,
      source: "local_fallback",
      content: cachedContent
    });
  }
});
siteContentRouter.put("/", async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: "Acesso n\xE3o autorizado. Por favor, fa\xE7a login como administrador."
      });
    }
    const { content: rawPutContent } = req.body || {};
    const content = rawPutContent && typeof rawPutContent === "object" ? withoutGluteosModality(rawPutContent) : rawPutContent;
    if (!content || typeof content !== "object" || Object.keys(content).length === 0) {
      return res.status(400).json({
        success: false,
        error: "Objeto de conte\xFAdo inv\xE1lido ou n\xE3o fornecido."
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: "Supabase n\xE3o est\xE1 configurado no servidor."
      });
    }
    const supabase = getServerSupabaseClient(auth.token);
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: "Falha ao inicializar o cliente Supabase autenticado."
      });
    }
    let targetId = cachedSiteContentId;
    let existingRecord = null;
    if (!targetId) {
      const { data: existing, error: selectError } = await supabase.from("site_content").select("*").order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (selectError) {
        console.error("[Server Content] Erro ao consultar site_content no Supabase:", selectError);
        const statusCode = selectError.code === "42501" ? 403 : 500;
        return res.status(statusCode).json({
          success: false,
          error: selectError.message || "Erro ao consultar registro no Supabase.",
          code: selectError.code
        });
      }
      if (existing?.id) {
        targetId = existing.id;
        cachedSiteContentId = existing.id;
        existingRecord = existing;
      }
    } else if (!existingRecord) {
      const { data: existing } = await supabase.from("site_content").select("*").eq("id", targetId).maybeSingle();
      if (existing) {
        existingRecord = existing;
      }
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const heroData = content?.hero || {};
    const payloadToSave = {
      updated_at: nowIso
    };
    if (!existingRecord || "content" in existingRecord) {
      payloadToSave.content = content;
    }
    if (existingRecord) {
      if ("botao_secundario" in existingRecord && heroData.secondaryButtonText !== void 0) {
        payloadToSave.botao_secundario = heroData.secondaryButtonText;
      }
      if ("secondary_button_text" in existingRecord && heroData.secondaryButtonText !== void 0) {
        payloadToSave.secondary_button_text = heroData.secondaryButtonText;
      }
      if ("botao_primario" in existingRecord && heroData.primaryButtonText !== void 0) {
        payloadToSave.botao_primario = heroData.primaryButtonText;
      }
      if ("primary_button_text" in existingRecord && heroData.primaryButtonText !== void 0) {
        payloadToSave.primary_button_text = heroData.primaryButtonText;
      }
      if ("titulo" in existingRecord && heroData.headline !== void 0) {
        payloadToSave.titulo = heroData.headline;
      }
      if ("headline" in existingRecord && heroData.headline !== void 0) {
        payloadToSave.headline = heroData.headline;
      }
      if ("subtitulo" in existingRecord && heroData.subtitle !== void 0) {
        payloadToSave.subtitulo = heroData.subtitle;
      }
      if ("subtitle" in existingRecord && heroData.subtitle !== void 0) {
        payloadToSave.subtitle = heroData.subtitle;
      }
      if ("imagem_url" in existingRecord && heroData.imageUrl !== void 0) {
        payloadToSave.imagem_url = heroData.imageUrl;
      }
      if ("image_url" in existingRecord && heroData.imageUrl !== void 0) {
        payloadToSave.image_url = heroData.imageUrl;
      }
    } else {
      if (heroData.secondaryButtonText !== void 0) {
        payloadToSave.botao_secundario = heroData.secondaryButtonText;
      }
      if (heroData.primaryButtonText !== void 0) {
        payloadToSave.botao_primario = heroData.primaryButtonText;
      }
      if (heroData.headline !== void 0) {
        payloadToSave.titulo = heroData.headline;
      }
      if (heroData.subtitle !== void 0) {
        payloadToSave.subtitulo = heroData.subtitle;
      }
    }
    let savedRecord = null;
    if (targetId) {
      const { data: updated, error: updateError } = await supabase.from("site_content").update(payloadToSave).eq("id", targetId).select("*").maybeSingle();
      if (updateError) {
        console.error("[Server Content] Erro do Supabase no UPDATE de site_content:", updateError);
        const statusCode = updateError.code === "42501" ? 403 : 500;
        return res.status(statusCode).json({
          success: false,
          error: updateError.message || "Erro ao atualizar dados no Supabase.",
          code: updateError.code
        });
      }
      if (updated) {
        savedRecord = updated;
        cachedSiteContentId = updated.id;
      }
    }
    if (!savedRecord) {
      const { data: inserted, error: insertError } = await supabase.from("site_content").insert(payloadToSave).select("*").maybeSingle();
      if (insertError) {
        console.error("[Server Content] Erro do Supabase no INSERT de site_content:", insertError);
        const statusCode = insertError.code === "42501" ? 403 : 500;
        return res.status(statusCode).json({
          success: false,
          error: insertError.message || "Erro ao inserir dados no Supabase.",
          code: insertError.code
        });
      }
      if (!inserted) {
        return res.status(500).json({
          success: false,
          error: "O Supabase n\xE3o confirmou a persist\xEAncia do registro."
        });
      }
      savedRecord = inserted;
      cachedSiteContentId = inserted.id;
    }
    let confirmedContent = savedRecord.content || content;
    const mergedHero = {
      ...confirmedContent?.hero || {}
    };
    if (savedRecord.botao_secundario !== void 0 && savedRecord.botao_secundario !== null) {
      mergedHero.secondaryButtonText = savedRecord.botao_secundario;
    }
    if (savedRecord.botao_primario !== void 0 && savedRecord.botao_primario !== null) {
      mergedHero.primaryButtonText = savedRecord.botao_primario;
    }
    if (savedRecord.titulo !== void 0 && savedRecord.titulo !== null) {
      mergedHero.headline = savedRecord.titulo;
    }
    if (savedRecord.subtitulo !== void 0 && savedRecord.subtitulo !== null) {
      mergedHero.subtitle = savedRecord.subtitulo;
    }
    if (savedRecord.imagem_url !== void 0 && savedRecord.imagem_url !== null) {
      mergedHero.imageUrl = savedRecord.imagem_url;
    }
    confirmedContent = {
      ...confirmedContent,
      hero: {
        ...confirmedContent?.hero || {},
        ...mergedHero
      }
    };
    cachedContent = confirmedContent;
    lastFetchedAt = Date.now();
    persistLocalStoredContent(cachedContent);
    return res.json({
      success: true,
      id: savedRecord.id,
      updated_at: savedRecord.updated_at,
      content: cachedContent
    });
  } catch (err) {
    console.error("[Server Content] Exce\xE7\xE3o na persist\xEAncia de site_content:", err);
    const isTimeout = err?.name === "AbortError" || err?.message?.includes("aborted");
    const isNetworkError = err?.message?.includes("fetch failed") || err?.message?.includes("ENOTFOUND") || err?.code === "ENOTFOUND";
    let errorMsg = err?.message || "Erro interno no servidor ao persistir no Supabase.";
    let statusCode = 500;
    if (isTimeout) {
      statusCode = 504;
      errorMsg = "Tempo limite de comunica\xE7\xE3o com o Supabase esgotado.";
    } else if (isNetworkError) {
      statusCode = 503;
      errorMsg = "N\xE3o foi poss\xEDvel conectar ao Supabase. Verifique se o projeto est\xE1 ativo (n\xE3o pausado) no painel do Supabase.";
    }
    return res.status(statusCode).json({
      success: false,
      error: errorMsg
    });
  }
});

// server/routes/media.ts
import { randomUUID } from "crypto";
import { Router as Router3 } from "express";
var mediaRouter = Router3();
var ALLOWED_FOLDERS = ["gallery", "videos", "covers", "testimonials"];
var MAX_MEDIA_FILE_SIZE = 50 * 1024 * 1024;
mediaRouter.post("/sign-upload", async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: "Acesso n\xE3o autorizado. Por favor, fa\xE7a login como administrador."
      });
    }
    const { folder: folderParam, fileName, fileSize, contentType } = req.body || {};
    const folder = ALLOWED_FOLDERS.includes(folderParam) ? folderParam : null;
    if (!folder) {
      return res.status(400).json({
        success: false,
        error: "Pasta de m\xEDdia inv\xE1lida."
      });
    }
    if (typeof fileName !== "string" || !fileName.trim() || fileName.length > 180) {
      return res.status(400).json({
        success: false,
        error: "Nome de arquivo inv\xE1lido."
      });
    }
    if (typeof fileSize !== "number" || !Number.isInteger(fileSize) || fileSize <= 0 || fileSize > MAX_MEDIA_FILE_SIZE) {
      return res.status(400).json({
        success: false,
        error: "O arquivo deve ter no m\xE1ximo 50MB."
      });
    }
    const normalizedContentType = typeof contentType === "string" ? contentType.trim().toLowerCase() : "";
    const expectedTypePrefix = folder === "videos" ? "video/" : "image/";
    if (!normalizedContentType.startsWith(expectedTypePrefix)) {
      return res.status(400).json({
        success: false,
        error: folder === "videos" ? "Selecione um arquivo de v\xEDdeo v\xE1lido." : "Selecione um arquivo de imagem v\xE1lido."
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: "Supabase n\xE3o est\xE1 configurado no servidor."
      });
    }
    const supabase = getServerSupabaseClient(auth.token);
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: "Falha ao inicializar cliente Supabase autenticado."
      });
    }
    const safeName = fileName.split(/[\\/]/).pop()?.replace(/[^a-zA-Z0-9.-]/g, "_").replace(/^\.+/, "") || "arquivo";
    const storagePath = `${folder}/${Date.now()}_${randomUUID()}_${safeName}`;
    const { data, error } = await supabase.storage.from("midia").createSignedUploadUrl(storagePath, { upsert: false });
    if (error || !data?.signedUrl) {
      console.error("[Server Media] Erro ao assinar upload para bucket midia:", error);
      return res.status(500).json({
        success: false,
        error: error?.message || "Erro ao autorizar upload para o Supabase Storage."
      });
    }
    const { data: publicUrlData } = supabase.storage.from("midia").getPublicUrl(storagePath);
    return res.json({
      success: true,
      signedUrl: data.signedUrl,
      publicUrl: publicUrlData.publicUrl,
      path: storagePath
    });
  } catch (err) {
    console.error("[Server Media] Exce\xE7\xE3o ao assinar upload de arquivo:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Erro interno ao autorizar upload de arquivo."
    });
  }
});
mediaRouter.post("/upload", async (req, res) => {
  const auth = await authenticateAdminRequest(req);
  if (!auth) {
    return res.status(401).json({
      success: false,
      error: "Acesso n\xE3o autorizado. Por favor, fa\xE7a login como administrador."
    });
  }
  return res.status(410).json({
    success: false,
    error: "Upload desatualizado. Atualize a p\xE1gina e tente novamente."
  });
});
mediaRouter.delete("/", async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: "Acesso n\xE3o autorizado."
      });
    }
    const { path: rawPath, publicUrl } = req.body || {};
    let storagePath = typeof rawPath === "string" ? rawPath.trim() : "";
    if (!storagePath && typeof publicUrl === "string") {
      const bucketMarker = "/midia/";
      if (publicUrl.includes(bucketMarker)) {
        storagePath = publicUrl.split(bucketMarker)[1] || "";
      }
    }
    if (!storagePath) {
      return res.status(400).json({
        success: false,
        error: "Caminho do arquivo n\xE3o fornecido para exclus\xE3o."
      });
    }
    if (!isServerSupabaseConfigured()) {
      return res.json({ success: true });
    }
    const supabase = getServerSupabaseClient(auth.token);
    if (supabase) {
      const { error } = await supabase.storage.from("midia").remove([storagePath]);
      if (error) {
        console.warn("[Server Media] Aviso ao remover arquivo do Supabase:", error.message);
      }
    }
    return res.json({ success: true, removedPath: storagePath });
  } catch (err) {
    console.error("[Server Media] Erro ao excluir m\xEDdia:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Erro interno ao excluir m\xEDdia."
    });
  }
});
mediaRouter.put("/", async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: "Acesso n\xE3o autorizado."
      });
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// server/routes/status.ts
import { Router as Router4 } from "express";
var statusRouter = Router4();
statusRouter.get("/", (_req, res) => {
  const { url, anonKey, isConfigured } = getSupabaseServerConfig();
  return res.json({
    configured: isConfigured,
    hasUrl: Boolean(url),
    hasKey: Boolean(anonKey),
    urlMasked: url ? url.replace(/(https?:\/\/).*/, "$1***.supabase.co") : "",
    serverTime: (/* @__PURE__ */ new Date()).toISOString()
  });
});

// api/index.ts
var app = express();
app.set("trust proxy", true);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());
app.use("/api/status", statusRouter);
app.use("/api/auth", authRouter);
app.use("/api/site-content", siteContentRouter);
app.use("/api/media", mediaRouter);
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: (/* @__PURE__ */ new Date()).toISOString() });
});
var index_default = app;
export {
  index_default as default
};
