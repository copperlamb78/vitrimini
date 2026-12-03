import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Sparkles,
  Eye,
  Palette,
  Share2,
  MessageCircle,
  CalendarClock,
  PackageCheck,
  Check,
  ChevronDown,
  ArrowRight,
  LogIn,
  LogOut,
  Calendar,
  Plus,
  BarChart3,
  CakeSlice,
  UtensilsCrossed,
  Shirt,
  ShoppingBag,
  LayoutDashboard,
  CreditCard,
  Link2,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Smartphone,
  Play,
  Pause,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DemoStoreModal } from '../components/DemoStoreModal';
import { Footer } from '../components/Footer';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { applyPageSeo } from '../utils/seo';
import { LANDING_FAQ_ITEMS } from '../data/landingFaq';
import { NICHE_LINKS_LIST, type NichePageConfig } from '../data/nichePages';
import { SITE_CONFIG } from '../data/siteConfig';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

function Reveal({ children, className = '', delayMs = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

const YOUTUBE_VIDEO_ID = 'Cx0JazLOFX8';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: Palette,
    title: 'Crie sua vitrine em minutos',
    description:
      'Adicione sua logo, escolha a cor da marca e cadastre seus produtos em poucos cliques.',
  },
  {
    step: '02',
    icon: Share2,
    title: 'Compartilhe na bio ou WhatsApp',
    description:
      'Publique sua vitrine com 15 dias grátis e coloque o link na bio do Instagram e nas suas conversas.',
  },
  {
    step: '03',
    icon: MessageCircle,
    title: 'Receba pedidos organizados',
    description:
      'O cliente monta o carrinho, escolhe o horário e o pedido chega pronto no painel e no WhatsApp.',
  },
];

const CORE_FUNCTIONALITIES = [
  {
    icon: Link2,
    title: 'Vitrine Digital + VitriLink na Bio',
    description:
      'Catálogo leve com a cor e logo da sua marca unido ao VitriLink (hub de links para Instagram e TikTok). Seu cliente navega e compra sem baixar app e sem criar cadastro.',
    highlight: false,
  },
  {
    icon: MessageCircle,
    title: 'Pedidos no WhatsApp e Acompanhamento Real',
    description:
      'Receba nome, itens, turno e valor já somados no WhatsApp e no Painel, com atualização de status em 1 clique e link exclusivo para o cliente acompanhar o pedido.',
    highlight: false,
  },
  {
    icon: CreditCard,
    title: 'Pix, Cartão e Sinal Flexível (0%, 50% ou 100%)',
    description:
      'Receba direto na sua conta Mercado Pago com confirmação e baixa automática no painel. Escolha cobrar na entrega, pedir sinal automático em encomendas ou receber tudo na hora.',
    highlight: true,
  },
  {
    icon: CalendarClock,
    title: 'Agenda por Data, Turnos e Entrega',
    description:
      'Configure dias disponíveis, turnos recorrentes (manhã, tarde ou noite) e regras de retirada no local ou entrega sem bagunça na agenda.',
    highlight: false,
  },
  {
    icon: PackageCheck,
    title: 'Botão "Esgotado" em 1 Clique',
    description:
      'Acabou um produto ou lotou a produção do dia? Pause e reative itens na hora direto pelo celular para não vender o que já acabou.',
    highlight: false,
  },
  {
    icon: BarChart3,
    title: 'Painel Financeiro Simples e 0% de Comissão',
    description:
      'Acompanhe faturamento, pedidos pagos e valores a receber em tempo real, sem planilhas e sem pagar comissão sobre suas vendas.',
    highlight: false,
  },
];

const NICHES = [
  {
    icon: CakeSlice,
    title: 'Confeitorias & Encomendas',
    description:
      'Bolos sob encomenda, kits de festa, docinhos e cardápios sazonais com datas disponíveis, sinal automático no Pix ou cartão e acompanhamento de status.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Marmitarias & Lanchonetes',
    description:
      'Cardápio do dia ou da semana com escolha de turno, retirada ou entrega organizada, sem bagunça no WhatsApp.',
  },
  {
    icon: Shirt,
    title: 'Lojas de Roupas, Acessórios & Artesanato',
    description:
      'Catálogo leve para a bio do Instagram com fotos, tamanhos, pausa rápida de peças esgotadas e pedidos prontos direto no WhatsApp.',
  },
];

const ESSENTIAL_BENEFITS = [
  'Vitrine virtual personalizável (cores, botões e estilo do negócio)',
  'Até 20 produtos e 3 categorias com foto, descrição e preço',
  'Integração Mercado Pago (Pix e Cartão) direto na sua conta + baixa automática',
  'Cobrança configurável no pedido (0%, 50% ou 100%)',
  'Pedidos organizados no Painel de Gestão e no WhatsApp',
  'Link de acompanhamento em tempo real + controle de datas/turnos',
  '0% de comissão da plataforma sobre suas vendas',
];

