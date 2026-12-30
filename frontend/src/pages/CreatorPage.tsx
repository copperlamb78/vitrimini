import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ImagePlus,
  Sparkles,
  Loader2,
  Infinity as InfinityIcon,
  Store,
  LogIn,
  LogOut,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Palette,
  Wallet,
  Package,
  CalendarClock,
  Eye,
  X,
  RotateCcw,
} from 'lucide-react';
import type {
  ButtonFill,
  ButtonShape,
  CreateCatalogResponse,
  DraftProductItem,
  StoreAppearanceConfig,
} from '../types/catalog';
import { getTheme, THEMES, type ThemeId } from '../constants/themes';
import { resolveStoreTheme } from '../utils/storeTheme';
import {
  blobToDataUrl,
  compressImage,
  dataUrlToBlob,
} from '../utils/compressImage';
import {
  formatPhoneMask,
  formatPriceInput,
  isValidBrazilianPhone,
  parsePriceToCents,
  phoneToDDI,
  safeRedirect,
} from '../utils/format';
import {
  createCardSubscription,
  createCatalog,
  getMyCatalogs,
  getSafeErrorMessage,
  renewCatalog,
} from '../services/api';
import { applyPageSeo } from '../utils/seo';
import { useAuth } from '../contexts/AuthContext';
import { SettingsSectionCard } from '../components/SettingsSectionCard';
import { AppearanceControls } from '../components/AppearanceControls';
import { CatalogLivePreview } from '../components/CatalogLivePreview';
import { PixPaymentModal } from '../components/PixPaymentModal';
import { PlanSelectorModal, type PlanOption } from '../components/PlanSelectorModal';
import { validatePromoCoupon } from '../services/adminApi';
import type { CouponValidationResult } from '../types/admin';
import { ConnectMercadoPagoModal } from '../components/ConnectMercadoPagoModal';
import { AuthModal } from '../components/AuthModal';
import { LogoUploader } from '../components/LogoUploader';
import { DeliveryScheduleEditor } from '../components/DeliveryScheduleEditor';
import { Footer } from '../components/Footer';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  MobileHeaderButton,
  MobileHeaderDrawer,
} from '../components/MobileHeaderMenu';

const DRAFT_STORAGE_KEY = 'vitrimini_draft_v1';

const DEFAULT_DELIVERY_DATES = [
  '23/12 (Qua) • Tarde',
  '24/12 (Qui) • Manhã',
];

type CreatorSectionId =
  | 'identity'
  | 'appearance'
  | 'payments'
  | 'products'
  | 'schedule';

const SHAPE_LABELS: Record<ButtonShape, string> = {
  professional: 'Profissional',
  modern: 'Moderno',
  relaxed: 'Descontraído',
};

const FILL_LABELS: Record<ButtonFill, string> = {
  solid: 'Sólido',
  outline: 'Contorno',
};

interface SavedDraft {
  storeName: string;
  logoPreviewDataUrl?: string | null;
  themeColor: string;
  storeAppearance?: StoreAppearanceConfig;
  whatsapp: string;
  pixKey: string;
  depositPct: number;
  paymentNotice?: string;
  deliveryDates: string[];
  notes: string;
  products: Array<{
    localId: string;
    name: string;
    description: string;
    priceInput: string;
    available: boolean;
    previewDataUrl?: string;
  }>;
}

function createEmptyProduct(): DraftProductItem {
  return {
    localId: crypto.randomUUID(),
    name: '',
    description: '',
    priceInput: '',
    available: true,
  };
}

function createDefaultAppearance(): StoreAppearanceConfig {
  const resolved = resolveStoreTheme('rose');
  return {
    bgColor: resolved.bgColor,
    primaryColor: resolved.primaryColor,
    buttonShape: resolved.buttonShape,
    buttonFill: resolved.buttonFill,
    nichePreset: resolved.nichePreset,
  };
}

