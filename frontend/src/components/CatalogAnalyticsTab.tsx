import { useCallback, useEffect, useState } from 'react';
import {
  TrendingUp,
  Clock,
  ShoppingBag,
  Receipt,
  Trophy,
  Users,
  MessageCircle,
} from 'lucide-react';
import type { CatalogAnalytics } from '../types/catalog';
import type { ThemePalette } from '../constants/themes';
import { getCatalogAnalytics, getSafeErrorMessage } from '../services/api';
import { formatCurrency, formatPhoneMask } from '../utils/format';
import { AnalyticsSkeleton } from './Skeletons';
import {
  MercadoPagoIntegrationCard,
  type MpCatalogMeta,
} from './MercadoPagoIntegrationCard';

interface CatalogAnalyticsTabProps {
  catalogId: string;
  theme: ThemePalette;
  mpIntegration?: {
    catalogMeta: MpCatalogMeta;
    mpLoading: boolean;
    onConnect: () => void;
    onRequestUpgrade: () => void;
    onMetaChange: (updater: (prev: MpCatalogMeta) => MpCatalogMeta) => void;
  };
}

const PERIODS = [
  { id: 'today', label: 'Hoje' },
  { id: '7d', label: '7 dias' },
  { id: '30d', label: 'Este mês' },
  { id: 'all', label: 'Tudo' },
];

export function CatalogAnalyticsTab({
  catalogId,
  theme,
  mpIntegration,
}: CatalogAnalyticsTabProps) {
  const [period, setPeriod] = useState('30d');
  const [data, setData] = useState<CatalogAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCatalogAnalytics(catalogId, period);
      setData(res);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Erro ao carregar indicadores.'));
    } finally {
      setLoading(false);
    }
  }, [catalogId, period]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-5">
      {mpIntegration && (
        <MercadoPagoIntegrationCard
          catalogMeta={mpIntegration.catalogMeta}
          mpLoading={mpIntegration.mpLoading}
          onConnect={mpIntegration.onConnect}
          onRequestUpgrade={mpIntegration.onRequestUpgrade}
          onMetaChange={mpIntegration.onMetaChange}
        />
      )}

      {/* Seletor de período */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
            Resumo Financeiro & Inteligência
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Faturamento confirmado considera apenas pedidos concluídos.
          </p>
        </div>

        <div className="flex gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                period === p.id
                  ? `${theme.primaryBg} ${theme.buttonText}`
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-500/25 dark:bg-red-500/15 dark:text-red-300">
          {error}
        </div>
      )}

      {loading || !data ? (
        <AnalyticsSkeleton />
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/15">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Confirmado
              </div>
              <p className="mt-2 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(data.confirmedRevenueCents)}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-300/90">
                {data.completedOrdersCount} concluídos
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-500/25 dark:bg-rose-500/15">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                <Clock className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                Pendente
              </div>
              <p className="mt-2 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(data.pendingRevenueCents)}
              </p>
              <p className="mt-0.5 text-[11px] text-rose-700 dark:text-rose-300/90">
                {data.pendingOrdersCount} em andamento
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                <ShoppingBag className={`h-4 w-4 ${theme.primaryText}`} />
                Pedidos
              </div>
              <p className="mt-2 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {data.completedOrdersCount + data.pendingOrdersCount}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {data.cancelledOrdersCount} cancelados
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                <Receipt className={`h-4 w-4 ${theme.primaryText}`} />
                Ticket Médio
              </div>
              <p className="mt-2 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(data.averageTicketCents)}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                por pedido concluído
              </p>
            </div>
          </div>

          {(data.onlineGrossRevenueCents || 0) > 0 && (
            <section className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 dark:border-sky-500/25 dark:bg-sky-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-900 dark:text-sky-300">
                  Detalhamento das Vendas Pagas Online (Mercado Pago)
                </h3>
                <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                  VitriMini cobra 0% de comissão
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-sky-100 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    Vendas Online (Bruto)
                  </p>
                  <p className="mt-1 text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                    {formatCurrency(data.onlineGrossRevenueCents || 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-sky-100 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    Taxas Mercado Pago
                  </p>
                  <p className="mt-1 text-base font-extrabold text-red-600 dark:text-red-400">
                    - {formatCurrency(data.onlineMpFeesCents || 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/25 dark:bg-emerald-500/15">
                  <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Líquido na sua conta
                  </p>
                  <p className="mt-1 text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                    {formatCurrency(data.onlineNetRevenueCents || 0)}
                  </p>
                </div>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Ranking de Produtos */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2">
                <Trophy className={`h-4 w-4 ${theme.primaryText}`} />
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                  Produtos Mais Vendidos
                </h3>
              </div>

              {data.topProducts.length === 0 ? (
                <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                  Nenhuma venda registrada neste período.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {data.topProducts.map((prod, idx) => (
                    <li
                      key={`${prod.productName}-${idx}`}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span
                          className={`mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${theme.softBg} ${theme.softText} dark:bg-zinc-800 dark:text-zinc-200`}
                        >
                          {idx + 1}
                        </span>
                        <span className="font-bold text-zinc-800 dark:text-zinc-100">
                          {prod.productName}
                        </span>
                        <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                          ({prod.quantitySold} un.)
                        </span>
                      </div>
                      <span className="shrink-0 font-extrabold text-zinc-900 dark:text-zinc-50">
                        {formatCurrency(prod.revenueCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Clientes Recorrentes */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2">
                <Users className={`h-4 w-4 ${theme.primaryText}`} />
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                  Clientes Recorrentes
                </h3>
              </div>

              {data.topCustomers.length === 0 ? (
                <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                  Nenhum cliente registrado neste período.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {data.topCustomers.map((cust) => (
                    <li
                      key={cust.customerPhone}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-zinc-900 dark:text-zinc-100">
                          {cust.customerName}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {formatPhoneMask(cust.customerPhone)} •{' '}
                          {cust.ordersCount}{' '}
                          {cust.ordersCount === 1 ? 'pedido' : 'pedidos'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-extrabold text-zinc-900 dark:text-zinc-50">
                          {formatCurrency(cust.totalSpentCents)}
                        </span>
                        <a
                          href={`https://wa.me/${cust.customerPhone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Chamar ${cust.customerName} no WhatsApp`}
                          className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
