import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Category } from '../types/catalog';
import {
  createCatalogCategory,
  deleteCatalogCategory,
  getApiErrorCode,
  getSafeErrorMessage,
  reorderCatalogCategories,
  updateCatalogCategory,
} from '../services/api';

interface CategoryManagerCardProps {
  catalogId: string;
  categories: Category[];
  isProTier: boolean;
  maxCategories: number | null;
  onCategoriesChange: (next: Category[]) => void;
  onRequestUpgrade: (reason: 'categories', message: string) => void;
}

export function CategoryManagerCard({
  catalogId,
  categories,
  isProTier,
  maxCategories,
  onCategoriesChange,
  onRequestUpgrade,
}: CategoryManagerCardProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lockRef = useRef(false);

  const count = categories.length;
  const isOverLimit = !isProTier && maxCategories !== null && count > maxCategories;
  const isAtLimit = !isProTier && maxCategories !== null && count >= maxCategories;
  const isNearLimit =
    !isProTier && maxCategories !== null && count >= 2 && count < maxCategories;

  async function handleCreate() {
    if (lockRef.current || busyKey) return;

    if (isAtLimit) {
      onRequestUpgrade(
        'categories',
        `Você atingiu o limite de ${maxCategories} categorias do plano Essencial. No Plano Pro Anual você tem categorias e produtos ilimitados com 2 meses grátis.`
      );
      return;
    }

    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      setError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }

    if (
      categories.some(
        (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError('Já existe uma categoria com esse nome nesta vitrine.');
      return;
    }

    lockRef.current = true;
    setBusyKey('create');
    setError(null);
    try {
      const created = await createCatalogCategory(catalogId, trimmed);
      onCategoriesChange([...categories, created]);
      setNewName('');
    } catch (err) {
      if (getApiErrorCode(err) === 'PLAN_LIMIT_CATEGORIES_REACHED') {
        onRequestUpgrade(
          'categories',
          getSafeErrorMessage(
            err,
            'Você atingiu o limite de categorias do plano Essencial.'
          )
        );
      } else {
        setError(
          getSafeErrorMessage(err, 'Não foi possível criar a categoria agora.')
        );
      }
    } finally {
      lockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleSaveRename(categoryId: string) {
    if (lockRef.current || busyKey) return;
    const trimmed = editingName.trim();
    if (trimmed.length < 2) {
      setError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }

    if (
      categories.some(
        (c) =>
          c.id !== categoryId &&
          c.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError('Já existe outra categoria com esse nome nesta vitrine.');
      return;
    }

    lockRef.current = true;
    setBusyKey(`rename-${categoryId}`);
    setError(null);
    try {
      const updated = await updateCatalogCategory(catalogId, categoryId, {
        name: trimmed,
      });
      onCategoriesChange(
        categories.map((c) => (c.id === categoryId ? updated : c))
      );
      setEditingId(null);
      setEditingName('');
    } catch (err) {
      setError(
        getSafeErrorMessage(err, 'Não foi possível renomear a categoria.')
      );
    } finally {
      lockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    if (lockRef.current || busyKey) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);

    lockRef.current = true;
    setBusyKey(`move-${moved.id}`);
    setError(null);
    try {
      const res = await reorderCatalogCategories(
        catalogId,
        next.map((c) => c.id)
      );
      onCategoriesChange(res.categories);
    } catch (err) {
      setError(
        getSafeErrorMessage(err, 'Não foi possível reordenar as categorias.')
      );
    } finally {
      lockRef.current = false;
      setBusyKey(null);
    }
  }

  async function handleDelete(categoryId: string) {
    if (lockRef.current || busyKey) return;
    lockRef.current = true;
    setBusyKey(`delete-${categoryId}`);
    setError(null);
    try {
      await deleteCatalogCategory(catalogId, categoryId);
      onCategoriesChange(categories.filter((c) => c.id !== categoryId));
    } catch (err) {
      setError(
        getSafeErrorMessage(err, 'Não foi possível excluir a categoria.')
      );
    } finally {
      lockRef.current = false;
      setBusyKey(null);
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <h2 className="text-base font-bold text-stone-900 dark:text-zinc-50">
              Categorias do Catálogo
            </h2>
            {!isProTier && maxCategories !== null ? (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isAtLimit
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {count}/{maxCategories} categorias
              </span>
            ) : (
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {count} {count === 1 ? 'categoria' : 'categorias'}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
            Organize seu cardápio em abas para facilitar a navegação do cliente. Ao excluir uma categoria, os produtos continuam salvos normalmente.
          </p>
        </div>
      </div>

      {/* Aviso de downgrade (>3 categorias no Essencial) */}
      {isOverLimit && maxCategories !== null && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-950/35 dark:text-indigo-200">
          <span>
            Você está usando <strong>{count}/{maxCategories}</strong> categorias do plano Essencial. Suas categorias atuais continuam no ar, mas novas criações exigem o Plano Pro.
          </span>
          <button
            type="button"
            onClick={() =>
              onRequestUpgrade(
                'categories',
                `Sua vitrine está usando ${count} categorias (limite de ${maxCategories} no Essencial). Faça upgrade para o Pro Anual e libere categorias ilimitadas.`
              )
            }
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
          >
            <Sparkles className="h-3 w-3" />
            Liberar ilimitado (Pro Anual)
          </button>
        </div>
      )}

      {/* Micro-alerta 80%+ no Essencial (2/3 categorias) */}
      {isNearLimit && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 py-2 text-xs text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
          <span>
            Chegando ao limite do Essencial ({count}/{maxCategories}). No <strong>Pro Anual (R$ 149/ano — 2 meses grátis)</strong> você cria categorias e produtos ilimitados.
          </span>
          <button
            type="button"
            onClick={() =>
              onRequestUpgrade(
                'categories',
                'Garanta categorias e produtos ilimitados + VitriLink por R$ 12,41/mês no Pro Anual.'
              )
            }
            className="cursor-pointer font-bold text-rose-700 underline hover:text-rose-800 dark:text-rose-300 dark:hover:text-rose-200"
          >
            Ver Pro Anual
          </button>
        </div>
      )}

      {/* Formulário rápido para adicionar categoria */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          maxLength={40}
          value={newName}
          disabled={Boolean(busyKey)}
          onChange={(e) => {
            setNewName(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleCreate();
            }
          }}
          placeholder="Ex: Bolos de Festa, Bebidas, Kits..."
          className="min-h-[42px] flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-stone-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-400"
        />
        <button
          type="button"
          disabled={Boolean(busyKey)}
          aria-busy={busyKey === 'create'}
          onClick={() => void handleCreate()}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busyKey === 'create' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {isAtLimit ? 'Desbloquear mais categorias' : 'Adicionar categoria'}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-red-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {categories.length > 0 && (
        <div className="mt-3 space-y-2">
          {categories.map((cat, index) => {
            const isEditing = editingId === cat.id;
            const isBusy =
              busyKey === `rename-${cat.id}` ||
              busyKey === `move-${cat.id}` ||
              busyKey === `delete-${cat.id}`;

            return (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-800/60"
              >
                {isEditing ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      maxLength={40}
                      value={editingName}
                      disabled={Boolean(busyKey)}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleSaveRename(cat.id);
                        } else if (e.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                      className="min-h-[36px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1 text-sm text-stone-900 outline-none focus:border-stone-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => void handleSaveRename(cat.id)}
                      aria-label="Salvar nome da categoria"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {busyKey === `rename-${cat.id}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => setEditingId(null)}
                      aria-label="Cancelar edição"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-semibold text-stone-800 dark:text-zinc-100">
                      {cat.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0 || Boolean(busyKey)}
                        onClick={() => void handleMove(index, -1)}
                        aria-label="Mover categoria para cima"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={
                          index === categories.length - 1 || Boolean(busyKey)
                        }
                        onClick={() => void handleMove(index, 1)}
                        aria-label="Mover categoria para baixo"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() => {
                          setEditingId(cat.id);
                          setEditingName(cat.name);
                        }}
                        aria-label={`Renomear categoria ${cat.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() => void handleDelete(cat.id)}
                        aria-label={`Excluir categoria ${cat.name}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50 disabled:opacity-40 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
                      >
                        {isBusy && busyKey === `delete-${cat.id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