export function CreatorPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [openSection, setOpenSection] = useState<CreatorSectionId | null>(
    'identity'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const [storeName, setStoreName] = useState('');
  const [logoBlob, setLogoBlob] = useState<Blob | null>(null);
  const [logoPreviewDataUrl, setLogoPreviewDataUrl] = useState<string | null>(
    null
  );
  const [storeAppearance, setStoreAppearance] = useState<StoreAppearanceConfig>(
    createDefaultAppearance
  );

  const [whatsapp, setWhatsapp] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [depositPct, setDepositPct] = useState<number>(50);
  const [paymentNotice, setPaymentNotice] = useState('');
  const [deliveryDates, setDeliveryDates] = useState<string[]>(
    DEFAULT_DELIVERY_DATES
  );
  const [notes, setNotes] = useState('');
  const [products, setProducts] = useState<DraftProductItem[]>([
    createEmptyProduct(),
  ]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [hydrated, setHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [authModalConfig, setAuthModalConfig] = useState<{
    open: boolean;
    initialTab: 'register' | 'login';
    publishOnSuccess: boolean;
  }>({
    open: false,
    initialTab: 'register',
    publishOnSuccess: false,
  });

  const [paymentModalData, setPaymentModalData] =
    useState<CreateCatalogResponse | null>(null);
  const [selectedPlanForModal, setSelectedPlanForModal] =
    useState<PlanOption | null>(null);
  const [pendingPlanCatalog, setPendingPlanCatalog] = useState<{
    catalogId: string;
    storeName: string;
    slug: string;
    editToken: string;
  } | null>(null);
  const [planModalLoading, setPlanModalLoading] = useState(false);
  const [planModalError, setPlanModalError] = useState<string | null>(null);
  const [trialEligibilityFromApi, setTrialEligibilityFromApi] = useState<{
    canUseTrial: boolean;
    hasExistingCatalogs: boolean;
  } | null>(null);
  const [trialSuccessData, setTrialSuccessData] =
    useState<CreateCatalogResponse | null>(null);
  const [showMpInviteModal, setShowMpInviteModal] = useState(false);
  const [couponCode, setCouponCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return (new URLSearchParams(window.location.search).get('cupom') || '').trim().toUpperCase();
  });
  const [validatedCoupon, setValidatedCoupon] = useState<CouponValidationResult | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');

  const CATEGORY_PRESETS: Array<{ label: string; items: string[] }> = [
    { label: 'Confeitaria', items: ['Bolos', 'Docinhos', 'Kits Festa'] },
    { label: 'Marmitaria', items: ['Pratos do Dia', 'Bebidas', 'Sobremesas'] },
    { label: 'Moda & Loja', items: ['Novidades', 'Conjuntos', 'Acessórios'] },
  ];

  function handleAddCategoryName(raw: string) {
    const trimmed = raw.trim().slice(0, 40);
    if (trimmed.length < 2) return;
    setCategories((prev) => {
      if (prev.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return [...prev, trimmed];
    });
    setNewCategoryName('');
  }

  function handleApplyCategoryPreset(items: string[]) {
    setCategories((prev) => {
      const next = [...prev];
      for (const item of items) {
        if (!next.some((c) => c.toLowerCase() === item.toLowerCase())) {
          next.push(item);
        }
      }
      return next;
    });
  }

  function handleRemoveCategoryName(name: string) {
    setCategories((prev) => prev.filter((c) => c !== name));
    setProducts((prev) =>
      prev.map((p) =>
        p.categoryName === name ? { ...p, categoryName: undefined } : p
      )
    );
  }

  useEffect(() => {
    if (!couponCode) {
      setValidatedCoupon(null);
      setCouponError(null);
      return;
    }
    let cancelled = false;
    validatePromoCoupon(couponCode)
      .then((res) => {
        if (!cancelled) {
          setValidatedCoupon(res);
          setCouponError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setValidatedCoupon(null);
          setCouponError(err instanceof Error ? err.message : 'Código promocional inválido.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [couponCode]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setTrialEligibilityFromApi(null);
      return;
    }
    let cancelled = false;
    getMyCatalogs()
      .then((res) => {
        if (cancelled) return;
        setTrialEligibilityFromApi({
          canUseTrial: res.canUseTrial !== false,
          hasExistingCatalogs: res.catalogs.length > 0,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setTrialEligibilityFromApi(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const derivedThemeColor = useMemo(() => {
    const primary = (storeAppearance.primaryColor || '').trim().toUpperCase();
    const matched = (Object.keys(THEMES) as ThemeId[]).find(
      (id) => THEMES[id].hex.toUpperCase() === primary
    );
    return matched ?? (primary || 'rose');
  }, [storeAppearance.primaryColor]);

  const activeTheme = getTheme(derivedThemeColor);
  const resolvedStoreTheme = resolveStoreTheme(
    derivedThemeColor,
    storeAppearance
  );
  const firstName = user?.name.split(' ')[0] || '';

  const deferredStoreName = useDeferredValue(storeName);
  const deferredPaymentNotice = useDeferredValue(paymentNotice);
  const deferredNotes = useDeferredValue(notes);
  const deferredDeliveryDates = useDeferredValue(deliveryDates);
  const deferredCategories = useDeferredValue(categories);
  const deferredProducts = useDeferredValue(products);

  const previewCategories = useMemo(
    () =>
      deferredCategories.map((name, idx) => ({
        id: name,
        name,
        orderIndex: idx,
      })),
    [deferredCategories]
  );

  const previewProducts = useMemo(
    () =>
      deferredProducts.map((p) => ({
        localId: p.localId,
        name: p.name,
        description: p.description,
        priceInput: p.priceInput,
        available: p.available,
        imageUrl: p.previewDataUrl || null,
        categoryId: p.categoryName || null,
      })),
    [deferredProducts]
  );

  // 1. Carrega rascunho de formulário do localStorage
  useEffect(() => {
    applyPageSeo({
      title: 'Criar Vitrine Digital — VitriMini',
      description:
        'Monte sua vitrine digital de encomendas gratuitamente em 2 minutos. Adicione fotos, datas de entrega e receba pedidos organizados no WhatsApp.',
      canonicalPath: '/criar',
    });
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDraft;
        if (parsed.storeName) setStoreName(parsed.storeName);
        if (parsed.logoPreviewDataUrl) {
          setLogoPreviewDataUrl(parsed.logoPreviewDataUrl);
        }
        const resolved = resolveStoreTheme(
          parsed.themeColor,
          parsed.storeAppearance
        );
        setStoreAppearance({
          bgColor: resolved.bgColor,
          primaryColor: resolved.primaryColor,
          buttonShape: resolved.buttonShape,
          buttonFill: resolved.buttonFill,
          nichePreset: resolved.nichePreset,
        });
        if (parsed.whatsapp) setWhatsapp(formatPhoneMask(parsed.whatsapp));
        if (parsed.pixKey) setPixKey(parsed.pixKey);
        if (parsed.depositPct !== undefined) setDepositPct(parsed.depositPct);
        if (parsed.paymentNotice) setPaymentNotice(parsed.paymentNotice);
        if (Array.isArray(parsed.deliveryDates)) {
          setDeliveryDates(parsed.deliveryDates);
        }
        if (parsed.notes) setNotes(parsed.notes);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          setProducts(parsed.products);
        }
      }
    } catch {
      // Ignora rascunho corrompido
    } finally {
      setHydrated(true);
    }
  }, []);

  // 2. Auto-preenchimento editável do WhatsApp quando o lojista está logado
  useEffect(() => {
    if (hydrated && user?.phone && !whatsapp.trim()) {
      setWhatsapp(formatPhoneMask(user.phone));
    }
  }, [hydrated, user?.phone, whatsapp]);

  // 3. Salva rascunho do formulário automaticamente no localStorage
  useEffect(() => {
    if (!hydrated) return;
    const draft: SavedDraft = {
      storeName,
      logoPreviewDataUrl,
      themeColor: derivedThemeColor,
      storeAppearance,
      whatsapp,
      pixKey,
      depositPct,
      paymentNotice,
      deliveryDates,
      notes,
      products: products.map((p) => ({
        localId: p.localId,
        name: p.name,
        description: p.description,
        priceInput: p.priceInput,
        available: p.available,
        previewDataUrl: p.previewDataUrl,
      })),
    };
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            ...draft,
            logoPreviewDataUrl: null,
            products: draft.products.map((p) => ({
              ...p,
              previewDataUrl: undefined,
            })),
          })
        );
      } catch {
        // Ignora
      }
    }
  }, [
    hydrated,
    storeName,
    logoPreviewDataUrl,
    derivedThemeColor,
    storeAppearance,
    whatsapp,
    pixKey,
    depositPct,
    paymentNotice,
    deliveryDates,
    notes,
    products,
  ]);

  const hasDraftContent = useMemo(
    () =>
      Boolean(
        storeName.trim() ||
          logoPreviewDataUrl ||
          pixKey.trim() ||
          paymentNotice.trim() ||
          notes.trim() ||
          products.some(
            (p) =>
              p.name.trim() ||
              p.description.trim() ||
              p.priceInput.trim() ||
              p.previewDataUrl
          )
      ),
    [
      storeName,
      logoPreviewDataUrl,
      pixKey,
      paymentNotice,
      notes,
      products,
    ]
  );

  function handleDiscardDraft() {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setStoreName('');
    setLogoBlob(null);
    setLogoPreviewDataUrl(null);
    setStoreAppearance(createDefaultAppearance());
    setWhatsapp(user?.phone ? formatPhoneMask(user.phone) : '');
    setPixKey('');
    setDepositPct(50);
    setPaymentNotice('');
    setDeliveryDates(DEFAULT_DELIVERY_DATES);
    setNotes('');
    setProducts([createEmptyProduct()]);
    setConfirmDeleteId(null);
    setError(null);
    setOpenSection('identity');
  }

  async function handleLogoSelect(file: File) {
    setError(null);
    try {
      const compressed = await compressImage(file, 400);
      const dataUrl = await blobToDataUrl(compressed);
      setLogoBlob(compressed);
      setLogoPreviewDataUrl(dataUrl);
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
  }

  function handleAddProduct(categoryName?: string) {
    setProducts((prev) => [
      ...prev,
      {
        ...createEmptyProduct(),
        ...(categoryName ? { categoryName } : {}),
      },
    ]);
  }

  function handleRemoveProduct(localId: string) {
    setProducts((prev) =>
      prev.length > 1 ? prev.filter((p) => p.localId !== localId) : prev
    );
  }

  function handleMoveProduct(
    localId: string,
    sectionLocalIds: string[],
    direction: -1 | 1
  ) {
    const posInSection = sectionLocalIds.indexOf(localId);
    const targetPosInSection = posInSection + direction;
    if (
      posInSection < 0 ||
      targetPosInSection < 0 ||
      targetPosInSection >= sectionLocalIds.length
    ) {
      return;
    }
    const targetLocalId = sectionLocalIds[targetPosInSection];
    setProducts((prev) => {
      const idxA = prev.findIndex((p) => p.localId === localId);
      const idxB = prev.findIndex((p) => p.localId === targetLocalId);
      if (idxA < 0 || idxB < 0) return prev;
      const next = [...prev];
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return next;
    });
  }

  function handleUpdateProduct(
    localId: string,
    patch: Partial<DraftProductItem>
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
    setError(null);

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

  const executeCreateCatalog = useCallback(
    async (tokenOverride?: string) => {
      const digits = phoneToDDI(whatsapp);
      const validProducts = products.filter((p) => p.name.trim());

      setSubmitting(true);
      setError(null);
      try {
        const formData = new FormData();
        formData.append('storeName', storeName.trim());
        formData.append('themeColor', derivedThemeColor);
        formData.append('whatsapp', digits);
        formData.append('pixKey', pixKey.trim());
        formData.append('depositPct', String(depositPct));
        formData.append('paymentNotice', paymentNotice.trim());
        formData.append('deliveryDates', JSON.stringify(deliveryDates));
        formData.append('notes', notes.trim());

        let finalLogoBlob = logoBlob;
        if (!finalLogoBlob && logoPreviewDataUrl) {
          finalLogoBlob = await dataUrlToBlob(logoPreviewDataUrl);
        }
        if (finalLogoBlob) {
          formData.append('logo', finalLogoBlob, 'logo.webp');
        }

        const serializedProducts = [];
        for (let i = 0; i < validProducts.length; i++) {
          const p = validProducts[i];
          const fieldName = `image_${i}`;
          let imageBlob = p.blob;

          if (!imageBlob && p.previewDataUrl) {
            imageBlob = await dataUrlToBlob(p.previewDataUrl);
          }

          if (imageBlob) {
            formData.append(fieldName, imageBlob, `product_${i}.webp`);
          }

          serializedProducts.push({
            name: p.name.trim(),
            description: p.description.trim() || null,
            priceCents: parsePriceToCents(p.priceInput),
            orderIndex: i,
            available: p.available,
            categoryName: p.categoryName || null,
            imageField: imageBlob ? fieldName : undefined,
          });
        }

        if (categories.length > 0) {
          formData.append('categories', JSON.stringify(categories));
        }
        const exceedsEssentialLimits =
          validProducts.length > 20 || categories.length > 3;
        if (exceedsEssentialLimits) {
          formData.append('planCode', 'PRO_365');
        }
        formData.append('products', JSON.stringify(serializedProducts));
        formData.append('deferPayment', 'true');
        if (validatedCoupon?.valid) {
          formData.append('couponCode', validatedCoupon.code);
        }

        const response = await createCatalog(formData, tokenOverride);
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        if (response.activatedByTrial) {
          setTrialSuccessData(response);
          setShowMpInviteModal(true);
        } else {
          setPlanModalError(null);
          setPendingPlanCatalog({
            catalogId: response.catalogId,
            storeName: storeName.trim(),
            slug: response.slug,
            editToken: response.editToken,
          });
        }
      } catch (err) {
        setError(
          getSafeErrorMessage(
            err,
            'Não foi possível publicar sua vitrine agora. Verifique sua conexão e tente novamente.'
          )
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      whatsapp,
      products,
      storeName,
      derivedThemeColor,
      pixKey,
      depositPct,
      paymentNotice,
      deliveryDates,
      notes,
      logoBlob,
      logoPreviewDataUrl,
    ]
  );

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!storeName.trim()) {
      setOpenSection('identity');
      setError('Informe o nome do seu estabelecimento.');
      return;
    }

    if (!isValidBrazilianPhone(whatsapp)) {
      setOpenSection('payments');
      setError('Informe um WhatsApp válido com DDD: (99) 99999-9999.');
      return;
    }

    const validProducts = products.filter((p) => p.name.trim());
    if (validProducts.length === 0) {
      setOpenSection('products');
      setError('Adicione pelo menos 1 produto com nome e preço.');
      return;
    }

    if (!user) {
      setAuthModalConfig({
        open: true,
        initialTab: 'register',
        publishOnSuccess: true,
      });
      return;
    }

    await executeCreateCatalog();
  }

  const handlePaymentConfirmed = useCallback(() => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  }, []);

  const canUseTrial =
    !user ||
    (user.canUseTrial !== false &&
      trialEligibilityFromApi?.canUseTrial !== false &&
      !trialEligibilityFromApi?.hasExistingCatalogs);

  async function handleSelectPlanPix(plan: PlanOption) {
    if (!pendingPlanCatalog) return;
    const validCount = products.filter((p) => p.name.trim()).length;
    if (plan.code === 'ESSENTIAL_30' && (validCount > 20 || categories.length > 3)) {
      setPlanModalError(
        'O plano Essencial aceita até 20 produtos e 3 categorias. Escolha o Plano Pro para publicar esta vitrine completa.'
      );
      return;
    }
    setPlanModalError(null);
    setPlanModalLoading(true);
    try {
      const res = await renewCatalog(pendingPlanCatalog.catalogId, plan.code);
      setSelectedPlanForModal(plan);
      setPaymentModalData({
        ...res,
        catalogId: pendingPlanCatalog.catalogId,
        activatedByTrial: false,
      });
      setPendingPlanCatalog(null);
    } catch (err) {
      setPlanModalError(
        getSafeErrorMessage(
          err,
          'Não foi possível gerar o Pix para este plano agora. Tente novamente.'
        )
      );
    } finally {
      setPlanModalLoading(false);
    }
  }

  async function handleSelectPlanCard(plan: PlanOption) {
    if (!pendingPlanCatalog) return;
    const validCount = products.filter((p) => p.name.trim()).length;
    if (plan.code === 'ESSENTIAL_30' && (validCount > 20 || categories.length > 3)) {
      setPlanModalError(
        'O plano Essencial aceita até 20 produtos e 3 categorias. Escolha o Plano Pro para publicar esta vitrine completa.'
      );
      return;
    }
    setPlanModalError(null);
    setPlanModalLoading(true);
    try {
      const res = await createCardSubscription(pendingPlanCatalog.catalogId, {
        planCode: plan.code,
        autoRenewConsent: true,
      });
      if (safeRedirect(res.initPoint)) {
        setPendingPlanCatalog(null);
      } else {
        setPlanModalError(
          'Não foi possível abrir a página de pagamento do Mercado Pago. Tente novamente.'
        );
      }
    } catch (err) {
      setPlanModalError(
        getSafeErrorMessage(
          err,
          'Não foi possível iniciar a assinatura no cartão agora. Tente novamente.'
        )
      );
    } finally {
      setPlanModalLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-stone-50 dark:bg-zinc-950">
      {/* Top Navbar */}
      <header className="relative z-50 border-b border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="hidden min-h-[44px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 md:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Voltar ao início</span>
            </Link>
            <Link to="/" className="shrink-0 cursor-pointer">
              <BrandLogo
                alt="Logo da VitriMini"
                className="h-8 w-auto object-contain sm:h-9"
              />
            </Link>
            <span className="hidden whitespace-nowrap border-l border-stone-200 pl-3 text-xs text-stone-500 dark:border-zinc-700 dark:text-zinc-400 md:inline">
              Criador de Vitrine
            </span>
          </div>

          <MobileHeaderButton
            open={mobileMenuOpen}
            onToggle={() => setMobileMenuOpen((prev) => !prev)}
          />

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <span className="mr-2 hidden items-center gap-1 whitespace-nowrap text-xs font-semibold text-stone-700 dark:text-zinc-300 xl:flex">
              <InfinityIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              {canUseTrial
                ? 'Produtos ilimitados • 0% de comissão • Teste grátis por 15 dias'
                : 'Produtos ilimitados • 0% de comissão • Vitrine + VitriLink'}
            </span>

            <ThemeToggle compact />

            {authLoading ? (
              <div className="h-9 w-24 animate-pulse rounded-xl bg-stone-200/70 dark:bg-zinc-800" />
            ) : user ? (
              <>
                <span className="hidden whitespace-nowrap text-xs font-semibold text-stone-600 dark:text-zinc-400 lg:inline">
                  Olá,{' '}
                  <strong className="text-stone-900 dark:text-zinc-100">
                    {firstName}
                  </strong>
                </span>
                <Link
                  to="/minhas-vitrines"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800 transition hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Store
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: resolvedStoreTheme.primaryColor }}
                  />
                  Minhas Vitrines
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Sair</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setAuthModalConfig({
                    open: true,
                    initialTab: 'login',
                    publishOnSuccess: false,
                  })
                }
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0 text-stone-500 dark:text-zinc-400" />
                Entrar
              </button>
            )}
          </div>
        </div>

        <MobileHeaderDrawer
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          eyebrow="Criador de Vitrine"
          title={user ? `Olá, ${firstName}` : 'Crie sua vitrine grátis'}
        >
          {user ? (
            <>
              <Link
                to="/minhas-vitrines"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-rose-700"
              >
                <Store className="h-4 w-4 shrink-0" />
                Minhas Vitrines
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Sair da conta
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalConfig({
                  open: true,
                  initialTab: 'login',
                  publishOnSuccess: false,
                });
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-rose-700"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              Entrar na minha conta
            </button>
          )}

          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            Voltar ao início
          </Link>
        </MobileHeaderDrawer>
      </header>

      {/* Banner de Proposta de Valor */}
      {canUseTrial ? (
        <div className="border-b border-emerald-100 bg-emerald-50/80 px-4 py-2 text-center text-xs font-semibold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300">
          Sua primeira vitrine entra no ar hoje com <strong>15 dias grátis</strong> • 0% de comissão sobre suas vendas
        </div>
      ) : (
        <div className="border-b border-emerald-100 bg-emerald-50/80 px-4 py-2 text-center text-xs font-semibold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300">
          Escolha o plano ideal para ativar sua nova vitrine • 0% de comissão sobre suas vendas
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto mt-6 w-full max-w-6xl flex-1 px-4 pb-12">
        {(validatedCoupon || couponError) && (
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold ${
              validatedCoupon
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            {validatedCoupon ? (
              <span>
                Código promocional <strong>{validatedCoupon.code}</strong> aplicado:{' '}
                <strong>{validatedCoupon.bonusDays} dias grátis</strong> na ativação da sua vitrine!
              </span>
            ) : (
              <span>{couponError}</span>
            )}
            <button
              type="button"
              onClick={() => setCouponCode('')}
              className="cursor-pointer underline opacity-80 hover:opacity-100"
            >
              Remover
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Form */}
          <div className="lg:col-span-7">
            {/* Barra de ações rápidas (Prévia mobile + Descartar rascunho) */}
            {(hasDraftContent || true) && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                {hasDraftContent ? (
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Descartar rascunho
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(true)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 shadow-2xs transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
                >
                  <Eye
                    className="h-4 w-4"
                    style={{ color: resolvedStoreTheme.primaryColor }}
                  />
                  Ver prévia
                </button>
              </div>
            )}

            <form onSubmit={handlePublish} className="space-y-4">
              {/* 1. Identidade da Vitrine */}
              <SettingsSectionCard
                title="Identidade da Vitrine"
                subtitle={
                  storeName.trim() || 'Logo, nome e descrição da vitrine'
                }
                icon={<Store className="h-5 w-5" />}
                isOpen={openSection === 'identity'}
                onToggle={() =>
                  setOpenSection((prev) =>
                    prev === 'identity' ? null : 'identity'
                  )
                }
              >
                <div className="space-y-5">
                  <LogoUploader
                    storeName={storeName}
                    imageSrc={logoPreviewDataUrl}
                    theme={activeTheme}
                    onSelectFile={handleLogoSelect}
                    onRemove={handleLogoRemove}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                      Nome da Loja / Confeitaria *
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Ex: Doces da Maria"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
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
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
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
                          logoUrl={logoPreviewDataUrl}
                          themeColor={derivedThemeColor}
                          storeAppearance={storeAppearance}
                          depositPct={depositPct}
                          paymentNotice={deferredPaymentNotice}
                          deliveryDates={deferredDeliveryDates}
                          notes={deferredNotes}
                          pickupAddress=""
                          deliveryEstimate=""
                          categories={previewCategories}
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

              {/* 3. Atendimento e Cobrança no Pedido */}
              <SettingsSectionCard
                title="Atendimento e Cobrança no Pedido"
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
                  setOpenSection((prev) =>
                    prev === 'payments' ? null : 'payments'
                  )
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                      WhatsApp para Pedidos *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={whatsapp}
                      onChange={(e) =>
                        setWhatsapp(formatPhoneMask(e.target.value))
                      }
                      placeholder="(75) 99999-9999"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                    />
                    <p className="mt-1 text-[11px] text-stone-400 dark:text-zinc-400">
                      DDD + número (editável para esta vitrine)
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                      Sua Chave Pix (para receber pagamentos)
                    </label>
                    <input
                      type="text"
                      value={pixKey}
                      onChange={(e) => setPixKey(e.target.value)}
                      placeholder="CPF, E-mail, Celular ou Aleatória"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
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
                                    borderColor:
                                      resolvedStoreTheme.primaryColor,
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
                            <span className="text-xs font-bold">
                              {opt.label}
                            </span>
                            <span
                              className={`mt-0.5 text-[11px] leading-tight ${
                                selected
                                  ? 'opacity-90'
                                  : 'text-stone-500 dark:text-zinc-400'
                              }`}
                            >
                              {opt.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </SettingsSectionCard>

              {/* 4. Produtos para Encomenda */}
              <SettingsSectionCard
                title="Produtos para Encomenda"
                subtitle={`${products.length} ${
                  products.length === 1
                    ? 'produto adicionado'
                    : 'produtos adicionados'
                }`}
                icon={<Package className="h-5 w-5" />}
                isOpen={openSection === 'products'}
                onToggle={() =>
                  setOpenSection((prev) =>
                    prev === 'products' ? null : 'products'
                  )
                }
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-stone-500 dark:text-zinc-400">
                      Adicione seus produtos iniciais. Nos 15 dias grátis você testa sem limites (no Essencial são até 20 produtos e 3 categorias).
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAddProduct()}
                      style={{
                        backgroundColor: `${resolvedStoreTheme.primaryColor}14`,
                        color: resolvedStoreTheme.primaryColor,
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold transition hover:opacity-90"
                    >
                      <Plus className="h-4 w-4" />
                      Novo Produto
                    </button>
                  </div>

                  {/* Categorias opcionais com sugestão em 1 clique */}
                  <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-800 dark:text-zinc-200">
                        Categorias do cardápio (opcional)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORY_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => handleApplyCategoryPreset(preset.items)}
                            className="cursor-pointer rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition hover:border-rose-300 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500/40 dark:hover:text-rose-300"
                          >
                            + {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        maxLength={40}
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCategoryName(newCategoryName);
                          }
                        }}
                        placeholder="Ex: Bolos, Bebidas, Kits..."
                        className="min-h-[38px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCategoryName(newCategoryName)}
                        className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar categoria
                      </button>
                    </div>

                    {categories.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {categories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                          >
                            {cat}
                            <button
                              type="button"
                              onClick={() => handleRemoveCategoryName(cat)}
                              aria-label={`Remover categoria ${cat}`}
                              className="cursor-pointer rounded-full p-0.5 hover:bg-rose-200/60 dark:hover:bg-rose-500/30"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {(() => {
                    const renderProductCard = (
                      product: DraftProductItem,
                      index: number,
                      sectionLocalIds: string[]
                    ) => (
                      <div
                        key={product.localId}
                        className={`rounded-xl border p-3.5 transition sm:p-4 ${
                          product.available
                            ? 'border-stone-200 bg-stone-50/70 dark:border-zinc-800 dark:bg-zinc-950/60'
                            : 'border-rose-200 bg-stone-100/80 opacity-75 dark:border-rose-500/30 dark:bg-zinc-900/60'
                        }`}
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold uppercase tracking-wide text-stone-400 dark:text-zinc-400 tabular-nums">
                              Produto #{index + 1}
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={product.available}
                              onClick={() =>
                                handleUpdateProduct(product.localId, {
                                  available: !product.available,
                                })
                              }
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2"
                            >
                              <span
                                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                                  product.available
                                    ? 'bg-emerald-600'
                                    : 'bg-red-500'
                                }`}
                              >
                                <span
                                  className={`inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform dark:bg-zinc-100 ${
                                    product.available
                                      ? 'translate-x-4.5'
                                      : 'translate-x-0.5'
                                  }`}
                                />
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  product.available
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                    : 'bg-red-100 text-red-700 dark:bg-rose-950/50 dark:text-rose-300'
                                }`}
                              >
                                {product.available
                                  ? 'Disponível'
                                  : 'Esgotado (Inativo)'}
                              </span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {sectionLocalIds.length > 1 && (
                              <div className="mr-1 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveProduct(
                                      product.localId,
                                      sectionLocalIds,
                                      -1
                                    )
                                  }
                                  disabled={index === 0}
                                  title="Mover para cima"
                                  aria-label={`Mover produto ${index + 1} para cima`}
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveProduct(
                                      product.localId,
                                      sectionLocalIds,
                                      1
                                    )
                                  }
                                  disabled={index === sectionLocalIds.length - 1}
                                  title="Mover para baixo"
                                  aria-label={`Mover produto ${index + 1} para baixo`}
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}

                            {products.length > 1 &&
                              (confirmDeleteId === product.localId ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-red-700 dark:text-rose-400">
                                  Excluir?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleRemoveProduct(product.localId);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="min-h-[36px] cursor-pointer rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                                >
                                  Sim
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[36px] cursor-pointer rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                >
                                  Não
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteId(product.localId)
                                }
                                className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-rose-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Excluir
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <label className="group relative flex h-24 w-24 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-white text-center transition hover:border-stone-500 dark:border-zinc-700 dark:bg-zinc-800/80 dark:hover:border-zinc-500">
                            {product.previewDataUrl ? (
                              <img
                                src={product.previewDataUrl}
                                alt={
                                  product.name.trim()
                                    ? `Foto do produto ${product.name.trim()}`
                                    : 'Foto do produto cadastrado'
                                }
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <>
                                <ImagePlus className="h-5 w-5 text-stone-400 group-hover:text-stone-700 dark:text-zinc-400 dark:hover:text-zinc-200 dark:group-hover:text-zinc-200" />
                                <span className="mt-1 text-[10px] font-medium text-stone-500 dark:text-zinc-400">
                                  Foto
                                </span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleImageSelect(product.localId, e)
                              }
                              className="hidden"
                            />
                          </label>

                          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                              <input
                                type="text"
                                placeholder="Nome do produto *"
                                value={product.name}
                                onChange={(e) =>
                                  handleUpdateProduct(product.localId, {
                                    name: e.target.value,
                                  })
                                }
                                className="min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                              />
                            </div>
                            <div className="relative">
                              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-500 dark:text-zinc-400">
                                R$
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                placeholder="0,00"
                                value={product.priceInput}
                                onChange={(e) =>
                                  handleUpdateProduct(product.localId, {
                                    priceInput: formatPriceInput(
                                      e.target.value
                                    ),
                                  })
                                }
                                className="min-h-[44px] w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <input
                                type="text"
                                placeholder="Descrição curta (ex: Serve 10 pessoas, massa de chocolate...)"
                                value={product.description}
                                onChange={(e) =>
                                  handleUpdateProduct(product.localId, {
                                    description: e.target.value,
                                  })
                                }
                                className="min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                              />
                            </div>
                            {categories.length > 0 && (
                              <div className="sm:col-span-3">
                                <select
                                  value={product.categoryName || ''}
                                  onChange={(e) =>
                                    handleUpdateProduct(product.localId, {
                                      categoryName: e.target.value || undefined,
                                    })
                                  }
                                  aria-label="Categoria do produto"
                                  className="min-h-[40px] w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:focus:border-zinc-400"
                                >
                                  <option value="">Sem categoria</option>
                                  {categories.map((cat) => (
                                    <option key={cat} value={cat}>
                                      Categoria: {cat}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );

                    if (categories.length === 0) {
                      const allIds = products.map((p) => p.localId);
                      return (
                        <div className="space-y-3">
                          {products.map((product, index) =>
                            renderProductCard(product, index, allIds)
                          )}
                        </div>
                      );
                    }

                    const groupedSections: Array<{
                      key: string;
                      title: string;
                      categoryName?: string;
                      items: DraftProductItem[];
                    }> = categories.map((cat) => ({
                      key: `cat:${cat}`,
                      title: cat,
                      categoryName: cat,
                      items: products.filter((p) => p.categoryName === cat),
                    }));

                    const uncategorized = products.filter(
                      (p) => !p.categoryName || !categories.includes(p.categoryName)
                    );
                    if (uncategorized.length > 0) {
                      groupedSections.push({
                        key: 'uncategorized',
                        title: 'Sem categoria',
                        items: uncategorized,
                      });
                    }

                    return (
                      <div className="space-y-5">
                        {groupedSections.map((section) => {
                          const sectionIds = section.items.map((p) => p.localId);
                          return (
                            <div key={section.key} className="space-y-3">
                              {/* Divisória visual da categoria */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2 dark:border-zinc-700/80">
                                <div className="flex items-center gap-2">
                                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                                    {section.title}
                                  </h4>
                                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                                    {section.items.length}{' '}
                                    {section.items.length === 1 ? 'item' : 'itens'}
                                  </span>
                                </div>
                                {section.categoryName && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddProduct(section.categoryName)
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 transition hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                                  >
                                    <Plus className="h-3 w-3" />
                                    Adicionar em {section.title}
                                  </button>
                                )}
                              </div>

                              {section.items.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-stone-300 px-4 py-4 text-center text-xs text-stone-500 dark:border-zinc-700 dark:text-zinc-400">
                                  Nenhum produto em <strong>{section.title}</strong> ainda.
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  {section.items.map((product, idx) =>
                                    renderProductCard(product, idx, sectionIds)
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => handleAddProduct()}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-300 py-2.5 text-xs font-bold text-stone-600 transition hover:border-stone-500 hover:bg-stone-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-zinc-800/60"
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar produto
                  </button>
                </div>
              </SettingsSectionCard>

              {/* 5. Datas & Turnos de Entrega / Retirada */}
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
                  setOpenSection((prev) =>
                    prev === 'schedule' ? null : 'schedule'
                  )
                }
              >
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                      Datas e Turnos de Entrega / Retirada
                    </label>
                    <DeliveryScheduleEditor
                      value={deliveryDates}
                      onChange={setDeliveryDates}
                      theme={activeTheme}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                      Regras / Avisos da Loja (opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex: Encomendas até dia 20/12. Retirada no Centro ou taxa de entrega sob consulta."
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
                    />
                  </div>
                </div>
              </SettingsSectionCard>

              {!canUseTrial && (products.length > 20 || categories.length > 3) && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-200">
                  Você adicionou <strong>{products.length} produtos</strong> e{' '}
                  <strong>{categories.length} categorias</strong>. Como o plano Essencial suporta até 20 produtos e 3 categorias, esta vitrine precisará de um <strong>Plano Pro</strong> na etapa de ativação.
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    backgroundColor: resolvedStoreTheme.primaryColor,
                    color: resolvedStoreTheme.textOnPrimary,
                  }}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      {canUseTrial
                        ? 'Publicando sua vitrine...'
                        : 'Criando vitrine...'}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-5 w-5" />
                      {canUseTrial
                        ? 'Publicar com 15 dias grátis'
                        : 'Criar vitrine e escolher plano'}
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-stone-500 dark:text-zinc-400">
                  {canUseTrial
                    ? 'Sua primeira vitrine entra no ar hoje com 15 dias grátis • 0% de comissão'
                    : 'Escolha o plano ideal para ativar sua nova vitrine • 0% de comissão sobre suas vendas'}
                </p>
              </div>
            </form>
          </div>

          {/* Right Column: Live Preview Desktop (sticky) */}
          <aside className="hidden lg:col-span-5 lg:sticky lg:top-6 lg:block">
            <CatalogLivePreview
              storeName={deferredStoreName}
              logoUrl={logoPreviewDataUrl}
              themeColor={derivedThemeColor}
              storeAppearance={storeAppearance}
              depositPct={depositPct}
              paymentNotice={deferredPaymentNotice}
              deliveryDates={deferredDeliveryDates}
              notes={deferredNotes}
              pickupAddress=""
              deliveryEstimate=""
              categories={previewCategories}
              products={previewProducts}
            />
          </aside>
        </div>
      </main>

      <Footer />

      {/* Modal de Prévia ao vivo no Mobile/Tablet */}
      {mobilePreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-black/70 p-4 backdrop-blur-xs lg:hidden"
        >
          <div className="mx-auto flex w-full max-w-sm items-center justify-between pb-3 text-white">
            <span className="text-xs font-bold uppercase tracking-wider">
              Prévia da Vitrine
            </span>
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              aria-label="Fechar prévia"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 dark:bg-zinc-800/80 dark:hover:bg-zinc-700/80"
            >
              <X className="h-4 w-4" />
              Fechar
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pb-4">
            <CatalogLivePreview
              storeName={deferredStoreName}
              logoUrl={logoPreviewDataUrl}
              themeColor={derivedThemeColor}
              storeAppearance={storeAppearance}
              depositPct={depositPct}
              paymentNotice={deferredPaymentNotice}
              deliveryDates={deferredDeliveryDates}
              notes={deferredNotes}
              pickupAddress=""
              deliveryEstimate=""
              categories={previewCategories}
              products={previewProducts}
            />
          </div>
        </div>
      )}

      {authModalConfig.open && (
        <AuthModal
          initialTab={authModalConfig.initialTab}
          defaultPhone={whatsapp}
          onClose={() =>
            setAuthModalConfig((prev) => ({ ...prev, open: false }))
          }
          onSuccess={(auth) => {
            const shouldPublish = authModalConfig.publishOnSuccess;
            setAuthModalConfig((prev) => ({ ...prev, open: false }));
            if (shouldPublish) {
              void executeCreateCatalog(auth.token);
            }
          }}
        />
      )}

      {pendingPlanCatalog && (
        <PlanSelectorModal
          storeName={pendingPlanCatalog.storeName}
          initialPlan={
            products.filter((p) => p.name.trim()).length > 20 ||
            categories.length > 3
              ? 'PRO_365'
              : 'PRO_30'
          }
          limitContextMessage={
            products.filter((p) => p.name.trim()).length > 20 ||
            categories.length > 3
              ? 'Esta vitrine ultrapassa o limite do Essencial (20 produtos / 3 categorias). Pré-selecionamos o Plano Pro Anual com 2 meses grátis.'
              : null
          }
          loading={planModalLoading}
          error={planModalError}
          accentColor={resolvedStoreTheme.primaryColor}
          accentTextColor={resolvedStoreTheme.textOnPrimary}
          onSelectPlan={(plan) => void handleSelectPlanPix(plan)}
          onSelectCardSubscription={(plan) => void handleSelectPlanCard(plan)}
          onClose={() => {
            if (!planModalLoading) {
              setPlanModalError(null);
              setPendingPlanCatalog(null);
            }
          }}
        />
      )}

      {paymentModalData && (
        <PixPaymentModal
          paymentData={paymentModalData}
          planName={selectedPlanForModal?.name}
          planPriceLabel={selectedPlanForModal?.priceLabel}
          planDays={selectedPlanForModal?.days}
          onCancelDraft={() => setPaymentModalData(null)}
          onCloseAfterPaid={() => setPaymentModalData(null)}
          onConfirmed={handlePaymentConfirmed}
        />
      )}

      {trialSuccessData && showMpInviteModal && (
        <ConnectMercadoPagoModal
          catalogId={trialSuccessData.catalogId}
          badgeText="Vitrine no ar com 15 dias grátis!"
          onClose={() => setShowMpInviteModal(false)}
        />
      )}

      {trialSuccessData && !showMpInviteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-2xl dark:border-emerald-500/30 dark:bg-zinc-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
              Vitrine no ar com 15 dias grátis!
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-300">
              Sua vitrine já está publicada e pronta para receber pedidos no
              WhatsApp.
            </p>
            <div className="mt-5 space-y-2.5">
              <Link
                to={`/c/${trialSuccessData.slug}`}
                style={{
                  backgroundColor: resolvedStoreTheme.primaryColor,
                  color: resolvedStoreTheme.textOnPrimary,
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-sm transition hover:opacity-95"
              >
                Abrir minha vitrine
              </Link>
              <Link
                to={`/painel/${trialSuccessData.catalogId}`}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-bold text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                Ir para o painel de gestão
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