const PRO_BENEFITS = [
  'Tudo do Plano Essencial incluso (inclusive Mercado Pago)',
  'Produtos e categorias ilimitados para crescer sem travas',
  'VitriLink exclusivo: Hub de links para bio com banner de capa e cartões com foto',
  'Organização completa de catálogos grandes por abas e turnos',
  '0% de comissão do VitriMini sobre suas vendas',
];

type PracticeTabKey = 'client' | 'merchant';

interface PracticeDemoConfig {
  key: PracticeTabKey;
  tabLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  videoSrc: string;
  posterSrc: string;
  videoAriaLabel: string;
  bullets: {
    title: string;
    description: string;
  }[];
}

const PRACTICE_DEMOS: Record<PracticeTabKey, PracticeDemoConfig> = {
  client: {
    key: 'client',
    tabLabel: 'Visão do Cliente',
    badge: 'Experiência no celular do cliente',
    title: 'Pedido pronto em segundos, direto pelo celular',
    subtitle:
      'Seu cliente abre o link da vitrine, monta o carrinho sem baixar aplicativo e já recebe tudo calculado para confirmar.',
    videoSrc: '/videos/cliente-demo.mp4',
    posterSrc: '/videos/cliente-poster.webp',
    videoAriaLabel:
      'Demonstração em vídeo da visão do cliente fazendo um pedido na vitrine',
    bullets: [
      {
        title: 'Catálogo rápido sem PDF',
        description:
          'Fotos, preços e carrinho leve que abrem na hora na bio ou no WhatsApp.',
      },
      {
        title: 'Escolha de data e turno disponível',
        description:
          'O cliente seleciona apenas os dias e horários que você liberou para entrega ou retirada.',
      },
      {
        title: 'Cálculo automático de 50% de sinal no Pix',
        description:
          'Total do pedido e valor de entrada calculados automaticamente, sem conta manual.',
      },
    ],
  },
  merchant: {
    key: 'merchant',
    tabLabel: 'Painel do Lojista',
    badge: 'Gestão simples no dia a dia',
    title: 'Pedidos e recebimentos organizados em um só lugar',
    subtitle:
      'Acompanhe a produção por horário, atualize o andamento em um toque e receba direto na sua conta.',
    videoSrc: '/videos/painel-demo.mp4',
    posterSrc: '/videos/painel-poster.webp',
    videoAriaLabel:
      'Demonstração em vídeo do painel do lojista com pedidos organizados e recebimento via Mercado Pago',
    bullets: [
      {
        title: 'Pedidos organizados por turno e status',
        description:
          'Visualize a fila de produção por data e atualize cada etapa do pedido em um clique.',
      },
      {
        title: 'Recebimento direto via Mercado Pago (0% comissão)',
        description:
          'O valor cai direto na sua conta com confirmação automática e zero comissão do VitriMini.',
      },
      {
        title: 'Planos a partir de R$ 9,90/mês',
        description:
          'Comece com 15 dias grátis sem cartão e continue com mensalidade fixa que cabe no negócio.',
      },
    ],
  },
};

interface LandingPageProps {
  nicheConfig?: NichePageConfig;
}

