import { Check, Moon, Palette, Sun } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const THEME_OPTIONS = [
  {
    id: 'light',
    label: 'Light Mode',
    description: 'Bright surfaces with crisp indigo accents.',
    icon: Sun,
    previewBg: 'bg-slate-50 border-slate-200',
    previewBar: 'bg-white border-slate-200',
    previewLinePrimary: 'bg-slate-800',
    previewLineMuted: 'bg-slate-300',
  },
  {
    id: 'dark',
    label: 'Dark Mode',
    description: 'Low-glare navy workspace for evening focus.',
    icon: Moon,
    previewBg: 'bg-slate-950 border-slate-800',
    previewBar: 'bg-slate-900 border-slate-800',
    previewLinePrimary: 'bg-slate-100',
    previewLineMuted: 'bg-slate-700',
  },
];

/**
 * Appearance preference card connected to ThemeContext for instant
 * Light / Dark switching synchronized with the navbar theme toggle.
 */
export const AppearanceSettings = ({ theme = 'light', onSelectTheme }) => {
  return (
    <section
      aria-labelledby="appearance-settings-heading"
      className="rounded-[16px] border border-border bg-card p-6 shadow-[var(--shadow-sm)]"
    >
      <div className="flex items-start gap-3 border-b border-border pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-light text-brand">
          <Palette className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2
            id="appearance-settings-heading"
            className="tf-card-heading text-primary-text"
          >
            Appearance
          </h2>
          <p className="mt-0.5 tf-secondary-text text-secondary-text">
            Select your preferred interface theme. Changes sync across TaskFlow.
          </p>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Interface theme"
        className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {THEME_OPTIONS.map((option) => {
          const isSelected = theme === option.id;
          const Icon = option.icon;

          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectTheme?.(option.id)}
              className={cn(
                'group flex flex-col rounded-[14px] border p-4 text-left transition-all duration-150 cursor-pointer',
                isSelected
                  ? 'border-brand bg-brand-light/40 ring-1 ring-brand'
                  : 'border-border bg-app/50 hover:border-border-strong hover:bg-hover/60'
              )}
            >
              {/* Miniature Theme Preview */}
              <div
                aria-hidden="true"
                className={cn(
                  'mb-3.5 rounded-[10px] border p-2.5 transition-transform duration-150 group-hover:scale-[1.01]',
                  option.previewBg
                )}
              >
                <div
                  className={cn(
                    'flex items-center justify-between rounded-[6px] border px-2.5 py-2',
                    option.previewBar
                  )}
                >
                  <div className="space-y-1.5">
                    <div
                      className={cn(
                        'h-2 w-14 rounded-full',
                        option.previewLinePrimary
                      )}
                    />
                    <div
                      className={cn(
                        'h-1.5 w-20 rounded-full',
                        option.previewLineMuted
                      )}
                    />
                  </div>
                  <div className="h-4 w-4 rounded-full bg-indigo-500" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary-text">
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      isSelected ? 'text-brand' : 'text-secondary-text'
                    )}
                    aria-hidden="true"
                  />
                  {option.label}
                </span>

                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex h-5 w-5 items-center justify-center rounded-full border transition-colors',
                    isSelected
                      ? 'border-brand bg-brand text-brand-foreground'
                      : 'border-border-strong bg-card text-transparent'
                  )}
                >
                  <Check className="h-3 w-3" />
                </span>
              </div>

              <p className="mt-1 tf-small-label text-secondary-text">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
