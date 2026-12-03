import { useEffect, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ThemeToggle } from './ThemeToggle';

interface MobileHeaderButtonProps {
  open: boolean;
  onToggle: () => void;
}

export function MobileHeaderButton({
  open,
  onToggle,
}: MobileHeaderButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={open ? 'Fechar menu' : 'Abrir menu'}
      aria-expanded={open}
      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800 md:hidden"
    >
      {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </button>
  );
}

interface MobileHeaderDrawerProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title?: string;
  eyebrowClassName?: string;
  children: ReactNode;
}

export function MobileHeaderDrawer({
  open,
  onClose,
  eyebrow,
  title,
  eyebrowClassName = 'text-rose-600 dark:text-rose-400',
  children,
}: MobileHeaderDrawerProps) {
  const { isDark } = useTheme();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px] md:hidden"
      />
      <div
        role="dialog"
        aria-label="Menu de navegação"
        className="absolute inset-x-0 top-full z-50 border-b border-zinc-200 bg-white px-4 py-4 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 md:hidden"
      >
        {(eyebrow || title) && (
          <div className="mb-3 border-b border-zinc-100 pb-3 dark:border-zinc-800">
            {eyebrow && (
              <span
                className={`block text-[10px] font-bold uppercase tracking-wider ${eyebrowClassName}`}
              >
                {eyebrow}
              </span>
            )}
            {title && (
              <p className="mt-0.5 truncate text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                {title}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {children}

          <div className="mt-1 flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
              {isDark ? 'Tema escuro' : 'Tema claro'}
            </span>
            <ThemeToggle compact />
          </div>
        </div>
      </div>
    </>
  );
}
