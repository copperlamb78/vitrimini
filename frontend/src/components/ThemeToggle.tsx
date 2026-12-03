import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({
  compact = false,
  className = '',
}: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Ativar tema claro' : 'Ativar tema escuro';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
      className={`group relative inline-flex shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950 ${
        compact ? 'h-7 w-[52px] p-0.5' : 'h-8 w-[62px] p-1'
      } ${
        isDark
          ? 'border-zinc-700/85 bg-zinc-800/95 shadow-[inset_0_1px_2px_rgba(0,0,0,0.55),0_0_12px_rgba(225,29,72,0.12)] hover:border-rose-500/45'
          : 'border-zinc-300/80 bg-zinc-200/80 shadow-inner hover:border-rose-300/80 hover:bg-rose-100/70'
      } ${className}`}
    >
      {/* Micro-estrelinhas minimalistas visíveis na trilha no modo escuro (zero amarelo) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2 flex items-center gap-0.5 transition-all duration-300 ${
          isDark
            ? 'translate-y-0 scale-100 opacity-100'
            : 'translate-y-1 scale-50 opacity-0'
        }`}
      >
        <svg
          viewBox="0 0 12 12"
          className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} text-rose-300/90`}
          fill="currentColor"
        >
          <path d="M6 0.5L7.15 4.05L10.7 5.2L7.15 6.35L6 9.9L4.85 6.35L1.3 5.2L4.85 4.05L6 0.5Z" />
        </svg>
        <svg
          viewBox="0 0 8 8"
          className="h-1.5 w-1.5 -translate-y-1 text-zinc-300/80"
          fill="currentColor"
        >
          <circle cx="4" cy="4" r="2" />
        </svg>
      </span>

      {/* Ícone sutil de lua na direita da trilha quando está no modo claro */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2 flex items-center transition-all duration-300 ${
          isDark
            ? '-translate-y-1 scale-50 opacity-0'
            : 'translate-y-0 scale-100 opacity-55 group-hover:opacity-80'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} text-zinc-600`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      </span>

      {/* Thumb circular deslizante com animação elástica */}
      <span
        aria-hidden="true"
        className={`relative z-10 flex items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          compact ? 'h-5.5 w-5.5' : 'h-6 w-6'
        } ${
          isDark
            ? `${compact ? 'translate-x-[24px]' : 'translate-x-[28px]'} bg-zinc-950 text-rose-400 shadow-md ring-1 ring-white/12`
            : 'translate-x-0 bg-white text-[#E11D48] shadow-sm ring-1 ring-zinc-900/8'
        }`}
      >
        {/* Sol estilizado no rosa da marca (#E11D48) */}
        <svg
          viewBox="0 0 24 24"
          className={`absolute transition-all duration-300 ${
            compact ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5'
          } ${
            isDark
              ? 'rotate-90 scale-0 opacity-0'
              : 'rotate-0 scale-100 opacity-100'
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56" />
        </svg>

        {/* Lua crescente nítida em rosa suave */}
        <svg
          viewBox="0 0 24 24"
          className={`absolute transition-all duration-300 ${
            compact ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5'
          } ${
            isDark
              ? 'rotate-0 scale-100 opacity-100'
              : '-rotate-90 scale-0 opacity-0'
          }`}
          fill="currentColor"
        >
          <path d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z" />
        </svg>
      </span>
    </button>
  );
}
