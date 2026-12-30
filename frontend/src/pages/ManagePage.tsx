import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Save,
  Plus,
  Trash2,
  ExternalLink,
  ImagePlus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
  BarChart3,
  Settings2,
  Eye,
  QrCode,
  CreditCard,
  Sparkles,
  X,
  Link2,
  Store,
  Palette,
  Wallet,
  CalendarClock,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import type {
  BioLinksConfig,
  ButtonFill,
  ButtonShape,
  Catalog,
  CatalogPlanCode,
  Category,
  CreateCatalogResponse,
  StoreAppearanceConfig,
} from '../types/catalog';
import {
  getTheme,
  THEMES,
  type ThemeId,
} from '../constants/themes';
import { resolveStoreTheme } from '../utils/storeTheme';
import { SettingsSectionCard } from '../components/SettingsSectionCard';
import { AppearanceControls } from '../components/AppearanceControls';
import {
  cancelCatalogSubscription,
  createCardSubscription,
  getApiErrorCode,
  getCatalogById,
  getMercadoPagoConnectUrl,
  getSafeErrorMessage,
  renewCatalog,
  syncCardSubscription,
  updateCatalogById,
} from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  centsToPriceInput,
  formatPhoneMask,
  formatPriceInput,
  isValidBrazilianPhone,
  parsePriceToCents,
  phoneToDDI,
  resolveImageUrl,
  safeRedirect,
} from '../utils/format';
import { blobToDataUrl, compressImage } from '../utils/compressImage';
import { applyPageSeo } from '../utils/seo';
import { LogoUploader } from '../components/LogoUploader';
import { DeliveryScheduleEditor } from '../components/DeliveryScheduleEditor';
import { CatalogOrdersTab } from '../components/CatalogOrdersTab';
import { CatalogAnalyticsTab } from '../components/CatalogAnalyticsTab';
import { CatalogLivePreview } from '../components/CatalogLivePreview';
import { BioLinksTab } from '../components/BioLinksTab';
import { normalizeBioLinksConfig } from '../utils/bioLinks';
import { PixPaymentModal } from '../components/PixPaymentModal';
import { PlanSelectorModal, type PlanOption } from '../components/PlanSelectorModal';
import {
  ConnectMercadoPagoModal,
  isMpInviteDismissed,
} from '../components/ConnectMercadoPagoModal';

const ShareCatalogModal = lazy(() =>
  import('../components/ShareCatalogModal').then((m) => ({
    default: m.ShareCatalogModal,
  }))
);
import { ManagePageSkeleton } from '../components/Skeletons';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  MobileHeaderButton,
  MobileHeaderDrawer,
} from '../components/MobileHeaderMenu';
import { CategoryManagerCard } from '../components/CategoryManagerCard';

interface EditableProduct {
  id?: string;
  localId: string;
  categoryId?: string | null;
  name: string;
  description: string;
  priceInput: string;
  available: boolean;
  imageUrl: string | null;
  previewDataUrl?: string;
  blob?: Blob;
}

type ManageTab = 'orders' | 'analytics' | 'catalog' | 'biolink';
type CatalogSectionId = 'plan' | 'identity' | 'appearance' | 'payments' | 'schedule';

function formatPlanDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('pt-BR');
}

const SHAPE_LABELS: Record<ButtonShape, string> = {
  professional: 'Profissional',
  modern: 'Moderno',
  relaxed: 'Descontraído',
};

const FILL_LABELS: Record<ButtonFill, string> = {
  solid: 'Sólido',
  outline: 'Contorno',
};

