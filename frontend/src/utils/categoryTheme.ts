export interface CategoryTheme {
  gradient: string;
  badge: string;
  accentText: string;
}

const THEMES: Record<string, CategoryTheme> = {
  technology: {
    gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
    badge: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70',
    accentText: 'text-indigo-600'
  },
  music: {
    gradient: 'from-fuchsia-600 via-purple-600 to-indigo-600',
    badge: 'bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200/70',
    accentText: 'text-fuchsia-600'
  },
  design: {
    gradient: 'from-rose-500 via-pink-600 to-amber-500',
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
    accentText: 'text-rose-600'
  },
  workshop: {
    gradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
    accentText: 'text-emerald-600'
  },
  arts: {
    gradient: 'from-amber-500 via-orange-600 to-rose-600',
    badge: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/70',
    accentText: 'text-amber-600'
  }
};

const DEFAULT_THEME: CategoryTheme = {
  gradient: 'from-slate-800 via-indigo-700 to-violet-700',
  badge: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70',
  accentText: 'text-indigo-600'
};

export function getCategoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase();
  for (const [name, theme] of Object.entries(THEMES)) {
    if (key.includes(name)) return theme;
  }
  return DEFAULT_THEME;
}
