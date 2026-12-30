import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Info,
  Plus,
  Minus,
  X,
  Copy,
  Check,
  MessageCircle,
  Loader2,
  AlertCircle,
  Calendar,
  MapPin,
  Store,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import type {
  Catalog,
  CreateOrderResponse,
  OrderPaymentChannel,
  OrderPaymentMethod,
} from '../types/catalog';
import { getStoreInitials } from '../constants/themes';
import {
  getNichePatternStyle,
  hexToRgba,
  resolveStoreTheme,
} from '../utils/storeTheme';
import { buildCategorySections } from '../utils/categoryGrouping';
import { ThemedButton } from '../components/ThemedButton';
import {
  createStoreOrder,
  getPublicStore,
  getSafeErrorMessage,
  trackPublicOrder,
} from '../services/api';
import {
  formatCurrency,
  formatPhoneMask,
  isValidBrazilianPhone,
  phoneToDDI,
  resolveImageUrl,
  safeRedirect,
} from '../utils/format';
import { applyPageSeo } from '../utils/seo';
import { filterActiveDeliverySlots } from '../utils/deliverySchedule';
import { StorePageSkeleton } from '../components/Skeletons';
import { AuthModal } from '../components/AuthModal';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import logoIcon from '../assets/logo-icon.png';

export function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === 'true';
  const { user } = useAuth();
  const { isDark } = useTheme();

  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkingStock, setCheckingStock] = useState(false);
  const [stockAlert, setStockAlert] = useState<string | null>(null);

  // Checkout form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [preferredSchedule, setPreferredSchedule] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>(
    'pickup'
  );
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('PIX');
  const [paymentChannel, setPaymentChannel] =
    useState<OrderPaymentChannel>('WHATSAPP');
  const [onlineMethod, setOnlineMethod] = useState<'PIX' | 'CARD'>('PIX');
  const [onlinePaid, setOnlinePaid] = useState(false);
  const [copiedOnlinePix, setCopiedOnlinePix] = useState(false);
  const [address, setAddress] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [copiedPix, setCopiedPix] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string>('');

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const programmaticScrollTimerRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);

  const wasLoggedInRef = useRef(false);

  useEffect(() => {
    if (!user) {
      if (wasLoggedInRef.current) {
        wasLoggedInRef.current = false;
        setCustomerName('');
        setCustomerPhone('');
      }
      return;
    }
    wasLoggedInRef.current = true;
    setCustomerName((prev) => prev || user.name || '');
    if (user.phone) {
      setCustomerPhone((prev) => prev || formatPhoneMask(user.phone || ''));
    }
  }, [user]);
  const [createdOrder, setCreatedOrder] = useState<{
    order: CreateOrderResponse;
    whatsappUrl: string;
  } | null>(null);
  const [copiedTrack, setCopiedTrack] = useState(false);

  useEffect(() => {
    const order = createdOrder?.order;
    if (
      !order ||
      order.paymentChannel !== 'MERCADO_PAGO' ||
      onlinePaid ||
      order.paymentStatus === 'PAID'
    ) {
      if (order?.paymentStatus === 'PAID') setOnlinePaid(true);
      return;
    }

    const timer = setInterval(() => {
      void trackPublicOrder(order.trackingCode)
        .then((res) => {
          if (res.paymentStatus === 'PAID') {
            setOnlinePaid(true);
          }
        })
        .catch(() => {});
    }, 4000);

    return () => clearInterval(timer);
  }, [createdOrder, onlinePaid]);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    getPublicStore(slug, isPreview)
      .then((data) => {
        setCatalog(data);
        const acceptPix = data.mpAcceptPix !== false;
        const acceptCard = data.mpAcceptCard !== false;
        const hasAnyOnline = Boolean(data.onlinePaymentAvailable) && (acceptPix || acceptCard);
        setPaymentChannel(hasAnyOnline ? 'MERCADO_PAGO' : 'WHATSAPP');
        if (acceptPix) {
          setOnlineMethod('PIX');
        } else if (acceptCard) {
          setOnlineMethod('CARD');
        }

        const storeDescription =
          data.notes?.trim().slice(0, 155) ||
          `Confira os produtos de ${data.storeName} e faça sua encomenda online direto pelo WhatsApp.`;
        const firstProductImg = data.products.find((p) => p.imageUrl)?.imageUrl;
        const ogImage =
          resolveImageUrl(data.logoUrl) ||
          resolveImageUrl(firstProductImg) ||
          'https://vitrimini.com.br/og-cover.png?v=20261127';

        applyPageSeo({
          title: `${data.storeName} — Vitrine de Encomendas | VitriMini`,
          description: storeDescription,
          canonicalPath: `/c/${data.slug}`,
          ogImage,
          noindex: isPreview && data.status !== 'ACTIVE',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Store',
            name: data.storeName,
            description: storeDescription,
            url: `https://vitrimini.com.br/c/${data.slug}`,
            image: ogImage,
            makesOffer: data.products.slice(0, 20).map((p) => ({
              '@type': 'Offer',
              priceCurrency: 'BRL',
              price: (p.priceCents / 100).toFixed(2),
              availability: p.available
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
              itemOffered: {
                '@type': 'Product',
                name: p.name,
                ...(p.description ? { description: p.description } : {}),
                ...(p.imageUrl ? { image: p.imageUrl } : {}),
              },
            })),
          },
        });

        const activeSlots = filterActiveDeliverySlots(data.deliveryDates);
        if (activeSlots.length > 0) {
          setSelectedDate(activeSlots[0]);
        } else if (data.deliveryDates.length > 0) {
          setSelectedDate('A combinar com a loja');
        }
      })
      .catch((err) => {
        setError(
          getSafeErrorMessage(
            err,
            'Vitrine não encontrada ou indisponível no momento.'
          )
        );
      })
      .finally(() => setLoading(false));
  }, [slug, isPreview]);

  function updateQty(productId: string, delta: number) {
    setCart((prev) => {
      const nextQty = (prev[productId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: nextQty };
    });
  }

  const cartSummary = useMemo(() => {
    if (!catalog) return { count: 0, totalCents: 0, items: [] };
    const items = catalog.products
      .filter((p) => (cart[p.id] || 0) > 0 && p.available)
      .map((p) => ({
        product: p,
        qty: cart[p.id],
        subtotalCents: p.priceCents * cart[p.id],
      }));

    const count = items.reduce((acc, item) => acc + item.qty, 0);
    const totalCents = items.reduce((acc, item) => acc + item.subtotalCents, 0);
    return { count, totalCents, items };
  }, [catalog, cart]);

  const depositCents = useMemo(() => {
    if (!catalog || catalog.depositPct <= 0) return 0;
    return Math.round((cartSummary.totalCents * catalog.depositPct) / 100);
  }, [catalog, cartSummary.totalCents]);

  const minOrderCents = catalog?.minOrderCents ?? 0;
  const missingForMinOrder =
    minOrderCents > 0 ? Math.max(0, minOrderCents - cartSummary.totalCents) : 0;
  const belowMinOrder = missingForMinOrder > 0;
  const belowMpMin = cartSummary.totalCents < 100;

  const { hasCategories, sections: categorySections } = useMemo(
    () => buildCategorySections(catalog?.categories, catalog?.products ?? []),
    [catalog?.categories, catalog?.products]
  );

  const currentActiveSectionId = useMemo(() => {
    if (!hasCategories || categorySections.length === 0) return '';
    if (
      activeSectionId &&
      categorySections.some((s) => s.id === activeSectionId)
    ) {
      return activeSectionId;
    }
    return categorySections[0].id;
  }, [hasCategories, categorySections, activeSectionId]);

  useEffect(() => {
    if (!hasCategories || categorySections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScrollRef.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top
          );
        if (visible.length > 0) {
          const id = visible[0].target.getAttribute('data-section-id');
          if (id) setActiveSectionId(id);
        }
      },
      {
        rootMargin: '-76px 0px -65% 0px',
        threshold: 0,
      }
    );

    for (const section of categorySections) {
      const el = sectionRefs.current[section.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [hasCategories, categorySections]);

  useEffect(() => {
    if (!currentActiveSectionId) return;
    const tabBtn = tabRefs.current[currentActiveSectionId];
    if (tabBtn) {
      tabBtn.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [currentActiveSectionId]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
    };
  }, []);

  function scrollToCategorySection(sectionId: string) {
    setActiveSectionId(sectionId);
    const el = sectionRefs.current[sectionId];
    if (!el) return;

    isProgrammaticScrollRef.current = true;
    if (programmaticScrollTimerRef.current) {
      window.clearTimeout(programmaticScrollTimerRef.current);
    }
    programmaticScrollTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 650);

    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleCopyPixKey() {
    if (!catalog?.pixKey) return;
    await navigator.clipboard.writeText(catalog.pixKey);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2000);
  }

  async function verifyCartStockBeforeProceed(): Promise<boolean> {
    if (!slug || !catalog) return false;
    setCheckingStock(true);
    setStockAlert(null);

    try {
      const freshCatalog = await getPublicStore(slug, isPreview);
      setCatalog(freshCatalog);

      const soldOutNames: string[] = [];
      const nextCart: Record<string, number> = {};

      for (const [prodId, qty] of Object.entries(cart)) {
        if (qty <= 0) continue;
        const freshProd = freshCatalog.products.find((p) => p.id === prodId);
        if (!freshProd || !freshProd.available) {
          const oldProd = catalog.products.find((p) => p.id === prodId);
          soldOutNames.push(freshProd?.name || oldProd?.name || 'Produto');
        } else {
          nextCart[prodId] = qty;
        }
      }

      if (soldOutNames.length > 0) {
        setCart(nextCart);
        setCheckoutOpen(false);
        setStockAlert(
          soldOutNames.length === 1
            ? `Ops! O item "${soldOutNames[0]}" acabou de esgotar e foi removido do seu carrinho.`
            : `Ops! Os seguintes itens acabaram de esgotar e foram removidos do carrinho: ${soldOutNames.join(', ')}.`
        );
        return false;
      }

      return true;
    } catch {
      // Se houver falha momentânea na rede durante a checagem, permite seguir com os itens locais
      return true;
    } finally {
      setCheckingStock(false);
    }
  }

  async function handleOpenCheckout() {
    if (belowMinOrder) return;
    const ok = await verifyCartStockBeforeProceed();
    if (!ok) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setCheckoutOpen(true);
  }

  const activeDeliveryDates = useMemo(
    () => (catalog ? filterActiveDeliverySlots(catalog.deliveryDates) : []),
    [catalog]
  );

  async function handleSendWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    if (!catalog || cartSummary.items.length === 0) return;
    if (!user) {
      setCheckoutOpen(false);
      setAuthModalOpen(true);
      return;
    }

    setOrderError(null);
    if (!isValidBrazilianPhone(customerPhone)) {
      setOrderError('Informe um WhatsApp válido com DDD: (99) 99999-9999.');
      return;
    }

    const ok = await verifyCartStockBeforeProceed();
    if (!ok) return;

    setSubmittingOrder(true);
    try {
      const chosenDate =
        activeDeliveryDates.length > 0 && selectedDate
          ? selectedDate
          : catalog.deliveryDates.length > 0
            ? 'A combinar com a loja'
            : preferredSchedule.trim() || null;

      const effectivePaymentChannel: OrderPaymentChannel =
        catalog.onlinePaymentAvailable && !belowMpMin
          ? paymentChannel
          : 'WHATSAPP';
      const effectivePaymentMethod: OrderPaymentMethod =
        catalog.onlinePaymentAvailable
          ? effectivePaymentChannel === 'MERCADO_PAGO'
            ? onlineMethod
            : 'OTHER'
          : paymentMethod;

      const orderRes = await createStoreOrder(catalog.slug, {
        customerName: customerName.trim(),
        customerPhone: phoneToDDI(customerPhone),
        deliveryType: fulfillmentType === 'delivery' ? 'DELIVERY' : 'PICKUP',
        deliveryAddress:
          fulfillmentType === 'delivery' ? address.trim() : null,
        deliveryDate: chosenDate,
        paymentMethod: effectivePaymentMethod,
        paymentChannel: effectivePaymentChannel,
        notes: customerNotes.trim() || null,
        items: cartSummary.items.map((item) => ({
          productId: item.product.id,
          quantity: item.qty,
        })),
      });

      const paymentLabelMap: Record<OrderPaymentMethod, string> = {
        PIX: 'Pix',
        CARD: 'Cartão',
        CASH: 'Dinheiro',
        OTHER: 'Outro',
      };

      const lines: string[] = [
        `Olá *${catalog.storeName}*! Fiz o *Pedido #${orderRes.orderNumber}* pela sua *VitriMini*:`,
        '',
        `*Cliente:* ${customerName.trim()}`,
      ];

      if (chosenDate) {
        lines.push(`*Data/Turno:* ${chosenDate}`);
      }

      lines.push(
        fulfillmentType === 'delivery'
          ? `*Recebimento:* Entrega — ${address.trim()}`
          : `*Recebimento:* Retirada no local`
      );
      lines.push(
        `*Pagamento:* ${
          catalog.onlinePaymentAvailable && effectivePaymentChannel === 'WHATSAPP'
            ? 'A combinar no WhatsApp'
            : paymentLabelMap[effectivePaymentMethod]
        }`
      );

      lines.push('', '*Itens do Pedido:*');
      for (const item of cartSummary.items) {
        lines.push(
          `• ${item.qty}x ${item.product.name} (${formatCurrency(item.subtotalCents)})`
        );
      }

      lines.push('', `*Total:* ${formatCurrency(orderRes.totalCents)}`);

      if (catalog.depositPct > 0) {
        lines.push(
          `*Pagamento no pedido (${catalog.depositPct}%):* ${formatCurrency(Math.round((orderRes.totalCents * catalog.depositPct) / 100))}`
        );
      }

      if (customerNotes.trim()) {
        lines.push('', `*Observações:* ${customerNotes.trim()}`);
      }

      lines.push('', `*Acompanhar pedido:* ${orderRes.trackingUrl}`);

      const whatsappUrl = `https://wa.me/${catalog.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
      setOnlinePaid(orderRes.paymentStatus === 'PAID');
      setCart({});
      if (orderRes.paymentChannel === 'MERCADO_PAGO' && orderRes.mpCheckoutUrl) {
        if (!safeRedirect(orderRes.mpCheckoutUrl)) {
          setOrderError(
            'Não foi possível abrir a página de pagamento com segurança. Tente novamente.'
          );
        }
        return;
      }
      setCreatedOrder({ order: orderRes, whatsappUrl });
      if (orderRes.paymentChannel !== 'MERCADO_PAGO') {
        window.open(whatsappUrl, '_blank');
      }
    } catch (err) {
      setOrderError(
        getSafeErrorMessage(
          err,
          'Não foi possível registrar seu pedido agora. Tente novamente.'
        )
      );
    } finally {
      setSubmittingOrder(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <StorePageSkeleton />
      </div>
    );
  }

  if (error || !catalog) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 text-center text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
        <div className="fixed top-4 right-4 z-20">
          <ThemeToggle compact />
        </div>
        <BrandLogo className="mb-5 h-9 w-auto object-contain" />
        <AlertCircle className="h-10 w-10 text-zinc-400 dark:text-zinc-500" />
        <h1 className="mt-3 text-lg font-bold text-zinc-900 dark:text-zinc-50">
          Vitrine indisponível
        </h1>
        <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
          {error || 'Verifique o endereço ou entre em contato com o vendedor.'}
        </p>
        <Link
          to="/"
          className="mt-5 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Criar vitrine
        </Link>
      </div>
    );
  }

  const resolvedTheme = resolveStoreTheme(
    catalog.themeColor,
    catalog.storeAppearance,
    { forceDark: isDark }
  );
  const selectedOptionStyle = {
    borderColor: resolvedTheme.primaryColor,
    backgroundColor: hexToRgba(
      resolvedTheme.primaryColor,
      resolvedTheme.isDark ? 0.18 : 0.08
    ),
    color: resolvedTheme.isDark ? '#FAFAFA' : '#18181B',
  };
  const nichePatternStyle = getNichePatternStyle(
    resolvedTheme.nichePreset,
    resolvedTheme.primaryColor,
    resolvedTheme.isDark
  );
  const logoSrc = resolveImageUrl(catalog.logoUrl);
  const initials = getStoreInitials(catalog.storeName);

  return (
    <div
      style={{
        ...resolvedTheme.cssVars,
        backgroundColor: resolvedTheme.bgColor,
        color: resolvedTheme.textColor,
      }}
      className={`relative min-h-screen pb-28 ${resolvedTheme.isDark ? 'dark' : ''}`}
    >
      {nichePatternStyle && (
        <div
          aria-hidden="true"
          style={nichePatternStyle}
          className="pointer-events-none absolute inset-0"
        />
      )}

      {isPreview && catalog.status !== 'ACTIVE' && (
        <div className="relative z-10 bg-indigo-600 px-4 py-1.5 text-center text-xs font-bold text-white">
          MODO PRÉVIA DE DEMONSTRAÇÃO — Vitrine ainda não publicada
        </div>
      )}

      {/* Cover Visual estilo iFood + Logo sobreposta */}
      <header className="relative z-10">
        <div
          style={{
            background: `linear-gradient(125deg, ${resolvedTheme.primaryColor} 0%, ${resolvedTheme.isDark ? '#18181B' : '#1F1A17'} 155%)`,
          }}
          className="relative z-0 h-28 w-full overflow-hidden sm:h-32"
        >
          <div
            aria-hidden="true"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
            className="pointer-events-none absolute inset-0"
          />
          <div className="relative mx-auto flex h-full max-w-xl items-start justify-end gap-2 px-4 pt-3.5">
            {user && (
              <Link
                to="/meus-pedidos"
                className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-black/35"
              >
                <ShoppingBag className="h-3 w-3" />
                Meus Pedidos
              </Link>
            )}
            <ThemeToggle compact />
          </div>
        </div>

        {/* Bloco da marca abaixo da capa */}
        <div className="relative z-10 mx-auto max-w-xl px-4">
          <div className="flex items-start gap-3.5 pb-1">
            <div className="-mt-8 shrink-0">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={`Logo da vitrine ${catalog.storeName}`}
                  decoding="async"
                  fetchPriority="high"
                  style={{
                    borderColor: resolvedTheme.bgColor,
                  }}
                  className="h-18 w-18 rounded-2xl border-4 bg-white object-cover shadow-md dark:bg-zinc-900"
                />
              ) : (
                <div
                  style={{
                    backgroundColor: resolvedTheme.surfaceColor,
                    borderColor: resolvedTheme.bgColor,
                    color: resolvedTheme.outlineColor,
                  }}
                  className="flex h-18 w-18 items-center justify-center rounded-2xl border-4 shadow-md"
                >
                  <span className="text-lg font-extrabold tracking-tight">
                    {initials}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 pt-2.5">
              <h1
                style={{ color: resolvedTheme.textColor }}
                className="truncate text-xl font-extrabold tracking-tight sm:text-2xl"
              >
                {catalog.storeName}
              </h1>
              {catalog.paymentNotice?.trim() ? (
                <p
                  style={{ color: resolvedTheme.textMutedColor }}
                  className="mt-0.5 line-clamp-1 text-xs font-medium"
                >
                  {catalog.paymentNotice}
                </p>
              ) : (
                <p
                  style={{ color: resolvedTheme.textMutedColor }}
                  className="mt-0.5 flex items-center gap-1.5 text-xs font-medium"
                >
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Aberto para encomendas
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-xl space-y-4 px-4 pt-3 pb-6">
        {/* Faixa compacta de infos (Datas/turnos + Pedido mínimo) estilo iFood */}
        {(activeDeliveryDates.length > 0 || (catalog.minOrderCents ?? 0) > 0) && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {activeDeliveryDates.map((date, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor: resolvedTheme.surfaceColor,
                  borderColor: resolvedTheme.borderColor,
                  color: resolvedTheme.textColor,
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-2xs"
              >
                <Calendar
                  style={{ color: resolvedTheme.outlineColor }}
                  className="h-3.5 w-3.5 shrink-0"
                />
                {date}
              </span>
            ))}

            {(catalog.minOrderCents ?? 0) > 0 && (
              <span
                style={{
                  backgroundColor: resolvedTheme.surfaceColor,
                  borderColor: resolvedTheme.borderColor,
                  color: resolvedTheme.textMutedColor,
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-2xs"
              >
                <ShoppingBag
                  style={{ color: resolvedTheme.outlineColor }}
                  className="h-3.5 w-3.5 shrink-0"
                />
                Mín.{' '}
                <strong
                  style={{ color: resolvedTheme.textColor }}
                  className="font-bold tabular-nums"
                >
                  {formatCurrency(catalog.minOrderCents!)}
                </strong>
              </span>
            )}
          </div>
        )}

        {/* Avisos adaptados ao tema da loja */}
        {catalog.notes && (
          <div
            style={{
              backgroundColor: hexToRgba(
                resolvedTheme.primaryColor,
                resolvedTheme.isDark ? 0.14 : 0.08
              ),
              borderColor: hexToRgba(
                resolvedTheme.primaryColor,
                resolvedTheme.isDark ? 0.28 : 0.18
              ),
              color: resolvedTheme.textColor,
            }}
            className={`flex items-start gap-2.5 ${resolvedTheme.radiusClass} border px-3.5 py-2.5`}
          >
            <Info
              style={{ color: resolvedTheme.outlineColor }}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <p className="whitespace-pre-line text-xs leading-relaxed">
              {catalog.notes}
            </p>
          </div>
        )}

        {/* Alerta de item esgotado durante a compra */}
        {stockAlert && (
          <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{stockAlert}</span>
            </div>
            <button
              type="button"
              onClick={() => setStockAlert(null)}
              aria-label="Fechar aviso"
              className="rounded-full p-0.5 text-rose-500 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Lista de Produtos — Foto-First (Grade 2 colunas estilo Opção B + iFood) */}
        {(() => {
          const renderProductCard = (
            product: Catalog['products'][number],
            featured = false
          ) => {
            const qty = cart[product.id] || 0;
            const imgSrc = resolveImageUrl(product.imageUrl);

            return (
              <article
                key={product.id}
                className={`group flex flex-col ${
                  featured ? 'col-span-2' : ''
                } ${product.available ? '' : 'opacity-75'}`}
              >
                <div
                  className={`relative w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800 ${
                    featured ? 'aspect-[16/9]' : 'aspect-square'
                  }`}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={`${product.name} — ${catalog.storeName}`}
                      loading={featured ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
                        product.available ? '' : 'grayscale'
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-medium text-zinc-400 dark:text-zinc-500">
                      Sem foto
                    </div>
                  )}

                  {!product.available ? (
                    <span className="absolute inset-x-0 bottom-0 bg-zinc-950/85 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-white">
                      Esgotado
                    </span>
                  ) : (
                    <div className="absolute right-2 bottom-2">
                      {qty > 0 ? (
                        <div
                          style={{
                            backgroundColor: resolvedTheme.surfaceColor,
                            borderColor: resolvedTheme.borderColor,
                          }}
                          className="flex items-center gap-1.5 rounded-full border p-1 shadow-md backdrop-blur-xs"
                        >
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, -1)}
                            aria-label="Diminuir quantidade"
                            style={{
                              color: resolvedTheme.textColor,
                            }}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition hover:bg-zinc-500/10 active:scale-95"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span
                            style={{ color: resolvedTheme.textColor }}
                            className="min-w-4 text-center text-xs font-extrabold tabular-nums"
                          >
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(product.id, 1)}
                            aria-label="Aumentar quantidade"
                            style={{
                              backgroundColor: resolvedTheme.primaryColor,
                              color: resolvedTheme.textOnPrimary,
                            }}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full shadow-xs transition hover:brightness-95 active:scale-95"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, 1)}
                          aria-label={`Adicionar ${product.name}`}
                          style={{
                            backgroundColor: resolvedTheme.primaryColor,
                            color: resolvedTheme.textOnPrimary,
                          }}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-md transition hover:brightness-95 active:scale-95"
                        >
                          <Plus className="h-4.5 w-4.5 stroke-[2.5]" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      style={{ color: resolvedTheme.textColor }}
                      className={`font-bold leading-snug ${
                        featured ? 'text-base' : 'line-clamp-2 text-sm'
                      }`}
                    >
                      {product.name}
                    </h3>
                  </div>

                  {product.description && (
                    <p
                      style={{ color: resolvedTheme.textMutedColor }}
                      className={`mt-0.5 text-xs leading-relaxed ${
                        featured ? 'line-clamp-2' : 'line-clamp-1'
                      }`}
                    >
                      {product.description}
                    </p>
                  )}

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span
                      style={{
                        color: product.available
                          ? resolvedTheme.textColor
                          : resolvedTheme.textMutedColor,
                      }}
                      className="text-sm font-extrabold tabular-nums sm:text-base"
                    >
                      {formatCurrency(product.priceCents)}
                    </span>
                    {!product.available && (
                      <span className="shrink-0 rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                        Indisponível
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          };

          const renderProductGrid = (items: Catalog['products']) => {
            const hasFeaturedFirst = items.length >= 3 && items.length % 2 === 1;
            return (
              <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 sm:gap-y-6">
                {items.map((product, index) =>
                  renderProductCard(product, hasFeaturedFirst && index === 0)
                )}
              </div>
            );
          };

          if (!hasCategories) {
            return (
              <section className="space-y-3 pt-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h2
                    style={{ color: resolvedTheme.textColor }}
                    className="text-base font-extrabold tracking-tight"
                  >
                    Cardápio
                  </h2>
                  <span
                    style={{ color: resolvedTheme.textMutedColor }}
                    className="text-[11px] font-semibold tabular-nums"
                  >
                    {catalog.products.length}{' '}
                    {catalog.products.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                {renderProductGrid(catalog.products)}
              </section>
            );
          }

          return (
            <div className="space-y-5">
              {/* Barra horizontal sticky de categorias */}
              <nav
                aria-label="Navegação por categorias"
                style={{
                  backgroundColor: hexToRgba(resolvedTheme.bgColor, 0.92),
                  borderColor: resolvedTheme.borderColor,
                }}
                className="sticky top-0 z-30 -mx-4 border-b px-4 py-2.5 backdrop-blur-md"
              >
                <div
                  role="tablist"
                  aria-label="Categorias do cardápio"
                  className="flex gap-2 overflow-x-auto no-scrollbar"
                >
                  {categorySections.map((section) => {
                    const active = currentActiveSectionId === section.id;
                    return (
                      <button
                        key={section.id}
                        ref={(el) => {
                          tabRefs.current[section.id] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => scrollToCategorySection(section.id)}
                        style={
                          active
                            ? {
                                backgroundColor: resolvedTheme.primaryColor,
                                color: resolvedTheme.textOnPrimary,
                                borderColor: resolvedTheme.primaryColor,
                              }
                            : {
                                backgroundColor: resolvedTheme.surfaceColor,
                                color: resolvedTheme.textMutedColor,
                                borderColor: resolvedTheme.borderColor,
                              }
                        }
                        className="shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition"
                      >
                        {section.title}
                      </button>
                    );
                  })}
                </div>
              </nav>

              {/* Seções contínuas por categoria */}
              <div className="space-y-6">
                {categorySections.map((section, idx) => (
                  <section
                    key={section.id}
                    ref={(el) => {
                      sectionRefs.current[section.id] = el;
                    }}
                    data-section-id={section.id}
                    style={
                      idx > 0
                        ? { borderColor: resolvedTheme.borderColor }
                        : undefined
                    }
                    className={`scroll-mt-16 space-y-3 ${
                      idx > 0 ? 'border-t pt-5' : ''
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h2
                        style={{ color: resolvedTheme.textColor }}
                        className="text-base font-extrabold tracking-tight"
                      >
                        {section.title}
                      </h2>
                      <span
                        style={{ color: resolvedTheme.textMutedColor }}
                        className="shrink-0 text-[11px] font-semibold"
                      >
                        {section.products.length}{' '}
                        {section.products.length === 1 ? 'item' : 'itens'}
                      </span>
                    </div>

                    {renderProductGrid(section.products)}
                  </section>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Assinatura Viral VitriMini */}
        <footer className="pt-6 text-center">
          <a
            href="https://vitrimini.com.br"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              backgroundColor: resolvedTheme.surfaceColor,
              borderColor: resolvedTheme.borderColor,
              color: resolvedTheme.textMutedColor,
            }}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs shadow-2xs transition hover:opacity-90"
          >
            <img
              src={logoIcon}
              alt=""
              className="h-4 w-4 object-contain"
            />
            <span>
              Vitrine digital criada com{' '}
              <strong style={{ color: resolvedTheme.textColor }} className="font-bold">
                VitriMini
              </strong>
            </span>
          </a>
        </footer>
      </main>

      {/* Barra Flutuante Inferior da Sacola (estilo iFood) */}
      {cartSummary.count > 0 && (
        <div
          style={{
            backgroundColor: hexToRgba(resolvedTheme.bgColor, 0.92),
            borderColor: resolvedTheme.borderColor,
          }}
          className="fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur-md"
        >
          {belowMinOrder && (
            <div className="mx-auto mb-2 max-w-xl rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-center text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
              Adicione mais{' '}
              <strong className="tabular-nums">
                {formatCurrency(missingForMinOrder)}
              </strong>{' '}
              para atingir o pedido mínimo ({formatCurrency(minOrderCents)})
            </div>
          )}
          <div className="mx-auto max-w-xl">
            <button
              type="button"
              onClick={handleOpenCheckout}
              disabled={checkingStock || belowMinOrder}
              style={{
                backgroundColor: resolvedTheme.primaryColor,
                color: resolvedTheme.textOnPrimary,
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-full px-5 py-3.5 text-sm font-bold shadow-lg transition hover:brightness-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-2.5">
                {checkingStock ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span
                    style={{
                      backgroundColor: hexToRgba(
                        resolvedTheme.textOnPrimary,
                        0.2
                      ),
                    }}
                    className="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold tabular-nums"
                  >
                    {cartSummary.count}
                  </span>
                )}
                <span>Ver pedido</span>
              </span>
              <span className="text-sm font-extrabold tabular-nums">
                {formatCurrency(cartSummary.totalCents)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Checkout Drawer / Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[1px] sm:items-center sm:p-4 dark:bg-black/75">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-zinc-200/80 bg-white p-6 text-zinc-900 shadow-2xl sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Finalizar Encomenda
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCheckoutOpen(false);
                  setCreatedOrder(null);
                  setOrderError(null);
                }}
                aria-label="Fechar"
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createdOrder ? (
              <div className="mt-5 space-y-4 text-center">
                {createdOrder.order.paymentChannel === 'MERCADO_PAGO' &&
                !onlinePaid ? (
                  <>
                    <div>
                      <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                        Pedido #{createdOrder.order.orderNumber} — Pague para confirmar
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Total:{' '}
                        <strong className="text-zinc-900 dark:text-zinc-100">
                          {formatCurrency(createdOrder.order.totalCents)}
                        </strong>
                        . Assim que o pagamento cair, seu pedido é confirmado na hora.
                      </p>
                    </div>

                    {createdOrder.order.mpQrCodeBase64 &&
                      createdOrder.order.mpPixCopyPaste && (
                        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                          <div className="mx-auto inline-block rounded-xl bg-white p-3 shadow-xs">
                            <img
                              src={createdOrder.order.mpQrCodeBase64}
                              alt={`QR Code Pix do Pedido #${createdOrder.order.orderNumber} em ${catalog.storeName}`}
                              className="h-44 w-44 object-contain"
                            />
                          </div>
                          <ThemedButton
                            type="button"
                            fill="solid"
                            resolvedTheme={resolvedTheme}
                            onClick={async () => {
                              await navigator.clipboard.writeText(
                                createdOrder.order.mpPixCopyPaste || ''
                              );
                              setCopiedOnlinePix(true);
                              setTimeout(() => setCopiedOnlinePix(false), 2000);
                            }}
                            className="w-full py-3 text-xs font-bold shadow-xs"
                          >
                            {copiedOnlinePix ? (
                              <>
                                <Check className="h-4 w-4" />
                                Código Pix copiado!
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" />
                                Copiar código Pix
                              </>
                            )}
                          </ThemedButton>
                          <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Aguardando confirmação automática...
                          </p>
                        </div>
                      )}

                    {createdOrder.order.mpCheckoutUrl && (
                      <ThemedButton
                        href={createdOrder.order.mpCheckoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        fill="solid"
                        resolvedTheme={resolvedTheme}
                        className="w-full py-3.5 text-sm font-bold shadow-lg"
                      >
                        Pagar com Cartão no Mercado Pago
                      </ThemedButton>
                    )}
                  </>
                ) : (
                  <>
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                      <Check className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                        {onlinePaid
                          ? `Pagamento confirmado! Pedido #${createdOrder.order.orderNumber}`
                          : `Pedido #${createdOrder.order.orderNumber} registrado!`}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {onlinePaid
                          ? 'Seu pagamento foi aprovado e a loja já recebeu seu pedido.'
                          : 'Acompanhe o status em tempo real pelo link abaixo ou conclua o envio no WhatsApp da loja.'}
                      </p>
                    </div>
                  </>
                )}

                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5 text-left dark:border-zinc-800 dark:bg-zinc-950/60">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Link de acompanhamento
                  </p>
                  <p className="mt-1 truncate font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {createdOrder.order.trackingUrl}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(
                          createdOrder.order.trackingUrl
                        );
                        setCopiedTrack(true);
                        setTimeout(() => setCopiedTrack(false), 2000);
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      {copiedTrack ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar link
                        </>
                      )}
                    </button>
                    <Link
                      to={`/pedido/${createdOrder.order.trackingCode}`}
                      className="flex flex-1 items-center justify-center rounded-xl bg-zinc-900 px-3 py-2 text-xs font-bold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                    >
                      Acompanhar pedido
                    </Link>
                  </div>
                </div>

                <a
                  href={createdOrder.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-5 w-5" />
                  Abrir WhatsApp da Loja
                </a>
              </div>
            ) : (
            <form onSubmit={handleSendWhatsApp} className="mt-4 space-y-4">
              {user && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Pedido salvo na sua conta (<strong>{user.name.split(' ')[0]}</strong>)
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Nome *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Como devemos te chamar?"
                  className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  WhatsApp (com DDD) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  required
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(formatPhoneMask(e.target.value))
                  }
                  placeholder="(75) 99999-9999"
                  className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              {catalog.onlinePaymentAvailable &&
              (catalog.mpAcceptPix !== false || catalog.mpAcceptCard !== false) ? (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Como deseja pagar?
                  </label>
                  <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {catalog.mpAcceptPix !== false && (
                      <button
                        type="button"
                        disabled={belowMpMin}
                        onClick={() => {
                          setPaymentChannel('MERCADO_PAGO');
                          setOnlineMethod('PIX');
                        }}
                        style={
                          !belowMpMin &&
                          paymentChannel === 'MERCADO_PAGO' &&
                          onlineMethod === 'PIX'
                            ? selectedOptionStyle
                            : undefined
                        }
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          belowMpMin
                            ? 'cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-500'
                            : paymentChannel === 'MERCADO_PAGO' && onlineMethod === 'PIX'
                              ? 'cursor-pointer'
                              : 'cursor-pointer border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        Pagar com Pix
                      </button>
                    )}
                    {catalog.mpAcceptCard !== false && (
                      <button
                        type="button"
                        disabled={belowMpMin}
                        onClick={() => {
                          setPaymentChannel('MERCADO_PAGO');
                          setOnlineMethod('CARD');
                        }}
                        style={
                          !belowMpMin &&
                          paymentChannel === 'MERCADO_PAGO' &&
                          onlineMethod === 'CARD'
                            ? selectedOptionStyle
                            : undefined
                        }
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          belowMpMin
                            ? 'cursor-not-allowed border-zinc-200 bg-zinc-50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-500'
                            : paymentChannel === 'MERCADO_PAGO' && onlineMethod === 'CARD'
                              ? 'cursor-pointer'
                              : 'cursor-pointer border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        Pagar com Cartão
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPaymentChannel('WHATSAPP')}
                      style={
                        belowMpMin || paymentChannel === 'WHATSAPP'
                          ? selectedOptionStyle
                          : undefined
                      }
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        belowMpMin || paymentChannel === 'WHATSAPP'
                          ? ''
                          : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      } ${
                        catalog.mpAcceptPix !== false && catalog.mpAcceptCard !== false
                          ? 'sm:col-span-2'
                          : ''
                      }`}
                    >
                      Combinar no WhatsApp
                    </button>
                  </div>
                  {belowMpMin && (
                    <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      Pagamento online disponível para pedidos a partir de R$ 1,00.
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Forma de Pagamento
                  </label>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'PIX', label: 'Pix' },
                        { id: 'CARD', label: 'Cartão' },
                        { id: 'CASH', label: 'Dinheiro' },
                        { id: 'OTHER', label: 'Outro' },
                      ] as const
                    ).map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        style={
                          paymentMethod === pm.id
                            ? selectedOptionStyle
                            : undefined
                        }
                        className={`cursor-pointer rounded-xl border py-2 text-xs font-bold transition ${
                          paymentMethod === pm.id
                            ? ''
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Seleção Visual de Datas/Turnos em Grade (Pills) ou Fallback Opcional */}
              {activeDeliveryDates.length > 0 ? (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Escolha a Data / Turno *
                  </label>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeDeliveryDates.map((date) => {
                      const isSelected = selectedDate === date;
                      return (
                        <button
                          key={date}
                          type="button"
                          onClick={() => setSelectedDate(date)}
                          style={isSelected ? selectedOptionStyle : undefined}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                            isSelected
                              ? 'ring-1 ring-current'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-200 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <span className="truncate">{date}</span>
                          {isSelected && (
                            <Check className="h-4 w-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : catalog.deliveryDates.length > 0 ? (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
                  <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
                    Data / Turno:
                  </strong>{' '}
                  A combinar com a loja
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Preferência de data/horário (opcional)
                  </label>
                  <input
                    type="text"
                    value={preferredSchedule}
                    onChange={(e) => setPreferredSchedule(e.target.value)}
                    placeholder="Ex: Sexta-feira à tarde"
                    className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Forma de Recebimento
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('pickup')}
                    style={
                      fulfillmentType === 'pickup'
                        ? selectedOptionStyle
                        : undefined
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                      fulfillmentType === 'pickup'
                        ? ''
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    Retirada
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('delivery')}
                    style={
                      fulfillmentType === 'delivery'
                        ? selectedOptionStyle
                        : undefined
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                      fulfillmentType === 'delivery'
                        ? ''
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <MapPin className="h-4 w-4" />
                    Entrega
                  </button>
                </div>
              </div>

              {fulfillmentType === 'delivery' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Endereço completo para entrega *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Rua, número, bairro e ponto de referência"
                    className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Observações (opcional)
                </label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Ex: Sem passas, escrita no bolo..."
                  className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              {/* Resumo Financeiro + Pix */}
              <div className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">Valor Total</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-50">
                    {formatCurrency(cartSummary.totalCents)}
                  </span>
                </div>

                {!catalog.onlinePaymentAvailable && catalog.depositPct > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      Valor antecipado ({catalog.depositPct}%)
                    </span>
                    <span className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(depositCents)}
                    </span>
                  </div>
                )}

                {!catalog.onlinePaymentAvailable && catalog.pixKey && (
                  <div className="mt-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Chave Pix da Loja
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900">
                      <span className="truncate font-mono text-xs text-zinc-800 dark:text-zinc-200">
                        {catalog.pixKey}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPixKey}
                        className="flex shrink-0 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                      >
                        {copiedPix ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400 dark:text-emerald-600" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copiar Pix
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {orderError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-300">
                  {orderError}
                </div>
              )}

              <ThemedButton
                type="submit"
                fill="solid"
                resolvedTheme={resolvedTheme}
                disabled={submittingOrder}
                className="w-full py-3.5 text-sm font-bold shadow-lg"
              >
                {submittingOrder ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <MessageCircle className="h-5 w-5" />
                )}
                {submittingOrder
                  ? 'Registrando pedido...'
                  : 'Confirmar e Enviar no WhatsApp'}
              </ThemedButton>
            </form>
            )}
          </div>
        </div>
      )}

      {authModalOpen && (
        <AuthModal
          initialTab="register"
          defaultPhone={customerPhone}
          headline="Crie sua conta rápida para finalizar seu pedido"
          subheadline="É só nome, WhatsApp, e-mail e senha. Assim você acompanha seus pedidos com segurança."
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(auth) => {
            if (!customerName.trim() && auth.user.name) {
              setCustomerName(auth.user.name);
            }
            if (!customerPhone.trim() && auth.user.phone) {
              setCustomerPhone(formatPhoneMask(auth.user.phone));
            }
            setAuthModalOpen(false);
            setCheckoutOpen(true);
          }}
        />
      )}
    </div>
  );
}
