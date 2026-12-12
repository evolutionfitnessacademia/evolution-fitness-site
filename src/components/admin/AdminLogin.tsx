import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  ArrowLeft,
  ShieldAlert,
  KeyRound,
  CheckCircle,
  HelpCircle,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import {
  loginAdmin,
  requestPasswordReset,
  updatePasswordWithRecovery,
  exchangeCodeForRecovery,
} from '../../services/authService';
import { isSupabaseConfigured, checkBackendStatus } from '../../services/supabase';
import { AdminUser } from '../../types';

interface AdminLoginProps {
  onSuccess: (user: AdminUser) => void;
  onBackToSite: () => void;
}

type AuthMode = 'login' | 'forgot' | 'reset-password';

export const AdminLogin: React.FC<AdminLoginProps> = ({ onSuccess, onBackToSite }) => {
  const [mode, setMode] = useState<AuthMode>('login');

  // Login form state
  const [email, setEmail] = useState('evolutionfitnesstresrios@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password form state
  const [forgotEmail, setForgotEmail] = useState('evolutionfitnesstresrios@gmail.com');

  // Reset password form state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState<string | null>(null);

  // Status & feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [supabaseReady, setSupabaseReady] = useState(isSupabaseConfigured());

  useEffect(() => {
    // 1. Checa status do backend
    checkBackendStatus()
      .then((status) => setSupabaseReady(status.configured))
      .catch(() => {});

    // 2. Detecta se a página foi aberta através do link de recuperação de e-mail do Supabase
    const detectRecoveryParams = async () => {
      const hash = window.location.hash || '';
      const search = window.location.search || '';

      // Extrai parâmetros tanto do hash quanto da query string (search)
      const rawHash = hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(rawHash);
      const searchParams = new URLSearchParams(search);

      const tokenFromHash = hashParams.get('access_token');
      const tokenFromSearch = searchParams.get('access_token') || searchParams.get('token');
      const token = tokenFromHash || tokenFromSearch;

      const type = hashParams.get('type') || searchParams.get('type');
      const code = searchParams.get('code');

      // Caso 1: Token de acesso direto presente na URL (#access_token=... ou ?access_token=...)
      if (token) {
        setRecoveryToken(token);
        setMode('reset-password');
        setError(null);
        if (window.history?.replaceState) {
          window.history.replaceState(null, '', window.location.pathname + '#admin');
        }
        return;
      }

      // Caso 2: Query param PKCE com ?code=...
      if (code) {
        setLoading(true);
        try {
          const exchangedToken = await exchangeCodeForRecovery(code);
          setRecoveryToken(exchangedToken);
          setMode('reset-password');
          setError(null);
          if (window.history?.replaceState) {
            window.history.replaceState(null, '', window.location.pathname + '#admin');
          }
        } catch (err: any) {
          setError(err?.message || 'Código de recuperação expirado ou inválido.');
        } finally {
          setLoading(false);
        }
        return;
      }

      // Caso 3: Indicador de recuperação na URL (type=recovery ou hash recovery)
      if (type === 'recovery' || hash.includes('recovery') || search.includes('recovery') || search.includes('reset_password')) {
        setMode('reset-password');
        setError(null);
      }
    };

    detectRecoveryParams();
  }, []);

  // Submissão do login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const user = await loginAdmin(email, password);
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  // Submissão do pedido de recuperação
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const msg = await requestPasswordReset(forgotEmail);
      setSuccessMsg(msg);
    } catch (err: any) {
      setError(err?.message || 'Erro ao solicitar recuperação de senha.');
    } finally {
      setLoading(false);
    }
  };

  // Submissão da nova senha
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('A confirmação de senha não coincide com a nova senha.');
      return;
    }

    setLoading(true);

    try {
      const msg = await updatePasswordWithRecovery(newPassword, recoveryToken);
      setSuccessMsg(msg);
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryToken(null);
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + '#admin');
      }
    } catch (err: any) {
      setError(
        err?.message ||
          'Não foi possível atualizar a senha. Por favor, acerte pelo link mais recente enviado para o seu e-mail.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0E] flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-md w-full">
        {/* Back link */}
        {mode === 'login' ? (
          <button
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-white mb-8 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para o site público</span>
          </button>
        ) : (
          <button
            onClick={() => {
              setMode('login');
              setError(null);
              setSuccessMsg(null);
            }}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-white mb-8 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para o login</span>
          </button>
        )}

        {/* Card */}
        <div className="bg-[#14141B] border border-[#22222E] rounded-2xl p-8 shadow-2xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-[#C8102E]/10 border border-[#C8102E]/30 flex items-center justify-center mx-auto mb-4 text-[#C8102E]">
              {mode === 'login' ? (
                <Lock className="w-6 h-6" />
              ) : mode === 'forgot' ? (
                <KeyRound className="w-6 h-6" />
              ) : (
                <Sparkles className="w-6 h-6" />
              )}
            </div>
            <h2 className="text-2xl font-extrabold text-white font-display">
              {mode === 'login'
                ? 'Acesso Administrativo'
                : mode === 'forgot'
                ? 'Recuperar Senha'
                : 'Definir Nova Senha'}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              {mode === 'login'
                ? 'Academia Evolution Fitness • Gestão de Conteúdo'
                : mode === 'forgot'
                ? 'Enviaremos um link oficial de redefinição para o e-mail cadastrado'
                : 'Crie uma nova credencial de acesso seguro via Supabase Auth'}
            </p>
          </div>

          {/* Status info box (apenas no login) */}
          {mode === 'login' && (
            <div className="mb-6 p-3 rounded-xl bg-[#1A1A22] border border-[#282836] text-xs">
              <div className="flex items-center gap-2 mb-1">
                {supabaseReady ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-[#10B981]" />
                    <span className="font-semibold text-white">Supabase Authentication Conectado</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 text-[#D4AF37]" />
                    <span className="font-semibold text-[#D4AF37]">Aguardando Credenciais do Supabase</span>
                  </>
                )}
              </div>
              <p className="text-[#94A3B8] text-[11px] leading-relaxed">
                {supabaseReady
                  ? 'Conexão em nuvem ativa com Supabase. Insira o e-mail e a senha do administrador.'
                  : 'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no painel Secrets para habilitar o login remoto.'}
              </p>
            </div>
          )}

          {/* Error alert */}
          {error && (
            <div className="mb-6 p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-start gap-2.5 text-xs text-[#EF4444]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success alert */}
          {successMsg && (
            <div className="mb-6 p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/30 flex items-start gap-2.5 text-xs text-[#10B981]">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-semibold block">{successMsg}</span>
                {mode === 'forgot' && (
                  <span className="text-[11px] text-[#A7F3D0] block">
                    Verifique sua caixa de entrada e pasta de spam no endereço{' '}
                    <strong>{forgotEmail}</strong>.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 1. MODO: LOGIN */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  E-mail do Administrador
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@evolutionfitness.com.br"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#0F0F14] border border-[#282836] text-white text-sm focus:outline-none focus:border-[#C8102E] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Senha de Acesso
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#0F0F14] border border-[#282836] text-white text-sm focus:outline-none focus:border-[#C8102E] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1] transition-colors cursor-pointer"
                    title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg bg-[#C8102E] hover:bg-[#A60D24] text-white font-bold text-sm transition-all shadow-md mt-2 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span>Validando acesso...</span>
                ) : (
                  <span>Entrar no Painel</span>
                )}
              </button>

              {/* Botão: Esqueci minha senha */}
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    setForgotEmail('evolutionfitnesstresrios@gmail.com');
                    setMode('forgot');
                  }}
                  className="text-xs font-semibold text-[#94A3B8] hover:text-[#CBD5E1] transition-colors cursor-pointer inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-[#1A1A22]"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#C8102E]" />
                  <span>Esqueci minha senha</span>
                </button>
              </div>
            </form>
          )}

          {/* 2. MODO: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <div className="space-y-4">
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    E-mail do Administrador Cadastrado
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="evolutionfitnesstresrios@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#0F0F14] border border-[#282836] text-white text-sm focus:outline-none focus:border-[#C8102E] transition-colors"
                    />
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1.5">
                    O link de redefinição será enviado exclusivamente para a conta oficial do Supabase.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-[#C8102E] hover:bg-[#A60D24] text-white font-bold text-sm transition-all shadow-md mt-2 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <span>Enviando link pelo Supabase...</span>
                  ) : (
                    <span>Enviar Link de Recuperação</span>
                  )}
                </button>
              </form>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                >
                  Lembrou a senha? <span className="text-[#C8102E] underline">Voltar ao login</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. MODO: RESET PASSWORD */}
          {mode === 'reset-password' && (
            <div className="space-y-4">
              {successMsg ? (
                <div className="space-y-4 text-center">
                  <p className="text-xs text-[#94A3B8]">
                    Sua nova senha foi gravada com sucesso no Supabase. Agora você pode entrar no painel com ela.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setSuccessMsg(null);
                    }}
                    className="w-full py-3 rounded-lg bg-[#C8102E] hover:bg-[#A60D24] text-white font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Ir para o Login e Entrar</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  {!recoveryToken && (
                    <div className="p-3 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] text-xs">
                      <p className="font-semibold mb-1">Acesso via link do e-mail</p>
                      <p className="text-[11px] leading-relaxed">
                        Para redefinir sua senha com segurança, certifique-se de ter clicado no link recebido em{' '}
                        <strong>evolutionfitnesstresrios@gmail.com</strong>.
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                      Nova Senha (mínimo 6 caracteres)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#0F0F14] border border-[#282836] text-white text-sm focus:outline-none focus:border-[#C8102E] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1] transition-colors cursor-pointer"
                        title={showNewPassword ? 'Ocultar senha' : 'Ver senha'}
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                      Confirmar Nova Senha
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-[#0F0F14] border border-[#282836] text-white text-sm focus:outline-none focus:border-[#C8102E] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1] transition-colors cursor-pointer"
                        title={showConfirmPassword ? 'Ocultar senha' : 'Ver senha'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !recoveryToken}
                    className="w-full py-3 rounded-lg bg-[#C8102E] hover:bg-[#A60D24] text-white font-bold text-sm transition-all shadow-md mt-2 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <span>Atualizando senha no Supabase...</span>
                    ) : (
                      <span>Salvar Nova Senha no Supabase</span>
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError(null);
                        setSuccessMsg(null);
                      }}
                      className="text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                    >
                      Voltar para o login
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

