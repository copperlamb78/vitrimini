import { Check } from 'lucide-react';
import { THEME_LIST, type ThemeId } from '../constants/themes';

interface ThemeSelectorProps {
  value: ThemeId;
  onChange: (themeId: ThemeId) => void;
}

export function ThemeSelector({ value, onChange }: ThemeSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {THEME_LIST.map((palette) => {
        const selected = value === palette.id;
        return (
          <button
            key={palette.id}
            type="button"
            onClick={() => onChange(palette.id)}
            style={
              selected
                ? { borderColor: palette.hex }
                : undefined
            }
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
              selected
                ? `${palette.softBorder} ${palette.softBg} ${palette.softText} dark:bg-zinc-800 dark:text-zinc-50`
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            <span
              style={{ backgroundColor: palette.hex }}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
            >
              {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </span>
            <span
              className={`truncate text-xs font-semibold ${
                selected
                  ? `${palette.softText} dark:text-zinc-50`
                  : 'text-zinc-800 dark:text-zinc-200'
              }`}
            >
              {palette.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
