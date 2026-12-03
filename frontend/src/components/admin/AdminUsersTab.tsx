import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  UserCheck,
  Mail,
  KeyRound,
  MessageCircle,
  Loader2,
  Copy,
} from 'lucide-react';
import { useDebouncedValue } from '../../utils/useDebouncedValue';
import { useAuth } from '../../contexts/AuthContext';
import {
  generateResetLinkAdminUser,
  impersonateAdminUser,
  listAdminUsers,
  resendWelcomeAdminUser,
} from '../../services/adminApi';
import type { AdminUserItem } from '../../types/admin';

function buildWhatsUrl(phone: string, name: string) {
  const digits = phone.replace(/\D/g, '');
  const full = digits.startsWith('55') ? digits : `55${digits}`;
  const msg = encodeURIComponent(
    `Olá, ${name.split(' ')[0]}! Aqui é da equipe VitriMini. Tudo bem?`
  );
  return `https://wa.me/${full}?text=${msg}`;
}

export function AdminUsersTab({
  onToast,
}: {
  onToast: (msg: string, isError?: boolean) => void;
}) {
  const { startImpersonation } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q, 350);
  const [role, setRole] = useState<'MERCHANT' | 'BUYER' | ''>('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const actionLockRef = useRef(false);
  const [resetLinkModal, setResetLinkModal] = useState<{
    email: string;
    url: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listAdminUsers({
        page,
        pageSize: 15,
        q: debouncedQ.trim() || undefined,
        role,
      });
      setItems(res.items);
      setTotalPages(res.totalPages);
      setTotal(res.total);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao listar usuários.', true);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedQ, role, onToast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleImpersonate(u: AdminUserItem) {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setBusyKey(`imp:${u.id}`);
    try {
      const res = await impersonateAdminUser(u.id);
      startImpersonation(res.token, res.user);
      navigate('/minhas-vitrines');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao iniciar suporte.', true);
    } finally {
      actionLockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleResendWelcome(u: AdminUserItem) {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setBusyKey(`welcome:${u.id}`);
    try {
      await resendWelcomeAdminUser(u.id);
      onToast(`Boas-vindas reenviado para ${u.email}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao reenviar.', true);
    } finally {
      actionLockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleResetLink(u: AdminUserItem, sendEmail: boolean) {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setBusyKey(`reset:${u.id}`);
    try {
      const res = await generateResetLinkAdminUser(u.id, sendEmail);
      if (sendEmail) {
        onToast(`E-mail de redefinição enviado para ${u.email}.`);
      } else {
        setResetLinkModal({ email: u.email, url: res.resetUrl });
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao gerar link.', true);
    } finally {
      actionLockRef.current = false;
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            placeholder="Buscar nome, e-mail ou telefone..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-xs text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-rose-500 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-rose-500"
          />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setPage(1);
            setRole(e.target.value as 'MERCHANT' | 'BUYER' | '');
          }}
          className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 outline-none focus:border-rose-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
        >
          <option value="">Todos</option>
          <option value="MERCHANT">Lojistas</option>
          <option value="BUYER">Compradores</option>
        </select>
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{total} usuário(s)</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-rose-600 dark:text-rose-400" />
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((u) => {
            const whatsNumber = u.primaryCatalog?.whatsapp || u.phone;
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                      {u.name}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        u.role === 'MERCHANT'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {u.role === 'MERCHANT' ? 'Lojista' : 'Comprador'}
                    </span>
                    {u.isAdmin && (
                      <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300">
                        Super Admin
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-300">
                    {u.email} • {u.catalogsCount} vitrine(s) • {u.ordersCount} pedido(s)
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-400">
                    Cadastro: {new Date(u.createdAt).toLocaleDateString('pt-BR')} •
                    Último login:{' '}
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleDateString('pt-BR')
                      : '—'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!u.isAdmin && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      aria-busy={busyKey === `imp:${u.id}`}
                      onClick={() => void handleImpersonate(u)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-500/30 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      {busyKey === `imp:${u.id}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UserCheck className="h-3.5 w-3.5" />
                      )}
                      {busyKey === `imp:${u.id}` ? 'Entrando...' : 'Entrar como'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    aria-busy={busyKey === `welcome:${u.id}`}
                    onClick={() => void handleResendWelcome(u)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 shadow-2xs transition-all hover:bg-zinc-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    {busyKey === `welcome:${u.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mail className="h-3.5 w-3.5" />
                    )}
                    {busyKey === `welcome:${u.id}` ? 'Enviando...' : 'Boas-vindas'}
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    aria-busy={busyKey === `reset:${u.id}`}
                    onClick={() => void handleResetLink(u, false)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 shadow-2xs transition-all hover:bg-zinc-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    {busyKey === `reset:${u.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="h-3.5 w-3.5" />
                    )}
                    {busyKey === `reset:${u.id}` ? 'Gerando...' : 'Link Senha'}
                  </button>
                  {whatsNumber && whatsNumber.replace(/\D/g, '').length >= 10 && (
                    <a
                      href={buildWhatsUrl(whatsNumber, u.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Whats
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-3 py-1.5 font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Anterior
          </button>
          <span className="font-semibold text-zinc-600 dark:text-zinc-400">
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-3 py-1.5 font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Próxima
          </button>
        </div>
      )}

      {resetLinkModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] dark:bg-black/70"
          onClick={() => setResetLinkModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
              Link de redefinição — {resetLinkModal.email}
            </h3>
            <input
              type="text"
              readOnly
              value={resetLinkModal.url}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-800 outline-none dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(resetLinkModal.url);
                  onToast('Link copiado!');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar
              </button>
              <button
                type="button"
                onClick={() => setResetLinkModal(null)}
                className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