export function ManagePage() {
  const { catalogId } = useParams<{ catalogId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<ManageTab>('orders');
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [renewingTrial, setRenewingTrial] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planModalError, setPlanModalError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanOption | null>(null);
  const [mpLoading, setMpLoading] = useState(false);
  const [mpInviteCatalogId, setMpInviteCatalogId] = useState<string | null>(
    null
  );
  const [mpFeedback, setMpFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [subscriptionFeedback, setSubscriptionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [cancelSubModalOpen, setCancelSubModalOpen] = useState(false);
  const [cancelingSubscription, setCancelingSubscription] = useState(false);
  const [paymentModalData, setPaymentModalData] =
    useState<CreateCatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [catalogMeta, setCatalogMeta] = useState<Pick<
    Catalog,
    | 'id'
    | 'slug'
    | 'status'
    | 'isTrial'
    | 'expiresAt'
    | 'planType'
    | 'billingType'
    | 'mpPreapprovalId'
    | 'subscriptionStatus'
    | 'autoRenew'
    | 'canceledAt'
    | 'nextBillingAt'
    | 'onlinePaymentEnabled'
    | 'mpConnected'
    | 'hasProAccess'
    | 'entitlements'
  > | null>(null);

  const [storeName, setStoreName] = useState('');
  const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(null);
  const [logoBlob, setLogoBlob] = useState<Blob | null>(null);
  const [logoPreviewDataUrl, setLogoPreviewDataUrl] = useState<string | null>(
    null
  );
  const [removeLogo, setRemoveLogo] = useState(false);
  const [themeColor, setThemeColor] = useState<ThemeId>('rose');
  const [storeAppearance, setStoreAppearance] = useState<StoreAppearanceConfig>(
    () => {
      const resolved = resolveStoreTheme('rose');
      return {
        bgColor: resolved.bgColor,
        primaryColor: resolved.primaryColor,
        buttonShape: resolved.buttonShape,
        buttonFill: resolved.buttonFill,
        nichePreset: resolved.nichePreset,
      };
    }
  );
  const [openSection, setOpenSection] = useState<CatalogSectionId | null>(
    'identity'
  );

  const [whatsapp, setWhatsapp] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [depositPct, setDepositPct] = useState(50);
  const [minOrderInput, setMinOrderInput] = useState('0,00');
  const [paymentNotice, setPaymentNotice] = useState('');
  const [deliveryDates, setDeliveryDates] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [bioLinksConfig, setBioLinksConfig] = useState<BioLinksConfig>(() =>
    normalizeBioLinksConfig(null)
  );
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [deliveryEstimate, setDeliveryEstimate] = useState('');
  const [notifyOrderByEmail, setNotifyOrderByEmail] = useState(true);
  const [products, setProducts] = useState<EditableProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [planModalInitialPlan, setPlanModalInitialPlan] =
    useState<CatalogPlanCode>('PRO_30');
  const [planModalContextMsg, setPlanModalContextMsg] = useState<string | null>(
    null
  );

  function openUpgradeModal(
    initialPlan: CatalogPlanCode = 'PRO_30',
    contextMessage: string | null = null
  ) {
    setPlanModalInitialPlan(initialPlan);
    setPlanModalContextMsg(contextMessage);
    setPlanModalError(null);
    setPlanModalOpen(true);
  }

  const isProTier =
    catalogMeta?.entitlements?.isProTier ??
    Boolean(catalogMeta?.planType === 'PRO' || catalogMeta?.isTrial);
  const maxProducts =
    catalogMeta?.entitlements?.maxProducts ?? (isProTier ? null : 20);
  const maxCategories =
    catalogMeta?.entitlements?.maxCategories ?? (isProTier ? null : 3);
  const canUseMercadoPago =
    catalogMeta?.entitlements?.canUseMercadoPago ??
    catalogMeta?.status === 'ACTIVE';

  const deferredStoreName = useDeferredValue(storeName);
  const deferredPaymentNotice = useDeferredValue(paymentNotice);
  const deferredNotes = useDeferredValue(notes);
  const deferredPickupAddress = useDeferredValue(pickupAddress);
  const deferredDeliveryEstimate = useDeferredValue(deliveryEstimate);
  const deferredDeliveryDates = useDeferredValue(deliveryDates);
  const deferredProducts = useDeferredValue(products);

  const previewProducts = useMemo(
    () =>
      deferredProducts.map((p) => ({
        localId: p.localId,
        name: p.name,
        description: p.description,
        priceInput: p.priceInput,
        available: p.available,
        imageUrl: p.previewDataUrl || resolveImageUrl(p.imageUrl),
        categoryId: p.categoryId ?? null,
      })),
    [deferredProducts]
  );

  const activeTheme = getTheme(themeColor);
  const resolvedStoreTheme = resolveStoreTheme(themeColor, storeAppearance);

  useEffect(() => {
    applyPageSeo({
      title: 'Painel da Vitrine — VitriMini',
      description: 'Painel de gestão de pedidos, financeiro e catálogo da VitriMini.',
      canonicalPath: catalogId ? `/painel/${catalogId}` : '/painel',
      noindex: true,
    });
  }, [catalogId]);

  useEffect(() => {
    const mpStatus = searchParams.get('mp');
    if (mpStatus === 'connected') {
      setMpFeedback({
        type: 'success',
        text: 'Conta Mercado Pago conectada! Seus clientes já podem pagar online na vitrine.',
      });
      setActiveTab('catalog');
      searchParams.delete('mp');
      setSearchParams(searchParams, { replace: true });
    } else if (mpStatus === 'error') {
      setMpFeedback({
        type: 'error',
        text: 'Não foi possível concluir a conexão com o Mercado Pago. Tente novamente.',
      });
      setActiveTab('catalog');
      searchParams.delete('mp');
      setSearchParams(searchParams, { replace: true });
    }

    const subStatus = searchParams.get('subscription');
    if (subStatus === 'return') {
      const preapprovalId = searchParams.get('preapproval_id');
      setActiveTab('catalog');
      setOpenSection('plan');
      searchParams.delete('subscription');
      searchParams.delete('preapproval_id');
      setSearchParams(searchParams, { replace: true });

      if (catalogId) {
        void syncCardSubscription(catalogId, preapprovalId)
          .then((synced) => {
            setCatalogMeta((prev) =>
              prev
                ? {
                    ...prev,
                    status: synced.status,
                    isTrial: synced.isTrial,
                    expiresAt: synced.expiresAt,
                    planType: synced.planType,
                    billingType: synced.billingType,
                    mpPreapprovalId: synced.mpPreapprovalId,
                    subscriptionStatus: synced.subscriptionStatus,
                    autoRenew: synced.autoRenew,
                    canceledAt: synced.canceledAt,
                    nextBillingAt: synced.nextBillingAt,
                    hasProAccess: synced.hasProAccess,
                  }
                : prev
            );
            setSubscriptionFeedback({
              type: 'success',
              text: synced.autoRenew
                ? 'Assinatura no cartão confirmada! Renovação automática ativa.'
                : 'Recebemos o retorno da sua assinatura no cartão! Se o pagamento acabou de ser aprovado, seu plano será atualizado em instantes.',
            });
          })
          .catch(() => {
            setSubscriptionFeedback({
              type: 'success',
              text: 'Recebemos o retorno da sua assinatura no cartão! Se o pagamento acabou de ser aprovado, seu plano será atualizado em instantes.',
            });
          });
      }
    }
  }, [catalogId, searchParams, setSearchParams]);

  useEffect(() => {
    if (authLoading || !catalogId) return;
    if (!user) {
      navigate(`/entrar?redirect=${encodeURIComponent(`/painel/${catalogId}`)}`, {
        replace: true,
      });
      return;
    }

    setLoading(true);
    setError(null);

    getCatalogById(catalogId)
      .then((data) => {
        setCatalogMeta({
          id: data.id,
          slug: data.slug,
          status: data.status,
          isTrial: data.isTrial,
          expiresAt: data.expiresAt,
          planType: data.planType,
          billingType: data.billingType,
          mpPreapprovalId: data.mpPreapprovalId,
          subscriptionStatus: data.subscriptionStatus,
          autoRenew: data.autoRenew,
          canceledAt: data.canceledAt,
          nextBillingAt: data.nextBillingAt,
          onlinePaymentEnabled: data.onlinePaymentEnabled,
          mpConnected: data.mpConnected,
          hasProAccess: data.hasProAccess,
          entitlements: data.entitlements,
        });
        setCategories(data.categories || []);
        setStoreName(data.storeName);
        setExistingLogoUrl(data.logoUrl);
        setThemeColor(
          data.themeColor && data.themeColor in THEMES
            ? (data.themeColor as ThemeId)
            : 'rose'
        );
        const resolved = resolveStoreTheme(data.themeColor, data.storeAppearance);
        setStoreAppearance({
          bgColor: resolved.bgColor,
          primaryColor: resolved.primaryColor,
          buttonShape: resolved.buttonShape,
          buttonFill: resolved.buttonFill,
          nichePreset: resolved.nichePreset,
        });
        setWhatsapp(formatPhoneMask(data.whatsapp));
        setPixKey(data.pixKey || '');
        setDepositPct(data.depositPct);
        setMinOrderInput(centsToPriceInput(data.minOrderCents ?? 0));
        setPaymentNotice(data.paymentNotice || '');
        setDeliveryDates(data.deliveryDates);
        setNotes(data.notes || '');
        setPickupAddress(data.pickupAddress || '');
        setPickupInstructions(data.pickupInstructions || '');
        setDeliveryEstimate(data.deliveryEstimate || '');
        setNotifyOrderByEmail(data.notifyOrderByEmail ?? true);
        setBioLinksConfig(normalizeBioLinksConfig(data.bioLinksConfig));
        setProducts(
          data.products.map((p) => ({
            id: p.id,
            localId: p.id,
            categoryId: p.categoryId ?? null,
            name: p.name,
            description: p.description || '',
            priceInput: centsToPriceInput(p.priceCents),
            available: p.available,
            imageUrl: p.imageUrl,
          }))
        );
      })
      .catch((err) => {
        setError(
          getSafeErrorMessage(
            err,
            'Não foi possível carregar o painel da vitrine agora. Verifique sua conexão.'
          )
        );
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, catalogId, navigate]);

  async function handleLogoSelect(file: File) {
    setError(null);
    try {
      const compressed = await compressImage(file, 400);
      const dataUrl = await blobToDataUrl(compressed);
      setLogoBlob(compressed);
      setLogoPreviewDataUrl(dataUrl);
      setRemoveLogo(false);
    } catch (err) {
      setError(
        getSafeErrorMessage(
          err,
          'Não foi possível processar a imagem selecionada. Tente outra foto.'
        )
      );
    }
  }

  function handleLogoRemove() {
    setLogoBlob(null);
    setLogoPreviewDataUrl(null);
    setExistingLogoUrl(null);
    setRemoveLogo(true);
  }

  function handleAddProduct() {
    if (!isProTier && maxProducts !== null && products.length >= maxProducts) {
      openUpgradeModal(
        'PRO_365',
        `Você atingiu o limite de ${maxProducts} produtos do plano Essencial. Faça upgrade para o Pro Anual (R$ 149/ano — 2 meses grátis) para cadastrar produtos ilimitados.`
      );
      return;
    }

    setProducts((prev) => [
      ...prev,
      {
        localId: crypto.randomUUID(),
        categoryId: null,
        name: '',
        description: '',
        priceInput: '',
        available: true,
        imageUrl: null,
      },
    ]);
  }

  function handleRemoveProduct(localId: string) {
    setProducts((prev) =>
      prev.length > 1 ? prev.filter((p) => p.localId !== localId) : prev
    );
  }

  function handleMoveProduct(index: number, direction: -1 | 1) {
    setProducts((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function handleUpdateProduct(
    localId: string,
    patch: Partial<EditableProduct>
  ) {
    setProducts((prev) =>
      prev.map((p) => (p.localId === localId ? { ...p, ...patch } : p))
    );
  }

  async function handleImageSelect(
    localId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedBlob = await compressImage(file, 800);
      const previewDataUrl = await blobToDataUrl(compressedBlob);
      handleUpdateProduct(localId, {
        blob: compressedBlob,
        previewDataUrl,
      });
    } catch (err) {
      setError(
        getSafeErrorMessage(
          err,
          'Não foi possível processar a imagem selecionada. Tente outra foto.'
        )
      );
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!catalogId) return;

    if (!isValidBrazilianPhone(whatsapp)) {
      setError('Informe um WhatsApp válido com DDD: (99) 99999-9999.');
      return;
    }

    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    setSavedNotice(false);

    try {
      const formData = new FormData();
      formData.append('storeName', storeName.trim());
      formData.append('themeColor', storeAppearance.primaryColor || themeColor);
      formData.append('storeAppearance', JSON.stringify(storeAppearance));
      formData.append('whatsapp', phoneToDDI(whatsapp));
      formData.append('pixKey', pixKey.trim());
      formData.append('depositPct', String(depositPct));
      formData.append(
        'minOrderCents',
        String(parsePriceToCents(minOrderInput))
      );
      formData.append('paymentNotice', paymentNotice.trim());
      formData.append('deliveryDates', JSON.stringify(deliveryDates));
      formData.append('notes', notes.trim());
      formData.append('pickupAddress', pickupAddress.trim());
      formData.append('pickupInstructions', pickupInstructions.trim());
      formData.append('deliveryEstimate', deliveryEstimate.trim());

      if (logoBlob) {
        formData.append('logo', logoBlob, 'logo.webp');
      } else if (removeLogo) {
        formData.append('removeLogo', 'true');
      }

      const validProducts = products.filter((p) => p.name.trim());
      const serialized = validProducts.map((p, idx) => {
        const fieldName = `image_${idx}`;
        if (p.blob) {
          formData.append(fieldName, p.blob, `product_${idx}.webp`);
        }
        return {
          id: p.id,
          categoryId: p.categoryId || null,
          name: p.name.trim(),
          description: p.description.trim() || null,
          priceCents: parsePriceToCents(p.priceInput),
          available: p.available,
          orderIndex: idx,
          imageUrl: p.imageUrl,
          imageField: p.blob ? fieldName : undefined,
        };
      });

      formData.append('products', JSON.stringify(serialized));
      formData.append('notifyOrderByEmail', String(notifyOrderByEmail));

      const updated = await updateCatalogById(catalogId, formData);
      setExistingLogoUrl(updated.logoUrl);
      setLogoBlob(null);
      setLogoPreviewDataUrl(null);
      setRemoveLogo(false);
      if (updated.categories) {
        setCategories(updated.categories);
      }
      setProducts(
        updated.products.map((p) => ({
          id: p.id,
          localId: p.id,
          categoryId: p.categoryId ?? null,
          name: p.name,
          description: p.description || '',
          priceInput: centsToPriceInput(p.priceCents),
          available: p.available,
          imageUrl: p.imageUrl,
        }))
      );
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      const code = getApiErrorCode(err);
      if (code === 'PLAN_LIMIT_PRODUCTS_REACHED') {
        openUpgradeModal(
          'PRO_365',
          getSafeErrorMessage(
            err,
            'Você atingiu o limite de 20 produtos do plano Essencial.'
          )
        );
      } else {
        setError(
          getSafeErrorMessage(
            err,
            'Não foi possível salvar suas alterações agora. Verifique sua conexão e tente novamente.'
          )
        );
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function handleConnectMercadoPago() {
    if (!catalogMeta) return;
    setMpLoading(true);
    setMpFeedback(null);
    try {
      const { authUrl } = await getMercadoPagoConnectUrl(catalogMeta.id);
      if (!safeRedirect(authUrl)) {
        throw new Error(
          'Não foi possível abrir a página de conexão com segurança.'
        );
      }
    } catch (err) {
      setMpFeedback({
        type: 'error',
        text: getSafeErrorMessage(
          err,
          'Não foi possível iniciar a conexão agora.'
        ),
      });
      setMpLoading(false);
    }
  }

  if (loading) {
    return <ManagePageSkeleton />;
  }

  if (error && !catalogMeta) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4 text-center dark:bg-zinc-950">
        <AlertCircle className="h-12 w-12 text-red-500 dark:text-rose-400" />
        <h1 className="mt-3 text-lg font-bold text-stone-900 dark:text-zinc-50">
          Link de edição inválido
        </h1>
        <p className="mt-1 max-w-sm text-sm text-stone-500 dark:text-zinc-400">{error}</p>
        <Link
          to="/"
          className="mt-5 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          Ir para o VitriMini
        </Link>
      </div>
    );
  }

  const publicLink = catalogMeta
    ? `/c/${catalogMeta.slug}${catalogMeta.status !== 'ACTIVE' ? '?preview=true' : ''}`
    : '/';

  const displayedLogo =
    logoPreviewDataUrl ||
    (!removeLogo ? resolveImageUrl(existingLogoUrl) : null);

  return (
    <div className="min-h-screen bg-stone-50 pb-20 dark:bg-zinc-950">
      <header className="relative z-50 border-b border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" className="shrink-0">
              <BrandLogo
                alt="Logo da VitriMini"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <div className="hidden min-w-0 border-l border-stone-200 pl-3 dark:border-zinc-800 md:block">
              <span
                className={`block whitespace-nowrap text-[10px] font-bold uppercase tracking-wider ${activeTheme.primaryText}`}
              >
                Painel de Edição Rápida
              </span>
              <h1 className="truncate text-sm font-extrabold text-stone-900 dark:text-zinc-50 sm:text-base">
                {storeName || 'Minha Vitrine'}
              </h1>
            </div>
          </div>

          <MobileHeaderButton
            open={mobileMenuOpen}
            onToggle={() => setMobileMenuOpen((prev) => !prev)}
          />

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <ThemeToggle compact />
            <Link
              to="/minhas-vitrines"
              className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Minhas Vitrines
            </Link>
            {catalogMeta?.slug && (
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <QrCode className="h-3.5 w-3.5 shrink-0" />
                <span>Divulgar</span>
              </button>
            )}
            <a
              href={publicLink}
              target="_blank"
              rel="noreferrer"
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Ver Vitrine
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>

        <MobileHeaderDrawer
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          eyebrow="Painel de Edição Rápida"
          eyebrowClassName={activeTheme.primaryText}
          title={
            catalogMeta?.slug
              ? `${storeName || 'Minha Vitrine'} (/${catalogMeta.slug})`
              : storeName || 'Minha Vitrine'
          }
        >
          <a
            href={publicLink}
            target="_blank"
            rel="noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-rose-700"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            Ver Vitrine
          </a>

          {catalogMeta?.slug && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setShareModalOpen(true);
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-bold text-stone-800 transition hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
            >
              <QrCode className="h-4 w-4 shrink-0" />
              QR Code da Vitrine
            </button>
          )}

          <Link
            to="/minhas-vitrines"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Store className="h-4 w-4 shrink-0" />
            Minhas Vitrines
          </Link>
        </MobileHeaderDrawer>
      </header>

      <main
        className={`mx-auto mt-6 px-4 ${
          activeTab === 'catalog' || activeTab === 'biolink' ? 'max-w-6xl' : 'max-w-4xl'
        }`}
      >
        {catalogMeta?.isTrial &&
          catalogMeta.expiresAt &&
          new Date(catalogMeta.expiresAt).getTime() > Date.now() && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300">
              <span>
                <strong>15 dias grátis:</strong>{' '}
                {(() => {
                  const days = Math.max(
                    1,
                    Math.ceil(
                      (new Date(catalogMeta.expiresAt).getTime() - Date.now()) /
                        (24 * 60 * 60 * 1000)
                    )
                  );
                  const dateStr = new Date(
                    catalogMeta.expiresAt
                  ).toLocaleDateString('pt-BR');
                  return `${days === 1 ? 'resta 1 dia' : `restam ${days} dias`} (vence em ${dateStr}).`;
                })()}
              </span>
              <button
                type="button"
                disabled={renewingTrial}
                onClick={() =>
                  openUpgradeModal(
                    products.length > 20 ||
                      categories.length > 3 ||
                      bioLinksConfig.enabled
                      ? 'PRO_365'
                      : 'PRO_30'
                  )
                }
                className="cursor-pointer rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                Garantir +1 mês ou Pro
              </button>
            </div>
          )}

        {mpFeedback && (
          <div
            className={`mb-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
              mpFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300'
                : 'border-red-200 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            <span>{mpFeedback.text}</span>
            <button
              type="button"
              onClick={() => setMpFeedback(null)}
              className="cursor-pointer rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {subscriptionFeedback && (
          <div
            className={`mb-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
              subscriptionFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300'
                : 'border-red-200 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            <span>{subscriptionFeedback.text}</span>
            <button
              type="button"
              onClick={() => setSubscriptionFeedback(null)}
              className="cursor-pointer rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {(catalogMeta?.subscriptionStatus === 'PAUSED' ||
          catalogMeta?.subscriptionStatus === 'PAST_DUE') && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs text-rose-950 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                <strong>Falha na cobrança automática:</strong> sua assinatura no cartão foi{' '}
                {catalogMeta.subscriptionStatus === 'PAUSED' ? 'pausada' : 'recusada'} na renovação. Regularize via Cartão ou Pix para manter sua vitrine no ar sem interrupções.
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                openUpgradeModal(
                  catalogMeta.planType === 'PRO' ? 'PRO_365' : 'ESSENTIAL_30',
                  'Regularize o pagamento da sua assinatura via Pix ou atualize seu cartão para manter sua vitrine ativa.'
                )
              }
              className="cursor-pointer rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              Regularizar assinatura
            </button>
          </div>
        )}
        {canUseMercadoPago && !catalogMeta?.mpConnected && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-sky-950 dark:border-sky-500/30 dark:bg-sky-950/35 dark:text-sky-300">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
              <span>
                Sua vitrine tem direito a <strong>Pagamento Online Automático</strong>{' '}
                (Pix e Cartão direto na sua conta Mercado Pago).
              </span>
            </div>
            <button
              type="button"
              disabled={mpLoading}
              onClick={() => void handleConnectMercadoPago()}
              className="cursor-pointer rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              {mpLoading ? 'Abrindo...' : 'Conectar Mercado Pago'}
            </button>
          </div>
        )}

        {/* Abas de Gestão */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-4">
          {[
            { id: 'orders' as const, label: 'Pedidos', icon: ClipboardList },
            { id: 'analytics' as const, label: 'Financeiro', icon: BarChart3 },
            { id: 'catalog' as const, label: 'Vitrine', icon: Settings2 },
            { id: 'biolink' as const, label: 'VitriLink', icon: Link2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={
                  isActive
                    ? {
                        backgroundColor: resolvedStoreTheme.primaryColor,
                        color: resolvedStoreTheme.textOnPrimary,
                      }
                    : undefined
                }
                className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                  isActive
                    ? 'shadow-xs'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.id === 'orders' && pendingOrdersCount > 0 && (
                  <span
                    className={`ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                      isActive
                        ? 'bg-white/25 text-white dark:bg-white/25'
                        : `${activeTheme.primaryBg} ${activeTheme.buttonText}`
                    }`}
                  >
                    {pendingOrdersCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'orders' && catalogId && (
          <CatalogOrdersTab
            catalogId={catalogId}
            storeName={storeName}
            theme={activeTheme}
            onPendingCountChange={setPendingOrdersCount}
          />
        )}

        {activeTab === 'analytics' && catalogId && (
          <CatalogAnalyticsTab
            catalogId={catalogId}
            theme={activeTheme}
            mpIntegration={
              catalogMeta
                ? {
                    catalogMeta: {
                      ...catalogMeta,
                      canUseMercadoPago,
                    },
                    mpLoading,
                    onConnect: () => void handleConnectMercadoPago(),
                    onRequestUpgrade: () => openUpgradeModal('PRO_365'),
                    onMetaChange: (updater) =>
                      setCatalogMeta((prev) =>
                        prev ? { ...prev, ...updater(prev) } : prev
                      ),
                  }
                : undefined
            }
          />
        )}

        {activeTab === 'biolink' && catalogId && catalogMeta && (
          <BioLinksTab
            catalogId={catalogId}
            slug={catalogMeta.slug}
            storeName={storeName}
            logoUrl={logoPreviewDataUrl || existingLogoUrl}
            themeColor={themeColor}
            storeAppearance={storeAppearance}
            notes={notes}
            hasProAccess={Boolean(catalogMeta.hasProAccess)}
            initialConfig={bioLinksConfig}
            products={products.map((p) => ({
              id: p.id || p.localId,
              name: p.name,
              priceCents: parsePriceToCents(p.priceInput),
              imageUrl: p.previewDataUrl || p.imageUrl,
              available: p.available,
            }))}
            onConfigSaved={setBioLinksConfig}
            onRequestUpgrade={() =>
              openUpgradeModal(
                'PRO_365',
                'Faça upgrade para o Plano Pro para publicar e personalizar o seu VitriLink na bio.'
              )
            }
          />
        )}

        {activeTab === 'catalog' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="mb-3 flex justify-end lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(true)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 shadow-2xs transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Eye
                    className="h-4 w-4"
                    style={{ color: resolvedStoreTheme.primaryColor }}
                  />
                  Ver prévia
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-6">
          {/* Categorias do Catálogo */}
          {catalogId && (
            <CategoryManagerCard
              catalogId={catalogId}
              categories={categories}
              isProTier={isProTier}
              maxCategories={maxCategories}
              onCategoriesChange={(nextCats) => {
                setCategories(nextCats);
                const validIds = new Set(nextCats.map((c) => c.id));
                setProducts((prev) =>
                  prev.map((p) =>
                    p.categoryId && !validIds.has(p.categoryId)
                      ? { ...p, categoryId: null }
                      : p
                  )
                );
              }}
              onRequestUpgrade={(_reason, msg) =>
                openUpgradeModal('PRO_365', msg)
              }
            />
          )}

          {/* Produtos - Foco em pausar/reativar e editar preço rapidamente */}
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-stone-900 dark:text-zinc-50">
                    Produtos ({products.length})
                  </h2>
                  {!isProTier && maxProducts !== null && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        products.length >= maxProducts
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {products.length}/{maxProducts} produtos
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  {isProTier
                    ? 'Pause itens esgotados ou adicione novos produtos sem limites.'
                    : `Plano Essencial: até ${maxProducts ?? 20} produtos inclusos.`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddProduct}
                className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${activeTheme.softBg} ${activeTheme.softText}`}
              >
                <Plus className="h-4 w-4" />
                {!isProTier &&
                maxProducts !== null &&
                products.length >= maxProducts
                  ? 'Liberar mais produtos'
                  : 'Adicionar Item'}
              </button>
            </div>

            {!isProTier &&
              maxProducts !== null &&
              products.length > maxProducts && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-200">
                  <span>
                    Você está usando <strong>{products.length}/{maxProducts}</strong> produtos do plano Essencial. Seus itens continuam no ar, mas para adicionar novos faça upgrade para o Plano Pro.
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal(
                        'PRO_365',
                        `Sua vitrine tem ${products.length} produtos (limite de ${maxProducts} no Essencial). Faça upgrade para o Pro Anual para voltar a adicionar itens.`
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                  >
                    <Sparkles className="h-3 w-3" />
                    Upgrade Pro Anual
                  </button>
                </div>
              )}

            {!isProTier &&
              maxProducts !== null &&
              products.length >= Math.ceil(maxProducts * 0.8) &&
              products.length <= maxProducts && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 py-2 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
                  <span>
                    Você já usou <strong>{products.length}/{maxProducts}</strong> produtos do Essencial. No <strong>Pro Anual (R$ 149/ano — 2 meses grátis)</strong> você tem produtos e categorias ilimitados.
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal(
                        'PRO_365',
                        'Desbloqueie produtos e categorias ilimitados + VitriLink por R$ 12,41/mês no Pro Anual.'
                      )
                    }
                    className="cursor-pointer font-bold text-rose-700 underline hover:text-rose-800 dark:text-rose-300 dark:hover:text-rose-200"
                  >
                    Ver Pro Anual
                  </button>
                </div>
              )}

            <div className="mt-4 space-y-3">
              {products.map((product, index) => {
                const displayImg =
                  product.previewDataUrl || resolveImageUrl(product.imageUrl);

                return (
                  <div
                    key={product.localId}
                    className={`rounded-xl border p-3.5 transition ${
                      product.available
                        ? 'border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60'
                        : 'border-rose-200 bg-stone-100/80 opacity-75 dark:border-rose-500/30 dark:bg-zinc-800/50'
                    }`}
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5 dark:border-zinc-800">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold uppercase tracking-wide text-stone-400 dark:text-zinc-400 tabular-nums">
                          #{index + 1}
                        </span>
                        {/* Switch de Status de Estoque */}
                        <button
                        type="button"
                        role="switch"
                        aria-checked={product.available}
                        onClick={() =>
                          handleUpdateProduct(product.localId, {
                            available: !product.available,
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-2.5"
                      >
                        <span
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                            product.available ? 'bg-emerald-600' : 'bg-red-500'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform dark:bg-white ${
                              product.available
                                ? 'translate-x-5.5'
                                : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            product.available
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-300'
                              : 'bg-red-100 text-red-700 dark:bg-rose-950/30 dark:text-rose-300'
                          }`}
                        >
                          {product.available
                            ? 'Disponível'
                            : 'Esgotado (Inativo)'}
                        </span>
                      </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {products.length > 1 && (
                          <div className="mr-1 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveProduct(index, -1)}
                              disabled={index === 0}
                              title="Mover para cima"
                              aria-label={`Mover produto ${index + 1} para cima`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveProduct(index, 1)}
                              disabled={index === products.length - 1}
                              title="Mover para baixo"
                              aria-label={`Mover produto ${index + 1} para baixo`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        {products.length > 1 && (
                          confirmDeleteId === product.localId ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-red-700 dark:text-rose-300">
                              Excluir item?
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                handleRemoveProduct(product.localId);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                            >
                              Sim, excluir
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.localId)}
                            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-rose-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir
                          </button>
                        )
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <label className="group relative flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-50 hover:border-stone-500 dark:border-zinc-700 dark:bg-zinc-800/80 dark:hover:border-zinc-500">
                        {displayImg ? (
                          <img
                            src={displayImg}
                            alt={
                              product.name.trim()
                                ? `Foto do produto ${product.name.trim()}`
                                : 'Foto do produto cadastrado'
                            }
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImagePlus className="h-5 w-5 text-stone-400 dark:text-zinc-400" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleImageSelect(product.localId, e)}
                          className="hidden"
                        />
                      </label>

                      <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <input
                            type="text"
                            value={product.name}
                            onChange={(e) =>
                              handleUpdateProduct(product.localId, {
                                name: e.target.value,
                              })
                            }
                            placeholder="Nome do produto"
                            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                          />
                        </div>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-500 dark:text-zinc-400">
                            R$
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={product.priceInput}
                            onChange={(e) =>
                              handleUpdateProduct(product.localId, {
                                priceInput: formatPriceInput(e.target.value),
                              })
                            }
                            placeholder="0,00"
                            className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="text"
                            value={product.description}
                            onChange={(e) =>
                              handleUpdateProduct(product.localId, {
                                description: e.target.value,
                              })
                            }
                            placeholder="Descrição"
                            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                          />
                        </div>
                        {categories.length > 0 && (
                          <div className="sm:col-span-3">
                            <select
                              value={product.categoryId ?? ''}
                              onChange={(e) =>
                                handleUpdateProduct(product.localId, {
                                  categoryId: e.target.value || null,
                                })
                              }
                              aria-label="Categoria do produto"
                              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:focus:border-zinc-400"
                            >
                              <option value="">Sem categoria (Outros)</option>
                              {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  Categoria: {cat.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 0. Plano & Assinatura */}
          {catalogMeta && (() => {
            const planLabel = catalogMeta.planType === 'PRO' ? 'Pro' : 'Essencial';
            const formattedExpiry = formatPlanDate(catalogMeta.expiresAt);
            const formattedNextBilling = formatPlanDate(
              catalogMeta.nextBillingAt || catalogMeta.expiresAt
            );
            const hasRemainingDays = Boolean(
              catalogMeta.expiresAt &&
                new Date(catalogMeta.expiresAt).getTime() > Date.now()
            );
            const isCardActive =
              catalogMeta.billingType === 'CARD_RECURRING' &&
              Boolean(catalogMeta.autoRenew);
            const isCardCancelledWithDays =
              catalogMeta.billingType === 'CARD_RECURRING' &&
              !catalogMeta.autoRenew &&
              hasRemainingDays;

            const planStatusText = isCardActive
              ? `Plano ${planLabel} • Válido até ${formattedExpiry} — próxima cobrança em ${formattedNextBilling}`
              : isCardCancelledWithDays
                ? `Plano ${planLabel} • Renovação cancelada — acesso garantido até ${formattedExpiry}`
                : `Plano ${planLabel} • Pix Avulso — válido até ${formattedExpiry}`;

            return (
              <SettingsSectionCard
                title="Plano & Assinatura"
                subtitle={planStatusText}
                icon={<CreditCard className="h-5 w-5" />}
                isOpen={openSection === 'plan'}
                onToggle={() =>
                  setOpenSection((prev) => (prev === 'plan' ? null : 'plan'))
                }
                badge={
                  catalogMeta.isTrial ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-300">
                      Teste grátis
                    </span>
                  ) : isCardActive ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-300">
                      Cartão cadastrado • Renovação automática ativa
                    </span>
                  ) : isCardCancelledWithDays ? (
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-300">
                      Renovação cancelada • Acesso garantido até {formattedExpiry}
                    </span>
                  ) : null
                }
              >
                <div className="space-y-4">
                  <div
                    className={`rounded-xl border p-3.5 text-xs ${
                      isCardActive
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-200'
                        : isCardCancelledWithDays
                          ? 'border-indigo-200 bg-indigo-50/70 text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-200'
                          : 'border-zinc-200 bg-zinc-50/70 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200'
                    }`}
                  >
                    <p className="font-semibold">{planStatusText}</p>
                    {isCardActive && (
                      <p className="mt-1.5 text-emerald-800 dark:text-emerald-300">
                        Tudo certo com sua assinatura! Seu cartão está cadastrado e a renovação acontecerá automaticamente no vencimento — você não precisa refazer o pagamento manualmente.
                      </p>
                    )}
                    {isCardCancelledWithDays && (
                      <p className="mt-1.5 text-indigo-900 dark:text-indigo-300">
                        A cobrança automática foi encerrada e nenhuma nova parcela será cobrada no seu cartão. Seu plano continua 100% ativo até{' '}
                        <strong>{formattedExpiry}</strong> — você não precisa refazer a assinatura antes dessa data.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={renewingTrial}
                      onClick={() => setPlanModalOpen(true)}
                      style={
                        isCardCancelledWithDays
                          ? undefined
                          : {
                              backgroundColor: resolvedStoreTheme.primaryColor,
                              color: resolvedStoreTheme.textOnPrimary,
                            }
                      }
                      className={
                        isCardCancelledWithDays
                          ? 'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800'
                          : 'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60'
                      }
                    >
                      <Sparkles className="h-4 w-4" />
                      {isCardCancelledWithDays
                        ? 'Reativar ou trocar plano após o vencimento'
                        : 'Renovar ou mudar plano'}
                    </button>

                    {catalogMeta.autoRenew && catalogMeta.mpPreapprovalId && (
                      <button
                        type="button"
                        onClick={() => setCancelSubModalOpen(true)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
                      >
                        Cancelar renovação automática
                      </button>
                    )}
                  </div>
                </div>
              </SettingsSectionCard>
            );
          })()}

          {/* 1. Identidade da Loja */}
          <SettingsSectionCard
            title="Identidade da Loja"
            subtitle={storeName.trim() || 'Logo, nome e descrição da vitrine'}
            icon={<Store className="h-5 w-5" />}
            isOpen={openSection === 'identity'}
            onToggle={() =>
              setOpenSection((prev) => (prev === 'identity' ? null : 'identity'))
            }
          >
            <div className="space-y-5">
              <LogoUploader
                storeName={storeName}
                imageSrc={displayedLogo}
                theme={activeTheme}
                onSelectFile={handleLogoSelect}
                onRemove={handleLogoRemove}
              />

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Nome da Loja
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Descrição da vitrine (opcional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={paymentNotice}
                  onChange={(e) => setPaymentNotice(e.target.value)}
                  placeholder="Ex.: Doces artesanais sob encomenda • Retirada ou entrega"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
                <p className="mt-1 text-[11px] text-stone-500 dark:text-zinc-400">
                  Aparece logo abaixo do nome da sua loja no topo da vitrine.
                  Deixe em branco se não quiser exibir.
                </p>
              </div>
            </div>
          </SettingsSectionCard>

          {/* 2. Aparência & Estilo */}
          <SettingsSectionCard
            title="Aparência & Estilo"
            subtitle={
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-3 rounded-full border border-black/15 dark:border-white/20"
                  style={{ backgroundColor: storeAppearance.primaryColor }}
                />
                <span>
                  {SHAPE_LABELS[resolvedStoreTheme.buttonShape]} ·{' '}
                  {FILL_LABELS[resolvedStoreTheme.buttonFill]}
                </span>
              </span>
            }
            icon={<Palette className="h-5 w-5" />}
            isOpen={openSection === 'appearance'}
            onToggle={() =>
              setOpenSection((prev) =>
                prev === 'appearance' ? null : 'appearance'
              )
            }
          >
            <div className="space-y-4">
              {/* Preview Mobile Inteligente (< md) */}
              <div className="md:hidden">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Prévia ao vivo no celular
                </p>
                <div className="max-h-[340px] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 p-2 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="origin-top scale-[0.82]">
                    <CatalogLivePreview
                      storeName={deferredStoreName}
                      logoUrl={displayedLogo}
                      themeColor={themeColor}
                      storeAppearance={storeAppearance}
                      depositPct={depositPct}
                      paymentNotice={deferredPaymentNotice}
                      deliveryDates={deferredDeliveryDates}
                      notes={deferredNotes}
                      pickupAddress={deferredPickupAddress}
                      deliveryEstimate={deferredDeliveryEstimate}
                      categories={categories}
                      products={previewProducts}
                    />
                  </div>
                </div>
              </div>

              <AppearanceControls
                value={storeAppearance}
                onChange={setStoreAppearance}
                allowRelaxedShape={false}
              />
            </div>
          </SettingsSectionCard>

          {/* 3. Pagamentos & Pedidos */}
          <SettingsSectionCard
            title="Pagamentos & Pedidos"
            subtitle={`${
              depositPct === 0
                ? 'Combinar na entrega'
                : `Pagamento no pedido: ${depositPct}%`
            } • ${
              pixKey.trim() ? 'Pix configurado' : 'Pix não informado'
            }`}
            icon={<Wallet className="h-5 w-5" />}
            isOpen={openSection === 'payments'}
            onToggle={() =>
              setOpenSection((prev) => (prev === 'payments' ? null : 'payments'))
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  WhatsApp (com DDD)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(formatPhoneMask(e.target.value))}
                  placeholder="(75) 99999-9999"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Chave Pix
                </label>
                <input
                  type="text"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Cobrança no Pedido (Pagamento Antecipado)
                </label>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    {
                      value: 0,
                      label: '0% do valor',
                      description: 'Combinar ou pagar na entrega',
                    },
                    {
                      value: 50,
                      label: '50% do valor',
                      description: 'Metade na confirmação',
                    },
                    {
                      value: 100,
                      label: '100% do valor',
                      description: 'Pagamento integral antecipado',
                    },
                  ].map((opt) => {
                    const selected = depositPct === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDepositPct(opt.value)}
                        style={
                          selected
                            ? {
                                borderColor: resolvedStoreTheme.primaryColor,
                                backgroundColor: `${resolvedStoreTheme.primaryColor}14`,
                                color: resolvedStoreTheme.primaryColor,
                              }
                            : undefined
                        }
                        className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition ${
                          selected
                            ? 'shadow-2xs'
                            : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span className="text-xs font-bold">{opt.label}</span>
                        <span
                          className={`mt-0.5 text-[11px] leading-tight ${
                            selected ? 'opacity-90' : 'text-stone-500 dark:text-zinc-400'
                          }`}
                        >
                          {opt.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Valor mínimo do pedido (opcional)
                </label>
                <div className="relative mt-1 max-w-xs">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-500 dark:text-zinc-400">
                    R$
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={minOrderInput}
                    onChange={(e) => {
                      setMinOrderInput(formatPriceInput(e.target.value));
                    }}
                    placeholder="0,00"
                    className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                  />
                </div>
                <p className="mt-1 text-[11px] text-stone-500 dark:text-zinc-400">
                  Deixe em R$ 0,00 para não exigir valor mínimo.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800/80">
                  <div>
                    <span className="block text-xs font-bold text-stone-800 dark:text-zinc-100">
                      Receber e-mail a cada novo pedido
                    </span>
                    <span className="block text-[11px] text-stone-500 dark:text-zinc-400">
                      Envia um alerta imediato para o e-mail da sua conta sempre
                      que um cliente finalizar um pedido.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyOrderByEmail}
                    onChange={(e) => setNotifyOrderByEmail(e.target.checked)}
                    style={{ accentColor: resolvedStoreTheme.primaryColor }}
                    className="h-4 w-4 shrink-0 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </SettingsSectionCard>

          {/* 4. Datas & Turnos de Entrega / Retirada */}
          <SettingsSectionCard
            title="Datas & Turnos de Entrega / Retirada"
            subtitle={
              deliveryDates.length > 0
                ? `${deliveryDates.length} opção(ões) configurada(s)`
                : 'Nenhuma data configurada'
            }
            icon={<CalendarClock className="h-5 w-5" />}
            isOpen={openSection === 'schedule'}
            onToggle={() =>
              setOpenSection((prev) => (prev === 'schedule' ? null : 'schedule'))
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Datas e Turnos de Entrega / Retirada
                </label>
                <DeliveryScheduleEditor
                  value={deliveryDates}
                  onChange={setDeliveryDates}
                  theme={activeTheme}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Endereço para retirada (opcional)
                </label>
                <input
                  type="text"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="Ex: Rua das Flores, 120 — Centro, Feira de Santana"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Instruções / Horário de retirada (opcional)
                </label>
                <input
                  type="text"
                  value={pickupInstructions}
                  onChange={(e) => setPickupInstructions(e.target.value)}
                  placeholder="Ex: Seg a Sáb, 9h às 18h"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Previsão padrão de entrega (opcional)
                </label>
                <input
                  type="text"
                  value={deliveryEstimate}
                  onChange={(e) => setDeliveryEstimate(e.target.value)}
                  placeholder="Ex: 30 a 50 min ou A combinar"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Avisos / Regras
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                />
              </div>
            </div>
          </SettingsSectionCard>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
              {error}
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Alterações salvas com sucesso! Sua VitriMini já foi atualizada.
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            aria-busy={saving}
            style={{
              backgroundColor: resolvedStoreTheme.primaryColor,
              color: resolvedStoreTheme.textOnPrimary,
            }}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold shadow-lg transition-all hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Salvando alterações...
              </>
            ) : savedNotice ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                Alterações salvas!
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                Salvar Alterações
              </>
            )}
          </button>
              </form>
            </div>

            {/* Prévia ao vivo Desktop (sticky) */}
            <aside className="hidden lg:col-span-5 lg:sticky lg:top-6 lg:block">
              <CatalogLivePreview
                storeName={deferredStoreName}
                logoUrl={displayedLogo}
                themeColor={themeColor}
                storeAppearance={storeAppearance}
                depositPct={depositPct}
                paymentNotice={deferredPaymentNotice}
                deliveryDates={deferredDeliveryDates}
                notes={deferredNotes}
                pickupAddress={deferredPickupAddress}
                deliveryEstimate={deferredDeliveryEstimate}
                categories={categories}
                products={previewProducts}
              />
            </aside>
          </div>
        )}
      </main>

      {/* Modal de Prévia ao vivo no Mobile/Tablet */}
      {mobilePreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-zinc-950/75 p-4 backdrop-blur-xs lg:hidden"
        >
          <div className="mx-auto flex w-full max-w-sm items-center justify-between pb-3 text-white">
            <span className="text-xs font-bold uppercase tracking-wider">
              Prévia da Vitrine
            </span>
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              aria-label="Fechar prévia"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 dark:bg-zinc-800/80 dark:hover:bg-zinc-700"
            >
              <X className="h-4 w-4" />
              Fechar
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pb-4">
            <CatalogLivePreview
              storeName={deferredStoreName}
              logoUrl={displayedLogo}
              themeColor={themeColor}
              storeAppearance={storeAppearance}
              depositPct={depositPct}
              paymentNotice={deferredPaymentNotice}
              deliveryDates={deferredDeliveryDates}
              notes={deferredNotes}
              pickupAddress={deferredPickupAddress}
              deliveryEstimate={deferredDeliveryEstimate}
              categories={categories}
              products={previewProducts}
            />
          </div>
        </div>
      )}

      {shareModalOpen && catalogMeta?.slug && (
        <Suspense fallback={null}>
          <ShareCatalogModal
            storeName={storeName || 'Minha Vitrine'}
            slug={catalogMeta.slug}
            themeColor={themeColor}
            onClose={() => setShareModalOpen(false)}
          />
        </Suspense>
      )}

      {planModalOpen && catalogMeta && (
        <PlanSelectorModal
          storeName={storeName || 'Minha Vitrine'}
          initialPlan={planModalInitialPlan}
          limitContextMessage={planModalContextMsg}
          currentProductsCount={products.length}
          currentCategoriesCount={categories.length}
          hasActiveBioLinks={bioLinksConfig.enabled}
          currentPlanType={catalogMeta.planType}
          hasActiveDays={Boolean(
            catalogMeta.expiresAt &&
              new Date(catalogMeta.expiresAt).getTime() > Date.now()
          )}
          billingType={catalogMeta.billingType}
          autoRenew={catalogMeta.autoRenew}
          subscriptionStatus={catalogMeta.subscriptionStatus}
          expiresAt={catalogMeta.expiresAt}
          loading={renewingTrial}
          error={planModalError}
          accentColor={resolvedStoreTheme.primaryColor}
          accentTextColor={resolvedStoreTheme.textOnPrimary}
          onSelectPlan={async (plan) => {
            setPlanModalError(null);
            setRenewingTrial(true);
            try {
              const payment = await renewCatalog(catalogMeta.id, plan.code);
              setSelectedPlan(plan);
              setPlanModalOpen(false);
              setPaymentModalData(payment);
            } catch (err) {
              setPlanModalError(
                getSafeErrorMessage(
                  err,
                  'Não foi possível gerar o Pix agora.'
                )
              );
            } finally {
              setRenewingTrial(false);
            }
          }}
          onSelectCardSubscription={async (plan) => {
            setPlanModalError(null);
            setRenewingTrial(true);
            try {
              const res = await createCardSubscription(catalogMeta.id, {
                planCode: plan.code,
                autoRenewConsent: true,
              });
              if (safeRedirect(res.initPoint)) {
                setPlanModalOpen(false);
              } else {
                setPlanModalError(
                  'Não foi possível abrir a página de pagamento do Mercado Pago. Tente novamente.'
                );
              }
            } catch (err) {
              setPlanModalError(
                getSafeErrorMessage(
                  err,
                  'Não foi possível iniciar a assinatura no cartão agora.'
                )
              );
            } finally {
              setRenewingTrial(false);
            }
          }}
          onClose={() => {
            setPlanModalError(null);
            setPlanModalOpen(false);
          }}
        />
      )}

      {cancelSubModalOpen && catalogMeta && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!cancelingSubscription) setCancelSubModalOpen(false);
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
              Cancelar renovação automática?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              Ao confirmar, não haverá novas cobranças no seu cartão. Seu acesso continua funcionando normalmente até{' '}
              <strong className="text-zinc-900 dark:text-zinc-50">
                {formatPlanDate(catalogMeta.expiresAt)}
              </strong>
              .
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={cancelingSubscription}
                onClick={() => setCancelSubModalOpen(false)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Manter assinatura
              </button>
              <button
                type="button"
                disabled={cancelingSubscription}
                onClick={async () => {
                  setCancelingSubscription(true);
                  try {
                    const res = await cancelCatalogSubscription(catalogMeta.id);
                    setCatalogMeta((prev) =>
                      prev
                        ? {
                            ...prev,
                            autoRenew: res.autoRenew,
                            subscriptionStatus: res.subscriptionStatus,
                            canceledAt: res.canceledAt,
                            expiresAt: res.expiresAt ?? prev.expiresAt,
                          }
                        : prev
                    );
                    setCancelSubModalOpen(false);
                    setSubscriptionFeedback({
                      type: 'success',
                      text: `Renovação automática cancelada. Seu acesso segue ativo até ${formatPlanDate(
                        res.expiresAt ?? catalogMeta.expiresAt
                      )}.`,
                    });
                  } catch (err) {
                    setSubscriptionFeedback({
                      type: 'error',
                      text: getSafeErrorMessage(
                        err,
                        'Não foi possível cancelar a renovação automática agora.'
                      ),
                    });
                    setCancelSubModalOpen(false);
                  } finally {
                    setCancelingSubscription(false);
                  }
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cancelingSubscription ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cancelando...
                  </>
                ) : (
                  'Confirmar cancelamento'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {paymentModalData && (
        <PixPaymentModal
          paymentData={paymentModalData}
          isRenewal={true}
          planName={selectedPlan?.name}
          planPriceLabel={selectedPlan?.priceLabel}
          planDays={selectedPlan?.days}
          onCancelDraft={() => setPaymentModalData(null)}
          onCloseAfterPaid={() => setPaymentModalData(null)}
          onConfirmed={(info) => {
            const isProSelected = selectedPlan?.code !== 'ESSENTIAL_30';
            setCatalogMeta((prev) =>
              prev
                ? {
                    ...prev,
                    isTrial: false,
                    planType: isProSelected ? 'PRO' : 'ESSENTIAL',
                    hasProAccess: isProSelected || prev.hasProAccess,
                  }
                : prev
            );
            if (
              !catalogMeta?.mpConnected &&
              !isMpInviteDismissed(info.catalogId)
            ) {
              setPaymentModalData(null);
              setMpInviteCatalogId(info.catalogId);
            }
          }}
        />
      )}

      {mpInviteCatalogId && (
        <ConnectMercadoPagoModal
          catalogId={mpInviteCatalogId}
          badgeText="Recebimento automático liberado!"
          onClose={() => setMpInviteCatalogId(null)}
        />
      )}
    </div>
  );
}
