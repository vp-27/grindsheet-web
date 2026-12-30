// Category color system with Apple aesthetics
export interface CategoryColorScheme {
  primary: string;
  light: string;
  gradient: string;
  shadow: string;
  text: string;
  darkText: string;
}

// Apple-inspired color palette for each category (user's preferred mapping)
export const categoryColorSchemes: Record<string, CategoryColorScheme> = {
  // Arms - Blue
  'arms': {
    primary: '#3b82f6', // blue-500
    light: '#dbeafe',   // blue-100
    gradient: 'from-blue-100 to-blue-200',
    shadow: 'shadow-blue-200/50',
    text: 'text-blue-700',
    darkText: 'text-blue-900'
  },
  // Back - Emerald Green (reverted from lime)
  'back': {
    primary: '#10b981', // emerald-500
    light: '#d1fae5',   // emerald-100
    gradient: 'from-emerald-100 to-emerald-200',
    shadow: 'shadow-emerald-200/50',
    text: 'text-emerald-700',
    darkText: 'text-emerald-900'
  },
  // Chest - Yellow
  'chest': {
    primary: '#f59e0b', // yellow-500
    light: '#fef9c3',   // yellow-100
    gradient: 'from-yellow-100 to-yellow-200',
    shadow: 'shadow-yellow-200/50',
    text: 'text-yellow-700',
    darkText: 'text-yellow-900'
  },
  // Core - Red
  'core': {
    primary: '#ef4444', // red-500
    light: '#fee2e2',   // red-100
    gradient: 'from-red-100 to-red-200',
    shadow: 'shadow-red-200/50',
    text: 'text-red-700',
    darkText: 'text-red-900'
  },
  // Legs - Purple
  'legs': {
    primary: '#8b5cf6', // purple-500
    light: '#ede9fe',   // purple-100
    gradient: 'from-purple-100 to-purple-200',
    shadow: 'shadow-purple-200/50',
    text: 'text-purple-700',
    darkText: 'text-purple-900'
  },
  // Shoulders - Pink
  'shoulders': {
    primary: '#ec4899', // pink-500
    light: '#fce7f3',   // pink-100
    gradient: 'from-pink-100 to-pink-200',
    shadow: 'shadow-pink-200/50',
    text: 'text-pink-700',
    darkText: 'text-pink-900'
  }
};

// Categories added later get a stable colour that isn't one of the six or the brand.
const FALLBACKS = ["#06b6d4", "#84cc16", "#14b8a6", "#a16207", "#64748b", "#6366f1"];

export const getCategoryKeyByName = (name: string) => name.trim().toLowerCase();

export const getCategoryColors = (key: string): CategoryColorScheme => {
  if (categoryColorSchemes[key]) return categoryColorSchemes[key];
  const hash = [...key].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381);
  const primary = key ? FALLBACKS[hash % FALLBACKS.length] : "#8e8e93";
  return {
    primary,
    light: `${primary}22`,
    gradient: "from-gray-50 to-gray-100",
    shadow: "shadow-gray-200/50",
    text: "text-gray-700",
    darkText: "text-gray-900",
  };
};

export const categoryColor = (name?: string) =>
  getCategoryColors(getCategoryKeyByName(name ?? "")).primary;

// Primary colours of the six built-in categories, in legend order
export const getCategoryChartColors = (): string[] =>
  Object.values(categoryColorSchemes).map((c) => c.primary);
