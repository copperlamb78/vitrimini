import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  ArrowUp,
  Store,
  LogIn,
  FileText,
  Mail,
  MessageCircle,
  MapPin,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LEGAL_DOCS } from '../data/legalDocs';
import { NICHE_LINKS_LIST } from '../data/nichePages';
import { SITE_CONFIG } from '../data/siteConfig';
import { BrandLogo } from './BrandLogo';

type LegalDocType = 'terms' | 'privacy' | null;

export function Footer() {
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  function handleGoToCreate() {
    if (location.pathname === '/criar') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/criar');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const activeDocument = legalDoc ? LEGAL_DOCS[legalDoc] : null;

  return (
    <>
      <footer className="mt-16 border-t border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
            {/* Coluna 1 — Marca e Proposta de Valor */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2.5">
                <BrandLogo
                  alt={`Logo do ${SITE_CONFIG.brandName}`}
                  className="h-9 w-auto object-contain"
                />
              </div>

              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                Sua vitrine digital de encomendas pronta em 2 minutos. 0% de comissão, sem app e com pedidos direto no WhatsApp.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-1.5 text-[11px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/35 dark:text-rose-300">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E11D48] dark:text-rose-400" />
                  <span>15 dias grátis • 0% de comissão</span>
                </div>

                <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span>Plataforma Segura (SSL • Mercado Pago)</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                  {SITE_CONFIG.cityState}
                </span>
                {SITE_CONFIG.documentNumber.trim() && (
                  <span>
                    {SITE_CONFIG.documentLabel}: {SITE_CONFIG.documentNumber}
                  </span>
                )}
              </div>
            </div>

            {/* Coluna 2 — Acesso Rápido */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-50">
                Acesso Rápido
              </h3>
              <ul className="space-y-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                <li>
                  <button
                    type="button"
                    onClick={handleGoToCreate}
                    className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#E11D48] dark:hover:text-rose-400"
                  >
                    <ArrowUp className="h-3.5 w-3.5 text-zinc-400" />
                    Criar vitrine
                  </button>
                </li>
                <li>
                  {user ? (
                    <Link
                      to="/minhas-vitrines"
                      className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#E11D48] dark:hover:text-rose-400"
                    >
                      <Store className="h-3.5 w-3.5 text-zinc-400" />
                      Minhas Vitrines
                    </Link>
                  ) : (
                    <Link
                      to="/entrar"
                      className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#E11D48] dark:hover:text-rose-400"
                    >
                      <LogIn className="h-3.5 w-3.5 text-zinc-400" />
                      Entrar
                    </Link>
                  )}
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('terms')}
                    className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#E11D48] dark:hover:text-rose-400"
                  >
                    <FileText className="h-3.5 w-3.5 text-zinc-400" />
                    Termos de Uso
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('privacy')}
                    className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-[#E11D48] dark:hover:text-rose-400"
                  >
                    <FileText className="h-3.5 w-3.5 text-zinc-400" />
                    Política de Privacidade
                  </button>
                </li>
              </ul>
            </div>

            {/* Coluna 3 — Suporte e Contato */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-50">
                Precisa de ajuda?
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Atendimento direto para lojistas
              </p>

              <div className="flex flex-col items-start gap-2">
                <a
                  href={SITE_CONFIG.supportWhatsapp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full max-w-xs cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 transition hover:border-emerald-300 hover:bg-emerald-100/70 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-200 dark:hover:border-emerald-500/50 dark:hover:bg-emerald-950/55 sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate">
                    Suporte no WhatsApp: {SITE_CONFIG.supportWhatsapp.display}
                  </span>
                </a>

                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="inline-flex w-full max-w-xs cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs font-semibold text-zinc-800 transition hover:border-rose-300 hover:bg-rose-50/50 hover:text-[#E11D48] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/30 dark:hover:text-rose-300 sm:w-auto"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#E11D48] dark:text-rose-400" />
                  <span className="truncate">{SITE_CONFIG.supportEmail}</span>
                </a>

                <a
                  href={SITE_CONFIG.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram oficial do VitriMini (@vitriminibr)"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:border-rose-300 hover:bg-rose-50/40 hover:text-[#E11D48] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#E11D48] dark:text-rose-400"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <span>@vitriminibr</span>
                </a>
              </div>
            </div>
          </div>

          {/* Links Discretos de Soluções por Segmento (SEO Internal Linking) */}
          <div className="mt-8 border-t border-zinc-100 pt-6 dark:border-zinc-800/80">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Link
                to="/"
                className="cursor-pointer transition hover:text-[#E11D48] hover:underline dark:hover:text-rose-400"
              >
                {SITE_CONFIG.brandName} — Catálogo Online
              </Link>
              {NICHE_LINKS_LIST.map((niche) => (
                <Link
                  key={niche.slug}
                  to={niche.path}
                  className="cursor-pointer transition hover:text-[#E11D48] hover:underline dark:hover:text-rose-400"
                >
                  {niche.navLabel}
                </Link>
              ))}
              <Link
                to="/termos"
                className="cursor-pointer transition hover:text-[#E11D48] hover:underline dark:hover:text-rose-400"
              >
                Termos de Uso
              </Link>
              <Link
                to="/privacidade"
                className="cursor-pointer transition hover:text-[#E11D48] hover:underline dark:hover:text-rose-400"
              >
                Política de Privacidade
              </Link>
            </div>
          </div>

          {/* Barra Inferior — Copyright e Autoria */}
          <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row">
            <p>
              © 2026 {SITE_CONFIG.legalName}. Todos os direitos reservados •{' '}
              {SITE_CONFIG.cityState}
            </p>
            <p className="flex items-center gap-1">
              <span>Desenvolvido por</span>
              <strong className="font-bold text-zinc-800 dark:text-zinc-200">NeoDevZone</strong>
            </p>
          </div>
        </div>
      </footer>

      {/* Modal Completo de Termos de Uso / Política de Privacidade */}
      {activeDocument && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-xs"
        >
          <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            {/* Cabeçalho do Modal */}
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-zinc-800 dark:bg-zinc-800/60">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 shrink-0 text-[#E11D48] dark:text-rose-400" />
                  <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 sm:text-lg">
                    {activeDocument.title}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {activeDocument.subtitle} • Última atualização:{' '}
                  <strong className="font-semibold text-zinc-700 dark:text-zinc-200">
                    {activeDocument.updatedAt}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                aria-label="Fechar"
                className="cursor-pointer rounded-full p-1.5 text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-700/70 dark:hover:text-zinc-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Corpo do Documento */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {activeDocument.sections.map((sec) => (
                <section key={sec.number} className="space-y-2">
                  <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                    {sec.number}. {sec.title}
                  </h3>

                  {sec.paragraphs?.map((p, idx) => (
                    <p key={idx} className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-sm">
                      {p}
                    </p>
                  ))}

                  {sec.bullets && (
                    <ul className="space-y-2 pl-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-sm">
                      {sec.bullets.map((b, idx) => (
                        <li key={idx} className="list-disc">
                          {b.boldPrefix && (
                            <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                              {b.boldPrefix}{' '}
                            </strong>
                          )}
                          <span>{b.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* Rodapé do Modal */}
            <div className="flex items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-3.5 dark:border-zinc-800 dark:bg-zinc-800/60">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Dúvidas:{' '}
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="cursor-pointer font-semibold text-[#E11D48] hover:underline dark:text-rose-400"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </span>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                className="cursor-pointer rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
