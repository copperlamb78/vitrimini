import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { applyPageSeo } from '../utils/seo';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  Mail,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getSafeErrorMessage,
  requestPasswordReset,
} from '../services/api';
import {
  formatPhoneMask,
  isValidBrazilianPhone,
  isValidEmail,
  normalizeEmailInput,
  phoneToDDI,
} from '../utils/format';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    applyPageSeo({
      title: 'Entrar — VitriMini',
      description: 'Acesse sua conta VitriMini para gerenciar suas vitrines.',
      canonicalPath: '/entrar',
      noindex: true,
    });
  }, []);
  const [searchParams] = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'register' ? 'register' : 'login';

  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>(initialTab);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const emailInvalid =
    emailTouched && email.trim().length > 0 && !isValidEmail(email);
  const phoneInvalid =
    tab === 'register' &&
    phoneTouched &&
    phone.trim().length > 0 &&
    !isValidBrazilianPhone(phone);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEmailTouched(true);
    setPhoneTouched(true);

    const normalizedEmail = normalizeEmailInput(email);
    if (!isValidEmail(normalizedEmail)) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }

    if (tab === 'forgot') {
      setSubmitting(true);
      try {
        await requestPasswordReset(normalizedEmail);
        setResetSent(true);
      } catch (err) {
        setError(
          getSafeErrorMessage(
            err,
            'Não foi possível enviar o link agora. Tente novamente em instantes.'
          )
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (tab === 'register') {
      if (name.trim().length < 2) {
        setError('Informe seu nome completo.');
        return;
      }
      if (!isValidBrazilianPhone(phone)) {
        setError('Informe um WhatsApp válido com DDD: (99) 99999-9999.');
        return;
      }
      if (password.trim().length < 6) {
        setError(
          'A senha precisa ter pelo menos 6 caracteres (sem contar espaços no início ou no fim).'
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      let authRes;
      if (tab === 'register') {
        if (!acceptTerms) {
          setError(
            'Você precisa aceitar os Termos de Uso e a Política de Privacidade para criar sua conta.'
          );
          return;
        }
        authRes = await register({
          name: name.trim(),
          email: normalizedEmail,
          phone: phoneToDDI(phone),
          password,
          acceptTerms: true,
        });
      } else {
        authRes = await login({
          email: normalizedEmail,
          password,
        });
      }
      const rawRedirect = searchParams.get('redirect') || '';
      const hasValidRedirect =
        rawRedirect.startsWith('/') &&
        !rawRedirect.startsWith('//') &&
        !rawRedirect.startsWith('/\\') &&
        !/[\r\n\u0000-\u001F\u007F]/.test(rawRedirect);

      const defaultDestination =
        authRes.user._count &&
        authRes.user._count.catalogs === 0 &&
        (authRes.user._count.orders || 0) > 0
          ? '/meus-pedidos'
          : '/minhas-vitrines';

      navigate(hasValidRedirect ? rawRedirect : defaultDestination, {
        replace: true,
      });
    } catch (err) {
      setError(
        getSafeErrorMessage(
          err,
          'Não foi possível entrar agora. Confira seus dados e tente novamente.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo
              alt="Logo da VitriMini"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao início
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
          {tab === 'forgot' ? (
            <div>
              <div className="text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400">
                  <Mail className="h-5 w-5" />
                </div>
                <h1 className="mt-3 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                  Recuperar senha
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Informe o e-mail da sua conta para receber o link de redefinição de senha.
                </p>
              </div>

              {resetSent ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center dark:border-emerald-500/30 dark:bg-emerald-950/35">
                    <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    <p className="mt-2 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                      Verifique seu e-mail
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-800 dark:text-zinc-200">
                      Se o endereço <strong className="dark:text-zinc-50">{normalizeEmailInput(email)}</strong> estiver cadastrado, enviamos um link válido por 30 minutos para criar uma nova senha. Confira também a caixa de spam.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setResetSent(false);
                      setTab('login');
                      setError(null);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-zinc-800 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Voltar para entrar
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      E-mail cadastrado *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value.toLowerCase().trimStart())
                      }
                      onBlur={() => {
                        setEmail((v) => normalizeEmailInput(v));
                        setEmailTouched(true);
                      }}
                      placeholder="seuemail@exemplo.com"
                      className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
                        emailInvalid
                          ? 'border-red-500 bg-red-50/40 focus:border-red-600 dark:border-red-500/80 dark:bg-red-950/30 dark:focus:border-red-400'
                          : 'border-zinc-300 bg-white focus:border-rose-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:focus:border-rose-500'
                      }`}
                    />
                    {emailInvalid && (
                      <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-rose-400">
                        Formato de e-mail inválido (ex: nome@email.com).
                      </p>
                    )}
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700 disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Enviando link...
                      </>
                    ) : (
                      'Enviar link'
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTab('login');
                      setError(null);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Voltar para entrar
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              <div className="text-center">
                <h1 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                  {tab === 'login'
                    ? 'Acesse suas vitrines'
                    : 'Crie sua conta de lojista'}
                </h1>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Gerencie seus produtos, datas de entrega e renovações em um só lugar.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    tab === 'login'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    tab === 'register'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Criar Conta
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {tab === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Nome *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Maria Oliveira"
                      className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-rose-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-rose-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    E-mail *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value.toLowerCase().trimStart())
                    }
                    onBlur={() => {
                      setEmail((v) => normalizeEmailInput(v));
                      setEmailTouched(true);
                    }}
                    placeholder="seuemail@exemplo.com"
                    className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
                      emailInvalid
                        ? 'border-red-500 bg-red-50/40 focus:border-red-600 dark:border-red-500/80 dark:bg-red-950/30 dark:focus:border-red-400'
                        : 'border-zinc-300 bg-white focus:border-rose-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:focus:border-rose-500'
                    }`}
                  />
                  {emailInvalid && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-rose-400">
                      Formato de e-mail inválido (ex: nome@email.com).
                    </p>
                  )}
                </div>

                {tab === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      WhatsApp (com DDD) *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      required
                      value={phone}
                      onChange={(e) =>
                        setPhone(formatPhoneMask(e.target.value))
                      }
                      onBlur={() => setPhoneTouched(true)}
                      placeholder="(75) 99999-9999"
                      className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
                        phoneInvalid
                          ? 'border-red-500 bg-red-50/40 focus:border-red-600 dark:border-red-500/80 dark:bg-red-950/30 dark:focus:border-red-400'
                          : 'border-zinc-300 bg-white focus:border-rose-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:focus:border-rose-500'
                      }`}
                    />
                    {phoneInvalid && (
                      <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-rose-400">
                        Informe DDD + número válido com 10 ou 11 dígitos.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Senha *
                    </label>
                    {tab === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setTab('forgot');
                          setResetSent(false);
                          setError(null);
                        }}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline dark:text-rose-400 dark:hover:text-rose-300"
                      >
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-rose-600 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-rose-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Mostrar ou ocultar senha"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {tab === 'register' && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs leading-relaxed text-stone-600 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-stone-300 text-rose-600 focus:ring-rose-500 dark:border-zinc-600 dark:bg-zinc-800"
                    />
                    <span>
                      Li e aceito os{' '}
                      <a
                        href="/termos"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-rose-600 underline hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                      >
                        Termos de Uso
                      </a>{' '}
                      e a{' '}
                      <a
                        href="/privacidade"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-rose-600 underline hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                      >
                        Política de Privacidade
                      </a>{' '}
                      da VitriMini.
                    </span>
                  </label>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || (tab === 'register' && !acceptTerms)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Aguarde...
                    </>
                  ) : tab === 'login' ? (
                    'Entrar'
                  ) : (
                    'Criar conta'
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