export function LandingPage({ nicheConfig }: LandingPageProps = {}) {
  const { user, loading: authLoading, logout } = useAuth();
  const [demoOpen, setDemoOpen] = useState(false);
  const [youtubePlaying, setYoutubePlaying] = useState(false);
  const [youtubeThumbSrc, setYoutubeThumbSrc] = useState(
    `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/maxresdefault.jpg`
  );
  const [practiceTab, setPracticeTab] = useState<PracticeTabKey>('client');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const practiceSectionRef = useRef<HTMLDivElement | null>(null);
  const practiceVideoRef = useRef<HTMLVideoElement | null>(null);
  const loadedVideoSrcRef = useRef<string | null>(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isPracticeVisible, setIsPracticeVisible] = useState(false);
  const [userPlaybackIntent, setUserPlaybackIntent] = useState<
    'auto' | 'playing' | 'paused'
  >('auto');
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const activeDemo = PRACTICE_DEMOS[practiceTab];

  const playbackStateRef = useRef({
    shouldLoadVideo,
    isPracticeVisible,
    userPlaybackIntent,
    prefersReducedMotion,
  });
  playbackStateRef.current = {
    shouldLoadVideo,
    isPracticeVisible,
    userPlaybackIntent,
    prefersReducedMotion,
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const sectionEl = practiceSectionRef.current;
    if (!sectionEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadVideo(true);
          setIsPracticeVisible(true);
        } else {
          setIsPracticeVisible(false);
        }
      },
      { rootMargin: '150px 0px', threshold: 0.25 }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const video = practiceVideoRef.current;
      if (!video) return;

      const state = playbackStateRef.current;
      if (document.visibilityState === 'hidden') {
        video.pause();
        if (state.prefersReducedMotion && state.userPlaybackIntent === 'playing') {
          setUserPlaybackIntent('auto');
        }
        return;
      }

      if (
        state.shouldLoadVideo &&
        state.isPracticeVisible &&
        state.userPlaybackIntent !== 'paused' &&
        !state.prefersReducedMotion
      ) {
        void video.play().catch(() => {
          setIsVideoPlaying(false);
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const video = practiceVideoRef.current;
    if (!video) return;

    if (!shouldLoadVideo) {
      video.pause();
      setIsVideoPlaying(false);
      return;
    }

    if (loadedVideoSrcRef.current !== activeDemo.videoSrc) {
      loadedVideoSrcRef.current = activeDemo.videoSrc;
      video.pause();
      video.currentTime = 0;
      video.load();
    }

    const canAutoplay = !prefersReducedMotion && userPlaybackIntent === 'auto';
    const shouldPlay =
      isPracticeVisible &&
      document.visibilityState === 'visible' &&
      (userPlaybackIntent === 'playing' || canAutoplay);

    if (shouldPlay) {
      void video.play().catch(() => {
        setIsVideoPlaying(false);
      });
    } else {
      video.pause();
    }
  }, [
    activeDemo.videoSrc,
    shouldLoadVideo,
    isPracticeVisible,
    userPlaybackIntent,
    prefersReducedMotion,
  ]);

  const handlePracticeTabChange = (nextTab: PracticeTabKey) => {
    if (nextTab === practiceTab) return;
    practiceVideoRef.current?.pause();
    setIsVideoPlaying(false);
    setUserPlaybackIntent('auto');
    setPracticeTab(nextTab);
  };

  const handleTogglePracticeVideo = () => {
    const video = practiceVideoRef.current;
    if (!video) return;

    if (!video.paused) {
      video.pause();
      setUserPlaybackIntent('paused');
      return;
    }

    setUserPlaybackIntent('playing');
    if (!shouldLoadVideo) {
      setShouldLoadVideo(true);
      return;
    }

    void video.play().catch(() => {
      setIsVideoPlaying(false);
    });
  };

  const faqItems = nicheConfig?.faqItems ?? LANDING_FAQ_ITEMS;
  const pageTitle =
    nicheConfig?.seoTitle ??
    'VitriMini | Vitrine Digital, Catálogo Online para WhatsApp e Link na Bio';
  const pageDescription =
    nicheConfig?.seoDescription ??
    'Crie sua vitrine digital e catálogo online para WhatsApp com VitriLink na bio, agendamento por data e turno, pagamento online via Mercado Pago e 0% de comissão. 15 dias grátis sem cartão. Planos a partir de R$ 9,90/mês (Pro R$ 14,90/mês ou R$ 149,00/ano).';
  const canonicalPath = nicheConfig?.path ?? '/';

  useEffect(() => {
    setOpenFaqIndex(0);
    applyPageSeo({
      title: pageTitle,
      description: pageDescription,
      canonicalPath,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: SITE_CONFIG.brandName,
          url: 'https://vitrimini.com.br/',
          logo: 'https://vitrimini.com.br/og-cover.png?v=20261127',
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+55-75-99219-7406',
            contactType: 'customer support',
            availableLanguage: 'Portuguese',
            email: SITE_CONFIG.supportEmail,
            url: SITE_CONFIG.supportWhatsapp.url,
          },
          sameAs: [
            SITE_CONFIG.socialLinks.instagram,
            SITE_CONFIG.socialLinks.tiktok,
            SITE_CONFIG.socialLinks.youtube,
          ].filter(Boolean),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'VitriMini',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          inLanguage: 'pt-BR',
          url: `https://vitrimini.com.br${canonicalPath}`,
          description: pageDescription,
          offers: {
            '@type': 'AggregateOffer',
            lowPrice: '9.90',
            highPrice: '149.00',
            priceCurrency: 'BRL',
            offerCount: '3',
            availability: 'https://schema.org/InStock',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: 'Conheça o VitriMini em 2 minutos',
          description:
            'Veja na prática como seu cliente faz o pedido e como você recebe no WhatsApp ou no painel.',
          thumbnailUrl: [
            `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/maxresdefault.jpg`,
            `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`,
          ],
          uploadDate: '2026-11-29T00:00:00-03:00',
          contentUrl: `https://youtu.be/${YOUTUBE_VIDEO_ID}`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}`,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    });
  }, [pageTitle, pageDescription, canonicalPath, faqItems]);

  const firstName = user?.name.split(' ')[0] || '';

  return (
    <div className="min-h-screen bg-white text-zinc-900 scroll-smooth dark:bg-zinc-950 dark:text-zinc-100">
      {/* A. Navbar Fixa e Minimalista */}
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
          <Link to="/" className="flex cursor-pointer items-center gap-2.5">
            <BrandLogo
              alt="Logo do VitriMini — Catálogo Online e Pedidos no WhatsApp"
              fetchPriority="high"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-6 text-xs font-semibold text-zinc-600 md:flex dark:text-zinc-300"
          >
            <a
              href="#como-funciona"
              className="cursor-pointer transition hover:text-rose-600 dark:hover:text-rose-400"
            >
              Como funciona
            </a>
            <a
              href="#funcionalidades"
              className="cursor-pointer transition hover:text-rose-600 dark:hover:text-rose-400"
            >
              Funcionalidades
            </a>
            <a
              href="#nichos"
              className="cursor-pointer transition hover:text-rose-600 dark:hover:text-rose-400"
            >
              Para quem é
            </a>
            <a
              href="#valor"
              className="cursor-pointer transition hover:text-rose-600 dark:hover:text-rose-400"
            >
              Planos
            </a>
            <a
              href="#duvidas"
              className="cursor-pointer transition hover:text-rose-600 dark:hover:text-rose-400"
            >
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            {authLoading ? (
              <div className="h-8 w-28 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-zinc-800" />
            ) : user ? (
              <>
                <span className="hidden text-xs font-semibold text-zinc-600 lg:inline dark:text-zinc-400">
                  Olá, <strong className="text-zinc-900 dark:text-zinc-50">{firstName}</strong>
                </span>
                <Link
                  to="/meus-pedidos"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  <span className="hidden sm:inline">Meus Pedidos</span>
                </Link>
                <Link
                  to="/minhas-vitrines"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  <Store className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  Minhas Vitrines
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sair da conta"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/entrar"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <LogIn className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                  Entrar
                </Link>
                <Link
                  to="/criar"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 dark:hover:bg-rose-500"
                >
                  Criar vitrine
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* B. Hero Section (sem Reveal bloqueando LCP) */}
        <section className="border-b border-zinc-200 bg-gradient-to-b from-zinc-50/70 to-white py-12 sm:py-18 dark:border-zinc-800 dark:from-zinc-900/60 dark:to-zinc-950">
          <div className="mx-auto max-w-6xl px-4">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Texto e CTAs */}
              <div className="vm-hero-enter space-y-6 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>
                    {nicheConfig?.badgeText ??
                      '15 dias grátis sem cartão na 1ª vitrine • 0% de comissão'}
                  </span>
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl lg:text-[2.55rem] lg:leading-[1.12] dark:text-zinc-50">
                  {nicheConfig?.h1 ??
                    'Vitrine Digital e Catálogo Online para WhatsApp e Link na Bio — Venda sem Comissão'}
                </h1>

                {nicheConfig ? (
                  <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {nicheConfig.heroSubtitle}
                  </p>
                ) : (
                  <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
                    Chega de mandar PDF pesado e responder preço o dia inteiro. Publique sua vitrine digital com{' '}
                    <strong className="font-bold text-zinc-900 dark:text-zinc-50">15 dias grátis sem cartão</strong>,{' '}
                    VitriLink na bio, agendamento por data e turno, pagamento online via Mercado Pago e{' '}
                    <strong className="font-bold text-zinc-900 dark:text-zinc-50">0% de comissão</strong>.
                  </p>
                )}

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                  <Link
                    to="/criar"
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:-translate-y-0.5 hover:bg-rose-700 dark:hover:bg-rose-500"
                  >
                    Criar minha vitrine grátis
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setDemoOpen(true)}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-300 bg-white px-5 py-4 text-sm font-bold text-zinc-800 transition hover:-translate-y-0.5 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
                  >
                    <Eye className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    Ver vitrine de demonstração
                  </button>
                </div>

                {/* Faixa discreta de confiança */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    Integração Oficial Mercado Pago
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    Conexão Segura (SSL)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    0% de comissão sobre vendas
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    15 dias grátis sem cartão
                  </span>
                </div>
              </div>

              {/* Composição Visual Animada (100% CSS) */}
              <div className="lg:col-span-6">
                <div className="vm-float relative">
                  {/* Badge flutuante de novo pedido */}
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-800 shadow-md sm:absolute sm:-top-4 sm:right-4 sm:z-10 sm:mb-0 dark:border-emerald-500/30 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-black/40">
                    <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                      <span className="vm-pulse-dot absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    <span>Novo pedido recebido</span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
                    {/* Mini-card da Vitrine */}
                    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-lg sm:col-span-6 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/40">
                      <div className="bg-gradient-to-br from-rose-600 to-pink-600 px-4 py-4 text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-rose-100 text-xs font-black text-rose-700 dark:border-white/30 dark:bg-zinc-950/80 dark:text-rose-300">
                            DC
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold">
                              Doces da Clara
                            </p>
                            <p className="text-[11px] text-white/90">
                              Pagamento na encomenda via Pix
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5 p-3.5">
                        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-800/70">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                            <Calendar className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                            Datas disponíveis
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                              23/12 • Tarde
                            </span>
                            <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              24/12 • Manhã
                            </span>
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-800/50">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            Bolo Natalino Frutas
                          </p>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                            Serve 15 fatias
                          </p>
                          <div className="mt-1.5 flex items-center justify-between">
                            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">
                              R$ 135,00
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Check className="h-3 w-3" />
                              1x
                            </span>
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-800/50">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            Chocotone Trufado
                          </p>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                            Ganache belga 900g
                          </p>
                          <div className="mt-1.5 flex items-center justify-between">
                            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-50">
                              R$ 89,90
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              <Plus className="h-3 w-3" />
                              1x
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card do Pedido Chegando Pronto no WhatsApp */}
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-lg sm:col-span-6 dark:border-emerald-500/25 dark:bg-emerald-950/35 dark:shadow-black/40">
                      <div className="mb-2.5 flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <MessageCircle className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <p className="text-xs font-extrabold text-emerald-950 dark:text-emerald-200">
                            Chega pronto no seu WhatsApp
                          </p>
                          <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                            Tudo somado e organizado
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 rounded-xl border border-emerald-200/80 bg-white p-3.5 text-xs leading-relaxed text-zinc-800 shadow-2xs dark:border-emerald-500/20 dark:bg-zinc-900 dark:text-zinc-200">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-50">
                          Olá Doces da Clara! Gostaria de fazer uma encomenda:
                        </p>
                        <div className="text-[11px] text-zinc-600 dark:text-zinc-300">
                          <p>
                            <strong className="text-zinc-900 dark:text-zinc-100">Cliente:</strong> Mariana Silva
                          </p>
                          <p>
                            <strong className="text-zinc-900 dark:text-zinc-100">Data/Turno:</strong> 24/12 (Qui) • Manhã
                          </p>
                          <p>
                            <strong className="text-zinc-900 dark:text-zinc-100">Recebimento:</strong> Retirada no local
                          </p>
                        </div>
                        <div className="border-t border-zinc-100 pt-1.5 text-[11px] dark:border-zinc-800">
                          <p className="font-bold text-zinc-900 dark:text-zinc-100">Itens do Pedido:</p>
                          <p>• 1x Bolo Natalino (R$ 135,00)</p>
                          <p>• 1x Chocotone Trufado (R$ 89,90)</p>
                        </div>
                        <div className="rounded-lg bg-emerald-50 p-2 text-[11px] dark:bg-emerald-500/15">
                          <div className="flex justify-between">
                            <span className="text-zinc-600 dark:text-zinc-300">Valor Total:</span>
                            <strong className="text-zinc-900 dark:text-zinc-50">R$ 224,90</strong>
                          </div>
                          <div className="mt-0.5 flex justify-between text-emerald-800 dark:text-emerald-300">
                            <span className="font-bold">Valor na confirmação (50%):</span>
                            <strong className="font-extrabold">R$ 112,45</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* B2. Vídeo Oficial de Apresentação + Seção "Veja na prática" */}
        <section className="border-b border-zinc-200 bg-white py-12 sm:py-16 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mx-auto max-w-6xl px-4">
            {/* Vídeo Oficial YouTube (Facade Click-to-Play) */}
            <div className="mx-auto max-w-4xl">
              <div className="mx-auto max-w-2xl text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                  Apresentação Oficial
                </span>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                  Conheça o VitriMini em 2 minutos
                </h2>
                <p className="mt-2 text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
                  Veja na prática como seu cliente faz o pedido e como você recebe no WhatsApp ou no painel.
                </p>
              </div>

              <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 shadow-lg sm:rounded-3xl dark:border-zinc-800 dark:shadow-black/50">
                <div className="relative aspect-video w-full">
                  {youtubePlaying ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&rel=0&modestbranding=1`}
                      title="Conheça o VitriMini em 2 minutos"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setYoutubePlaying(true)}
                      aria-label="Reproduzir vídeo oficial de apresentação do VitriMini"
                      className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
                    >
                      <img
                        src={youtubeThumbSrc}
                        alt="Thumbnail do vídeo de apresentação do VitriMini"
                        loading="lazy"
                        decoding="async"
                        onError={() => {
                          const fallback = `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`;
                          if (youtubeThumbSrc !== fallback) {
                            setYoutubeThumbSrc(fallback);
                          }
                        }}
                        onLoad={(e) => {
                          const fallback = `https://i.ytimg.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`;
                          if (
                            e.currentTarget.naturalWidth <= 120 &&
                            youtubeThumbSrc !== fallback
                          ) {
                            setYoutubeThumbSrc(fallback);
                          }
                        }}
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-zinc-950/50 via-zinc-950/15 to-transparent transition group-hover:bg-zinc-950/25"
                      />
                      <span
                        aria-hidden="true"
                        className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-xl shadow-rose-600/35 ring-4 ring-white/25 transition duration-300 group-hover:scale-110 group-hover:bg-rose-700 sm:h-20 sm:w-20"
                      >
                        <Play className="h-7 w-7 translate-x-0.5 fill-current sm:h-8 sm:w-8" />
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 text-center">
                <Link
                  to="/criar"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100/80 sm:text-sm dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/25"
                >
                  Testar grátis por 15 dias
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Prova Visual Real — "Veja na prática" */}
            <div
              ref={practiceSectionRef}
              className="mt-12 overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-50/80 p-5 sm:p-8 lg:p-10 dark:border-zinc-800 dark:bg-zinc-900/70"
            >
              <div className="mx-auto max-w-2xl text-center">
                <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Veja na prática
                </span>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                  Como o cliente pede e como você recebe no painel
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  Alterne entre a tela do seu cliente no celular e o seu painel de pedidos.
                </p>

                {/* Abas clicáveis */}
                <div
                  role="tablist"
                  aria-label="Visualização da vitrine e do painel"
                  className="mt-5 inline-flex flex-wrap justify-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs sm:gap-2 dark:border-zinc-700 dark:bg-zinc-800/80"
                >
                  <button
                    type="button"
                    role="tab"
                    id="practice-tab-client"
                    aria-controls="practice-tabpanel"
                    aria-selected={practiceTab === 'client'}
                    onClick={() => handlePracticeTabChange('client')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                      practiceTab === 'client'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700/70'
                    }`}
                  >
                    <Smartphone className="h-4 w-4 shrink-0" />
                    Visão do Cliente
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="practice-tab-merchant"
                    aria-controls="practice-tabpanel"
                    aria-selected={practiceTab === 'merchant'}
                    onClick={() => handlePracticeTabChange('merchant')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                      practiceTab === 'merchant'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-transparent text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700/70'
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4 shrink-0" />
                    Painel do Lojista
                  </button>
                </div>
              </div>

              {/* Conteúdo das Abas: Vídeo em cima no mobile (>=360px) e 2 colunas no desktop */}
              <div
                role="tabpanel"
                id="practice-tabpanel"
                aria-labelledby={
                  practiceTab === 'client'
                    ? 'practice-tab-client'
                    : 'practice-tab-merchant'
                }
                className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center lg:gap-12"
              >
                {/* Coluna 1: Mockup de Smartphone Premium com Vídeo Real */}
                <div className="relative mx-auto flex w-full max-w-[320px] justify-center">
                  {/* Brilho ambiente discreto rosa-coral + azul escuro */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-4 rounded-[3rem] bg-gradient-to-tr from-rose-600/20 via-zinc-900/15 to-rose-500/20 blur-2xl dark:from-rose-600/25 dark:via-rose-500/10 dark:to-indigo-500/20"
                  />

                  <div className="relative mx-auto w-full max-w-[300px] rounded-[2.25rem] border-[8px] border-zinc-900 bg-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 dark:ring-1 dark:ring-white/10">
                    {/* Detalhe discreto de topo do aparelho */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-2 z-10 h-1.5 w-16 -translate-x-1/2 rounded-full bg-zinc-900/80 ring-1 ring-white/15"
                    />

                    {/* Viewport fixa 430x932 para CLS = 0 */}
                    <div className="relative aspect-[430/932] w-full overflow-hidden rounded-[1.7rem] bg-zinc-900">
                      <video
                        ref={practiceVideoRef}
                        src={shouldLoadVideo ? activeDemo.videoSrc : undefined}
                        poster={activeDemo.posterSrc}
                        muted
                        loop
                        playsInline
                        preload="none"
                        aria-label={activeDemo.videoAriaLabel}
                        onPlay={() => setIsVideoPlaying(true)}
                        onPause={() => setIsVideoPlaying(false)}
                        className="h-full w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={handleTogglePracticeVideo}
                        aria-label={
                          isVideoPlaying
                            ? 'Pausar demonstração em vídeo'
                            : 'Reproduzir demonstração em vídeo'
                        }
                        aria-pressed={isVideoPlaying}
                        className="absolute bottom-3 right-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-zinc-900/80 text-white shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
                      >
                        {isVideoPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Coluna 2: Copy Curta + 3 Bullets + CTAs */}
                <div className="min-w-0 space-y-5">
                  <div className="space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300">
                      {activeDemo.badge}
                    </span>
                    <h3 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
                      {activeDemo.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {activeDemo.subtitle}
                    </p>
                  </div>

                  <ul className="space-y-3.5">
                    {activeDemo.bullets.map((bullet) => (
                      <li
                        key={bullet.title}
                        className="flex items-start gap-3 rounded-2xl border border-zinc-200/90 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                            {bullet.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-zinc-400">
                            {bullet.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                    <Link
                      to="/criar"
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:-translate-y-0.5 hover:bg-rose-700 dark:hover:bg-rose-500"
                    >
                      Criar minha vitrine grátis
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setDemoOpen(true)}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-300 bg-white px-5 py-3.5 text-sm font-bold text-zinc-900 transition hover:-translate-y-0.5 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
                    >
                      <Eye className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      Testar vitrine interativa
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* C. Experiência Completa de Recebimento de Pedidos */}
        <section className="bg-white py-14 sm:py-18 dark:bg-zinc-950">
          <div className="mx-auto max-w-6xl px-4">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Muito além de mensagens soltas
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                O pedido não chega só no WhatsApp — ele cai organizado no seu painel
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
                Cada encomenda feita na vitrine é registrada automaticamente no Painel de Gestão do VitriMini e também enviada pronta para o seu WhatsApp.
              </p>
            </Reveal>

            <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Reveal
                delayMs={40}
                className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-rose-200 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rose-500/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                    <LayoutDashboard className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      1. Painel de Gestão VitriMini
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Controle completo sem depender de conversas perdidas
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-200">
                  {[
                    'Lista automática de pedidos com itens, quantidades, data e turno escolhidos.',
                    'Atualização de status em 1 clique (Recebido, Em preparo, Pronto / Saiu para entrega).',
                    'Link de acompanhamento em tempo real para o cliente ver cada etapa no navegador.',
                    'Confirmação de pagamento e resumo financeiro organizado sem planilhas.',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>

              <Reveal
                delayMs={120}
                className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:hover:border-emerald-500/50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      2. Resumo pronto no seu WhatsApp
                    </h3>
                    <p className="text-xs text-emerald-800/80 dark:text-emerald-300/90">
                      Agilidade para confirmar detalhes com o cliente
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-200">
                  {[
                    'Mensagem já formatada com nome do cliente, itens e observações.',
                    'Valor total e pagamento antecipado (0%, 50% ou 100%) já calculados.',
                    'Tipo de recebimento (retirada ou entrega) e endereço preenchidos na hora.',
                    'Zero cálculo manual e zero confusão entre uma produção e outra.',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* D. Como Funciona (3 Passos Simples) */}
        <section
          id="como-funciona"
          className="border-y border-zinc-200 bg-zinc-50 py-14 sm:py-18 dark:border-zinc-800 dark:bg-zinc-900/40"
        >
          <div className="mx-auto max-w-6xl px-4">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Simples do começo ao fim
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                Sua vitrine no ar em 3 passos
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal
                    key={item.step}
                    delayMs={idx * 90}
                    className="relative rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-400">
                        Passo {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.description}
                    </p>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* E. O que o VitriMini entrega (6 Funcionalidades Consolidadas) */}
        <section id="funcionalidades" className="bg-white py-14 sm:py-18 dark:bg-zinc-950">
          <div className="mx-auto max-w-6xl px-4">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Funcionalidades
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                O que o VitriMini entrega para o seu negócio
              </h2>
              <p className="mt-2 text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
                Tudo o que você precisa para vender mais pela bio e organizar cada pedido do início ao pagamento.
              </p>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_FUNCTIONALITIES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal
                    key={item.title}
                    delayMs={idx * 60}
                    className={`min-w-0 rounded-2xl border p-6 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                      item.highlight
                        ? 'border-rose-200 bg-rose-50/40 hover:border-rose-300 dark:border-rose-500/35 dark:bg-rose-950/35 dark:hover:border-rose-500/50'
                        : 'border-zinc-200 bg-white hover:border-rose-200 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rose-500/35'
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        item.highlight
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.description}
                    </p>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* F. Para quem é (Nichos — SEO de cauda longa) */}
        <section
          id="nichos"
          className="border-t border-zinc-200 bg-zinc-50/60 py-14 sm:py-18 dark:border-zinc-800 dark:bg-zinc-900/40"
        >
          <div className="mx-auto max-w-6xl px-4">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Para quem é o VitriMini
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                Ideal para pequenos negócios e vendas sob encomenda
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {NICHES.map((niche, idx) => {
                const Icon = niche.icon;
                return (
                  <Reveal key={niche.title} delayMs={idx * 60}>
                    <div className="h-full min-w-0 rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-rose-200 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-rose-500/35">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3.5 text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                        {niche.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {niche.description}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              {nicheConfig && (
                <Link
                  to="/"
                  className="cursor-pointer rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 transition hover:border-rose-200 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-500/40 dark:hover:text-rose-400"
                >
                  Página Inicial VitriMini
                </Link>
              )}
              {NICHE_LINKS_LIST.filter(
                (n) => !nicheConfig || n.slug !== nicheConfig.slug
              ).map((n) => (
                <Link
                  key={n.slug}
                  to={n.path}
                  className="cursor-pointer rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 transition hover:border-rose-200 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-500/40 dark:hover:text-rose-400"
                >
                  {n.navLabel}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* G. Seção de Planos */}
        <section
          id="valor"
          className="border-t border-zinc-200 bg-white py-14 sm:py-18 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="mx-auto max-w-5xl px-4">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                <Store className="h-3.5 w-3.5" />
                15 Dias Grátis sem Cartão na 1ª Vitrine • 0% de Comissão
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                Comece grátis hoje sem cartão. Escolha seu plano quando quiser continuar.
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Ative seu plano em minutos e receba todo o valor das vendas direto na sua conta, com 0% de comissão do VitriMini.
              </p>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Plano Essencial Mensal */}
              <Reveal className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/40 p-7 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/80">
                <div>
                  <span className="inline-block rounded-full bg-zinc-200/80 px-3 py-1 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                    Essencial Mensal
                  </span>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400">R$</span>
                    <span className="text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                      9,90
                    </span>
                    <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      / mês
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                    Ideal para começar: até 20 produtos, 3 categorias e pagamento online via Mercado Pago.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-200">
                    {ESSENTIAL_BENEFITS.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-white dark:bg-zinc-700 dark:text-zinc-100">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/criar"
                  className="mt-7 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-300 bg-white px-6 py-3.5 text-sm font-bold text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  Começar 15 dias grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Reveal>

              {/* Plano Pro Mensal */}
              <Reveal className="flex flex-col justify-between rounded-2xl border-2 border-rose-500 bg-rose-50/30 p-7 shadow-sm dark:border-rose-500 dark:bg-zinc-900 dark:bg-gradient-to-b dark:from-rose-950/40 dark:to-zinc-900 dark:shadow-lg dark:shadow-rose-950/30">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-block rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">
                      Pro Mensal
                    </span>
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                      Mais popular
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400">R$</span>
                    <span className="text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                      14,90
                    </span>
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                      / mês
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                    Apenas R$ 5,00 a mais que o Essencial para liberar produtos e categorias ilimitados + VitriLink na bio.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-200">
                    {PRO_BENEFITS.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/criar"
                  className="mt-7 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-600/20 transition hover:-translate-y-0.5 hover:bg-rose-700 dark:hover:bg-rose-500"
                >
                  Testar Pro por 15 dias grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Reveal>

              {/* Plano Pro Anual */}
              <Reveal className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-7 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-block rounded-full bg-zinc-900 px-3 py-1 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
                      Pro Anual
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                      2 meses grátis
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400">R$</span>
                    <span className="text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
                      149,00
                    </span>
                    <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      / ano
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Equivalente a R$ 12,41/mês — economia de R$ 29,80 no ano inteiro.
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-zinc-700 dark:text-zinc-200">
                    {PRO_BENEFITS.map((benefit) => (
                      <li key={benefit} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/criar"
                  className="mt-7 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-300 bg-white px-6 py-3.5 text-sm font-bold text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  Testar Pro por 15 dias grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>

            <Reveal className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                    Pague como preferir
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-zinc-400">
                    Escolha entre <strong className="font-bold text-zinc-900 dark:text-zinc-100">Pix</strong> (sem renovação automática) ou{' '}
                    <strong className="font-bold text-zinc-900 dark:text-zinc-100">Cartão de Crédito</strong> (cobrança todo mês ou ano no mesmo dia, com cancelamento direto no painel).
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  <Link
                    to="/termos"
                    className="cursor-pointer underline decoration-zinc-300 underline-offset-4 transition hover:text-rose-600 dark:decoration-zinc-700 dark:hover:text-rose-400"
                  >
                    Termos de Uso
                  </Link>
                  <Link
                    to="/privacidade"
                    className="cursor-pointer underline decoration-zinc-300 underline-offset-4 transition hover:text-rose-600 dark:decoration-zinc-700 dark:hover:text-rose-400"
                  >
                    Política de Privacidade
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* H. Perguntas Frequentes (FAQ Acordeão) */}
        <section
          id="duvidas"
          className="border-t border-zinc-200 bg-zinc-50/70 py-14 sm:py-18 dark:border-zinc-800 dark:bg-zinc-900/40"
        >
          <div className="mx-auto max-w-3xl px-4">
            <Reveal className="text-center">
              <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Tire suas dúvidas
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                Perguntas Frequentes
              </h2>
            </Reveal>

            <div className="mt-8 space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `faq-panel-${idx}`;
                return (
                  <Reveal
                    key={item.question}
                    delayMs={idx * 45}
                    className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-zinc-900 transition hover:bg-zinc-50 dark:text-zinc-100 dark:hover:bg-zinc-800/70"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 dark:text-zinc-400 ${
                          isOpen ? 'rotate-180 text-rose-600 dark:text-rose-400' : ''
                        }`}
                      />
                    </button>

                    <div
                      id={panelId}
                      className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="border-t border-zinc-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
                          {item.answer}
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* I. CTA Final Limpo */}
        <section className="border-t border-zinc-200 bg-zinc-900 py-14 text-white sm:py-16 dark:border-zinc-800 dark:bg-gradient-to-b dark:from-zinc-900 dark:to-zinc-950">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <Reveal className="space-y-5">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {nicheConfig?.ctaHeadline ??
                  'Pronto para receber pedidos organizados no WhatsApp?'}
              </h2>
              <p className="mx-auto max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                {nicheConfig?.ctaSubtitle ??
                  'Monte sua vitrine digital gratuitamente em poucos minutos, teste por 15 dias grátis e venda com 0% de comissão.'}
              </p>
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                <Link
                  to="/criar"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition hover:-translate-y-0.5 hover:bg-rose-500"
                >
                  Criar minha vitrine grátis
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setDemoOpen(true)}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-800 px-6 py-4 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-zinc-700"
                >
                  <Eye className="h-4 w-4 text-rose-400" />
                  Ver exemplo
                </button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* J. Rodapé */}
      <Footer />

      {demoOpen && <DemoStoreModal onClose={() => setDemoOpen(false)} />}
    </div>
  );
}
