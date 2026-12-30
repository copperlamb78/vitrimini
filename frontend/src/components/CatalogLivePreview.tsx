import { memo } from 'react';
import { Calendar, Info, MapPin, Plus, Truck } from 'lucide-react';
import type { StoreAppearanceConfig } from '../types/catalog';
import { getStoreInitials, type ThemeId } from '../constants/themes';
import { formatCurrency, parsePriceToCents } from '../utils/format';
import { filterActiveDeliverySlots } from '../utils/deliverySchedule';
import {
  getNichePatternStyle,
  hexToRgba,
  resolveStoreTheme,
} from '../utils/storeTheme';
import {
  buildCategorySections,
  type CategoryGroupItem,
} from '../utils/categoryGrouping';
import logoIcon from '../assets/logo-icon.png';

export interface PreviewProductItem {
  localId: string;
  name: string;
  description: string;
  priceInput: string;
  available: boolean;
  imageUrl?: string | null;
  categoryId?: string | null;
}

interface CatalogLivePreviewProps {
  storeName: string;
  logoUrl: string | null;
  themeColor: ThemeId | string;
  storeAppearance?: StoreAppearanceConfig | null;
  depositPct: number;
  paymentNotice?: string;
  deliveryDates: string[];
  notes: string;
  pickupAddress: string;
  deliveryEstimate: string;
  categories?: CategoryGroupItem[];
  products: PreviewProductItem[];
}

