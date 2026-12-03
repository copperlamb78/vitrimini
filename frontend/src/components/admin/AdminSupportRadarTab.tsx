import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  Mail,
  Play,
  Loader2,
  Clock,
  Search,
} from 'lucide-react';
import { AdminToggleSwitch } from './AdminToggleSwitch';
import { useDebouncedValue } from '../../utils/useDebouncedValue';
import { getPublicStoreUrl } from '../../utils/url';
import {
  getAdminRadar,
  runAdminRadarRules,
  sendAdminRadarReminder,
  toggleAdminRadarCron,
} from '../../services/adminApi';
import type { RadarCatalogItem, RadarResponse } from '../../types/admin';

function buildRadarWhatsUrl(cat: RadarCatalogItem) {
  const digits = cat.whatsapp.replace(/\D/g, '');
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  const expDate = cat.expiresAt
    ? new Date(cat.expiresAt).toLocaleDateString('pt-BR')
    : '';
  const statusText =
    cat.daysRemaining < 0
      ? `expirou em ${expDate}`
      : cat.daysRemaining === 0
        ? `vence hoje (${expDate})`
        : `vence em ${expDate}`;
  const msg = encodeURIComponent(
    `Olá, ${cat.user.name.split(' ')[0]}! Aqui é da VitriMini. Passando para lembrar que a vitrine "${cat.storeName}" ${statusText}. Posso te ajudar a renovar em segundos?`
  );
  return `https://wa.me/${full}?text=${msg}`;
}

export function AdminSupportRadarTab({
  onToast,
}: {
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 350);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cronLoading, setCronLoading] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<string | null>(null);
  const actionLockRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminRadar(debouncedQ.trim() || undefined);
      setData(res);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao carregar radar.', true);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, onToast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggleCron() {
    if (!data || actionLockRef.current) return;
    actionLockRef.current = true;
    setCronLoading(true);
    try {
      const next = !data.cronEnabled;
      await toggleAdminRadarCron(next);
      setData({ ...data, cronEnabled: next });
      onToast(
        next
          ? 'Régua automática de vencimentos ATIVADA.'
          : 'Régua automática de vencimentos PAUSADA.'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao alterar cron.', true);
    } finally {
      actionLockRef.current = false;
      setCronLoading(false);
    }
  }

  async function handleRunRules(dryRun: boolean) {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setBusyId(dryRun ? 'dry-run' : 'run-rules');
    try {
      const res = await runAdminRadarRules(dryRun);
      if (dryRun) {
        setDryRunResult(
          `Dry-run: ${res.candidates.length} vitrine(s) elegível(is) para D-3/D-0/D+2 agora.`
        );
      } else {
        setDryRunResult(null);
        onToast(`Régua executada: ${res.processed} e-mail(s) enviado(s).`);
        await load();
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao executar régua.', true);
    } finally {
      actionLockRef.current = false;
      setBusyId(null);
    }
  }

  async function handleSendManual(cat: RadarCatalogItem) {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setBusyId(cat.id);
    try {
      const res = await sendAdminRadarReminder(cat.id);
      onToast(`Lembrete (${res.stage}) enviado para ${res.recipient}.`);
      await load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao enviar lembrete.', true);
    } finally {
      actionLockRef.current = false;
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Controles da Régua */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
            Régua Automática de Vencimentos (D-3, D-0, D+2)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Cota Brevo hoje: {data?.quota.sentToday ?? 0} / {data?.quota.limit ?? 300} (trava em 240)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AdminToggleSwitch
            checked={Boolean(data?.cronEnabled)}
            loading={cronLoading}
            activeLabel="Cron: Ativo"
            inactiveLabel="Cron: Pausado"
            ariaLabel="Alternar cron da régua automática"
            onToggle={() => void handleToggleCron()}
          />
          <button
            type="button"
            disabled={busyId !== null}
            aria-busy={busyId === 'dry-run'}
            onClick={() => void handleRunRules(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs transition-all hover:bg-zinc-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {busyId === 'dry-run' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {busyId === 'dry-run' ? 'Simulando...' : 'Dry-run'}
          </button>
          <button
            type="button"
            disabled={busyId !== null}
            aria-busy={busyId === 'run-rules'}
            onClick={() => void handleRunRules(false)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          >
            {busyId === 'run-rules' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {busyId === 'run-rules' ? 'Executando...' : 'Executar Agora'}
          </button>
        </div>
      </div>

      {dryRunResult && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/35 dark:text-sky-300">
          {dryRunResult}
        </div>
      )}

      {/* Busca */}
      <div className="relative rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <Search className="pointer-events-none absolute top-1/2 left-6 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-400" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filtrar radar por loja, slug ou e-mail..."
          className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-xs text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-rose-500 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-rose-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-rose-600 dark:text-rose-400" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
          Nenhuma vitrine vencendo nos próximos 7 dias ou expirada nos últimos 15 dias.
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.items.map((cat) => {
            const hasWhats = cat.whatsapp.replace(/\D/g, '').length >= 10;
            return (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                      {cat.storeName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        cat.urgency === 'EXPIRED'
                          ? 'border border-rose-200 bg-rose-100 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300'
                          : cat.urgency === 'CRITICAL'
                            ? 'border border-indigo-200 bg-indigo-100 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-300'
                            : 'border border-sky-200 bg-sky-100 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/35 dark:text-sky-300'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {cat.daysRemaining < 0
                        ? `Expirou há ${Math.abs(cat.daysRemaining)}d`
                        : cat.daysRemaining === 0
                          ? 'Vence hoje'
                          : `Vence em ${cat.daysRemaining}d`}
                    </span>
                    {cat.lastExpirationNoticeStage && (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Último aviso: {cat.lastExpirationNoticeStage}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <a
                      href={getPublicStoreUrl(cat.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-rose-600 hover:underline dark:text-rose-400"
                    >
                      /c/{cat.slug}
                    </a>{' '}
                    • {cat.user.name} ({cat.user.email})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasWhats ? (
                    <a
                      href={buildRadarWhatsUrl(cat)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Chamar no Whats
                    </a>
                  ) : (
                    <span className="rounded-xl bg-zinc-100 px-3 py-1.5 text-[11px] font-semibold text-zinc-400 dark:bg-zinc-800 dark:text-zinc-400">
                      Sem WhatsApp
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={busyId === cat.id}
                    aria-busy={busyId === cat.id}
                    onClick={() => void handleSendManual(cat)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 shadow-2xs transition-all hover:bg-zinc-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    {busyId === cat.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    {busyId === cat.id ? 'Enviando...' : 'Enviar Lembrete'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
