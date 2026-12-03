import { AppError } from '../middlewares/errorHandler.js';

export const ESSENTIAL_MAX_PRODUCTS = 20;
export const ESSENTIAL_MAX_CATEGORIES = 3;
export const PRO_TECHNICAL_MAX_PRODUCTS = 300;
export const PRO_TECHNICAL_MAX_CATEGORIES = 50;

export const PLAN_LIMIT_CODES = {
  PRODUCTS_REACHED: 'PLAN_LIMIT_PRODUCTS_REACHED',
  CATEGORIES_REACHED: 'PLAN_LIMIT_CATEGORIES_REACHED',
} as const;

export interface CatalogEntitlementInput {
  status: string;
  planType: string;
  isTrial: boolean;
  expiresAt: Date | null;
}

export interface CatalogEntitlements {
  isActive: boolean;
  isProTier: boolean;
  canUseMercadoPago: boolean;
  canUseBioLinks: boolean;
  maxProducts: number | null;
  maxCategories: number | null;
  technicalMaxProducts: number;
  technicalMaxCategories: number;
}

/**
 * Resolve centralizado de permissões e limites por plano.
 * - Essencial: Mercado Pago liberado, até 20 produtos e 3 categorias (sem VitriLink).
 * - Pro / Trial: Produtos e categorias ilimitados (teto técnico 300/50) + VitriLink + Mercado Pago.
 */
export function getCatalogEntitlements(
  catalog: CatalogEntitlementInput
): CatalogEntitlements {
  const isActive =
    catalog.status === 'ACTIVE' &&
    (!catalog.expiresAt || catalog.expiresAt > new Date());
  const isProTier = catalog.planType === 'PRO' || catalog.isTrial;

  return {
    isActive,
    isProTier,
    canUseMercadoPago: isActive,
    canUseBioLinks: isActive && isProTier,
    maxProducts: isProTier ? null : ESSENTIAL_MAX_PRODUCTS,
    maxCategories: isProTier ? null : ESSENTIAL_MAX_CATEGORIES,
    technicalMaxProducts: PRO_TECHNICAL_MAX_PRODUCTS,
    technicalMaxCategories: PRO_TECHNICAL_MAX_CATEGORIES,
  };
}

/**
 * Valida limite de produtos na criação ou atualização de um catálogo.
 * Em downgrade (Pro -> Essencial com >20 produtos): permite editar/pausar/excluir
 * itens existentes, bloqueando apenas a inclusão de novos produtos acima do teto.
 */
export function assertProductLimitForCatalog(params: {
  isProTier: boolean;
  existingProductIds: Set<string>;
  incomingProductIds: Array<string | undefined>;
}) {
  const { isProTier, existingProductIds, incomingProductIds } = params;
  const nextCount = incomingProductIds.length;

  if (nextCount > PRO_TECHNICAL_MAX_PRODUCTS) {
    throw new AppError(
      400,
      `Limite técnico máximo de ${PRO_TECHNICAL_MAX_PRODUCTS} produtos por vitrine excedido.`
    );
  }

  if (isProTier) return;

  if (nextCount <= ESSENTIAL_MAX_PRODUCTS) return;

  const existingCount = existingProductIds.size;
  const hasNewProduct = incomingProductIds.some(
    (id) => !id || !existingProductIds.has(id)
  );

  // Downgrade (acima de 20 produtos): bloqueia qualquer inclusão de produto novo,
  // liberando apenas edição, pausa ou exclusão dos produtos já existentes.
  if (
    existingCount > ESSENTIAL_MAX_PRODUCTS &&
    !hasNewProduct &&
    nextCount <= existingCount
  ) {
    return;
  }

  throw new AppError(
    403,
    `Você atingiu o limite de ${ESSENTIAL_MAX_PRODUCTS} produtos do plano Essencial. Faça upgrade para o Plano Pro para cadastrar produtos ilimitados.`,
    PLAN_LIMIT_CODES.PRODUCTS_REACHED,
    {
      limit: ESSENTIAL_MAX_PRODUCTS,
      current: existingCount,
      attempted: nextCount,
    }
  );
}

/**
 * Valida limite de categorias ao criar uma nova categoria no catálogo.
 */
export function assertCategoryCreateLimit(params: {
  isProTier: boolean;
  currentCategoryCount: number;
}) {
  const { isProTier, currentCategoryCount } = params;

  if (currentCategoryCount >= PRO_TECHNICAL_MAX_CATEGORIES) {
    throw new AppError(
      400,
      `Limite técnico máximo de ${PRO_TECHNICAL_MAX_CATEGORIES} categorias por vitrine atingido.`
    );
  }

  if (!isProTier && currentCategoryCount >= ESSENTIAL_MAX_CATEGORIES) {
    throw new AppError(
      403,
      `Você atingiu o limite de ${ESSENTIAL_MAX_CATEGORIES} categorias do plano Essencial. Faça upgrade para o Plano Pro para criar categorias ilimitadas.`,
      PLAN_LIMIT_CODES.CATEGORIES_REACHED,
      {
        limit: ESSENTIAL_MAX_CATEGORIES,
        current: currentCategoryCount,
      }
    );
  }
}
