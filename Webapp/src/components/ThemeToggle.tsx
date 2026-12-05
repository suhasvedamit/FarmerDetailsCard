import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../i18n';

interface ThemeToggleProps {
  variant?: 'header' | 'light';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'header',
  className = '',
}) => {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();

  const label = isDark ? t.common.switchToLightAria : t.common.switchToDarkAria;

  const buttonClasses =
    variant === 'header'
      ? 'bg-emerald-950/50 hover:bg-emerald-700/70 text-emerald-50 border border-emerald-500/40 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 dark:border-emerald-500/30'
      : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700';

  const iconClasses =
    variant === 'header'
      ? isDark
        ? 'text-amber-300'
        : 'text-emerald-200'
      : isDark
        ? 'text-amber-400'
        : 'text-slate-600';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 ${buttonClasses} ${className}`}
    >
      {isDark ? (
        <Sun className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${iconClasses}`} />
      ) : (
        <Moon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${iconClasses}`} />
      )}
    </button>
  );
};