export const CatalogLivePreview = memo(function CatalogLivePreview({
  storeName,
  logoUrl,
  themeColor,
  storeAppearance,
  depositPct: _depositPct,
  paymentNotice,
  deliveryDates,
  notes,
  pickupAddress,
  deliveryEstimate,
  categories,
  products,
}: CatalogLivePreviewProps) {
  const displayTitle = storeName.trim() || 'Sua Vitrine';
  const resolvedTheme = resolveStoreTheme(themeColor, storeAppearance);
  const { hasCategories, sections: categorySections } = buildCategorySections(
    categories,
    products
  );
  const nichePatternStyle = getNichePatternStyle(
    resolvedTheme.nichePreset,
    resolvedTheme.primaryColor,
    resolvedTheme.isDark
  );
  const initials = getStoreInitials(displayTitle);
  const activeDates = filterActiveDeliverySlots(deliveryDates);

  const isOutline = resolvedTheme.buttonFill === 'outline';
  const actionButtonStyle = isOutline
    ? {
        backgroundColor: 'transparent',
        borderWidth: '2px',
        borderStyle: 'solid' as const,
        borderColor: resolvedTheme.outlineColor,
        color: resolvedTheme.outlineColor,
      }
    : {
        backgroundColor: resolvedTheme.primaryColor,
        color: resolvedTheme.textOnPrimary,
      };

  return (
    <div
      style={resolvedTheme.cssVars}
      className="mx-auto w-full max-w-[350px] overflow-hidden rounded-[2.25rem] border-[7px] border-zinc-900 bg-zinc-50 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:ring-1 dark:ring-white/10 dark:shadow-black/60"
    >
      {/* Barra superior discreta */}
      <div className="flex items-center justify-center gap-1.5 bg-zinc-900 pb-2 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300 dark:bg-zinc-800 dark:text-zinc-200">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Prévia ao vivo
      </div>

      {/* Conteúdo rolável */}
      <div
        style={{
          backgroundColor: resolvedTheme.bgColor,
          color: resolvedTheme.textColor,
        }}
        className="relative h-[560px] overflow-y-auto pb-14"
      >
        {nichePatternStyle && (
          <div
            aria-hidden="true"
            style={nichePatternStyle}
            className="pointer-events-none absolute inset-0"
          />
        )}

        {/* Cover visual estilo iFood + Logo sobreposta */}
        <div className="relative z-10">
          <div
            style={{
              background: `linear-gradient(125deg, ${resolvedTheme.primaryColor} 0%, ${resolvedTheme.isDark ? '#18181B' : '#1F1A17'} 155%)`,
            }}
            className="relative z-0 h-20 w-full overflow-hidden"
          >
            <div
              aria-hidden="true"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
                backgroundSize: '14px 14px',
              }}
              className="pointer-events-none absolute inset-0"
            />
          </div>

          <div className="relative z-10 px-3">
            <div className="flex items-start gap-2.5">
              <div className="-mt-6 shrink-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={`Logo da vitrine ${displayTitle}`}
                    style={{ borderColor: resolvedTheme.bgColor }}
                    className="h-14 w-14 rounded-2xl border-4 bg-white object-cover shadow-md dark:bg-zinc-900"
                  />
                ) : (
                  <div
                    style={{
                      backgroundColor: resolvedTheme.surfaceColor,
                      borderColor: resolvedTheme.bgColor,
                      color: resolvedTheme.outlineColor,
                    }}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl border-4 shadow-md"
                  >
                    <span className="text-sm font-extrabold tracking-tight">
                      {initials}
                    </span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 pt-2">
                <p
                  style={{ color: resolvedTheme.textColor }}
                  className="truncate text-sm font-extrabold leading-tight"
                >
                  {displayTitle}
                </p>
                {paymentNotice?.trim() ? (
                  <p
                    style={{ color: resolvedTheme.textMutedColor }}
                    className="mt-0.5 truncate text-[10px] font-medium"
                  >
                    {paymentNotice}
                  </p>
                ) : (
                  <p
                    style={{ color: resolvedTheme.textMutedColor }}
                    className="mt-0.5 flex items-center gap-1 text-[10px] font-medium"
                  >
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Aberto para encomendas
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-2.5 p-3">
          {/* Faixa compacta de datas/turnos */}
          {activeDates.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {activeDates.map((date) => (
                <span
                  key={date}
                  style={{
                    backgroundColor: resolvedTheme.surfaceColor,
                    borderColor: resolvedTheme.borderColor,
                    color: resolvedTheme.textColor,
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
                >
                  <Calendar
                    style={{ color: resolvedTheme.outlineColor }}
                    className="h-3 w-3 shrink-0"
                  />
                  {date}
                </span>
              ))}
            </div>
          )}

          {/* Modalidades: Entrega / Retirada */}
          {(pickupAddress.trim() || deliveryEstimate.trim()) && (
            <div
              style={{
                backgroundColor: resolvedTheme.surfaceColor,
                borderColor: resolvedTheme.borderColor,
                color: resolvedTheme.textMutedColor,
              }}
              className={`space-y-1.5 ${resolvedTheme.radiusClass} border p-2.5 text-[11px]`}
            >
              {pickupAddress.trim() && (
                <div className="flex items-start gap-1.5">
                  <MapPin
                    style={{ color: resolvedTheme.outlineColor }}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                  <span>
                    <strong style={{ color: resolvedTheme.textColor }}>
                      Retirada:
                    </strong>{' '}
                    {pickupAddress.trim()}
                  </span>
                </div>
              )}
              {deliveryEstimate.trim() && (
                <div className="flex items-start gap-1.5">
                  <Truck
                    style={{ color: resolvedTheme.outlineColor }}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                  <span>
                    <strong style={{ color: resolvedTheme.textColor }}>
                      Entrega:
                    </strong>{' '}
                    {deliveryEstimate.trim()}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Avisos adaptados ao tema da loja */}
          {notes.trim() && (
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
              className={`flex items-start gap-2 ${resolvedTheme.radiusClass} border p-2.5 text-[11px]`}
            >
              <Info
                style={{ color: resolvedTheme.outlineColor }}
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
              />
              <p className="whitespace-pre-line leading-relaxed">{notes}</p>
            </div>
          )}

          {/* Produtos */}
          <div className="space-y-2.5">
            {products.length === 0 ? (
              <>
                <p
                  style={{ color: resolvedTheme.textMutedColor }}
                  className="text-[11px] font-bold uppercase tracking-wider"
                >
                  Produtos para Encomenda
                </p>
                <div
                  style={{
                    backgroundColor: resolvedTheme.surfaceColor,
                    borderColor: resolvedTheme.borderColor,
                    color: resolvedTheme.textMutedColor,
                  }}
                  className={`${resolvedTheme.radiusClass} border border-dashed p-5 text-center text-xs`}
                >
                  Adicione produtos para visualizar na prévia
                </div>
              </>
            ) : (() => {
              const renderPreviewCard = (
                product: PreviewProductItem,
                featured = false
              ) => {
                const cents = parsePriceToCents(product.priceInput);
                const isAvailable = product.available !== false;
                return (
                  <div
                    key={product.localId}
                    className={`flex flex-col ${featured ? 'col-span-2' : ''} ${
                      isAvailable ? '' : 'opacity-75'
                    }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden rounded-xl ${
                        featured ? 'aspect-[16/9]' : 'aspect-square'
                      } ${
                        resolvedTheme.isDark
                          ? 'bg-zinc-800'
                          : 'bg-stone-100 dark:bg-stone-100'
                      }`}
                    >
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={
                            product.name.trim()
                              ? `Foto de ${product.name.trim()} na vitrine ${displayTitle}`
                              : `Foto de produto da vitrine ${displayTitle}`
                          }
                          loading="lazy"
                          decoding="async"
                          className={`h-full w-full object-cover ${
                            isAvailable ? '' : 'grayscale'
                          }`}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-stone-400">
                          Sem foto
                        </div>
                      )}
                      {!isAvailable ? (
                        <span className="absolute inset-x-0 bottom-0 bg-stone-900/85 py-0.5 text-center text-[9px] font-extrabold uppercase tracking-wide text-white">
                          Esgotado
                        </span>
                      ) : (
                        <span
                          style={actionButtonStyle}
                          className="absolute right-1.5 bottom-1.5 flex h-7 w-7 items-center justify-center rounded-full shadow-md"
                        >
                          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 min-w-0">
                      <p
                        style={{ color: resolvedTheme.textColor }}
                        className="truncate text-[11px] font-bold"
                      >
                        {product.name.trim() || 'Nome do produto'}
                      </p>
                      {product.description.trim() && (
                        <p
                          style={{ color: resolvedTheme.textMutedColor }}
                          className="line-clamp-1 text-[10px]"
                        >
                          {product.description}
                        </p>
                      )}
                      <span
                        style={{ color: resolvedTheme.textColor }}
                        className="mt-0.5 block text-[11px] font-extrabold tabular-nums"
                      >
                        {formatCurrency(cents)}
                      </span>
                    </div>
                  </div>
                );
              };

              const renderPreviewGrid = (items: PreviewProductItem[]) => {
                const hasFeaturedFirst =
                  items.length >= 3 && items.length % 2 === 1;
                return (
                  <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5">
                    {items.map((product, idx) =>
                      renderPreviewCard(product, hasFeaturedFirst && idx === 0)
                    )}
                  </div>
                );
              };

              if (!hasCategories) {
                return (
                  <>
                    <div className="flex items-baseline justify-between gap-2">
                      <p
                        style={{ color: resolvedTheme.textColor }}
                        className="text-xs font-extrabold tracking-tight"
                      >
                        Cardápio
                      </p>
                      <span
                        style={{ color: resolvedTheme.textMutedColor }}
                        className="text-[10px] font-semibold tabular-nums"
                      >
                        {products.length}{' '}
                        {products.length === 1 ? 'item' : 'itens'}
                      </span>
                    </div>
                    {renderPreviewGrid(products)}
                  </>
                );
              }

              return (
                <div className="space-y-3">
                  {/* Mini barra sticky de categorias na prévia */}
                  <div
                    style={{
                      backgroundColor: hexToRgba(resolvedTheme.bgColor, 0.92),
                      borderColor: resolvedTheme.borderColor,
                    }}
                    className="sticky top-0 z-20 -mx-3 flex gap-1.5 overflow-x-auto border-b px-3 py-2 backdrop-blur-sm no-scrollbar"
                  >
                    {categorySections.map((section, idx) => (
                      <span
                        key={section.id}
                        style={
                          idx === 0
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
                        className="shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap"
                      >
                        {section.title}
                      </span>
                    ))}
                  </div>

                  {categorySections.map((section, idx) => (
                    <div
                      key={section.id}
                      style={
                        idx > 0
                          ? { borderColor: resolvedTheme.borderColor }
                          : undefined
                      }
                      className={`space-y-2 ${idx > 0 ? 'border-t pt-2.5' : ''}`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          style={{ color: resolvedTheme.textColor }}
                          className="text-xs font-extrabold tracking-tight"
                        >
                          {section.title}
                        </p>
                        <span
                          style={{ color: resolvedTheme.textMutedColor }}
                          className="text-[10px] font-semibold"
                        >
                          {section.products.length}{' '}
                          {section.products.length === 1 ? 'item' : 'itens'}
                        </span>
                      </div>
                      {renderPreviewGrid(section.products)}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          <div
            style={{ color: resolvedTheme.textMutedColor }}
            className="flex items-center justify-center gap-1 pt-2 text-[10px]"
          >
            <img src={logoIcon} alt="" className="h-3.5 w-3.5 object-contain" />
            <span>
              Vitrine criada com{' '}
              <strong style={{ color: resolvedTheme.textColor }}>
                VitriMini
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Rodapé mockup estilo iFood */}
      <div
        style={{
          backgroundColor: resolvedTheme.bgColor,
          borderColor: resolvedTheme.borderColor,
        }}
        className="border-t px-3 py-2.5"
      >
        <div
          style={{
            backgroundColor: resolvedTheme.primaryColor,
            color: resolvedTheme.textOnPrimary,
          }}
          className="flex items-center justify-between rounded-full px-4 py-2 text-[11px] font-bold shadow-md"
        >
          <span className="inline-flex items-center gap-2">
            <span
              style={{
                backgroundColor: hexToRgba(resolvedTheme.textOnPrimary, 0.2),
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold tabular-nums"
            >
              1
            </span>
            <span>Ver pedido</span>
          </span>
          <span className="tabular-nums">
            {products[0]
              ? formatCurrency(parsePriceToCents(products[0].priceInput))
              : 'R$ 0,00'}
          </span>
        </div>
      </div>
    </div>
  );
});
