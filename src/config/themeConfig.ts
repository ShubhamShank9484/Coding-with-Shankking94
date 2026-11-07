import { AccentColor, HeadingStyle, ButtonStyle, CardStyle, CodeBlockStyle, ThemeConfig } from '@/types';

export interface AccentColorDefinition {
  id: AccentColor;
  name: string;
  hex: string;
  hover: string;
  light: string;
  dark: string;
  ring: string;
  darkSurface: string;
  gradient: string;
  badgeClass: string;
  bgClass: string;
}

export const ACCENT_COLORS: Record<AccentColor, AccentColorDefinition> = {
  orange: {
    id: 'orange',
    name: 'Orange (Default)',
    hex: '#F97316',
    hover: '#EA580C',
    light: '#FFEDD5',
    dark: '#C2410C',
    ring: 'rgba(249, 115, 22, 0.35)',
    darkSurface: 'rgba(249, 115, 22, 0.15)',
    gradient: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-800/40',
    bgClass: 'bg-orange-500',
  },
  yellow: {
    id: 'yellow',
    name: 'Yellow',
    hex: '#EAB308',
    hover: '#CA8A04',
    light: '#FEF9C3',
    dark: '#A16207',
    ring: 'rgba(234, 179, 8, 0.35)',
    darkSurface: 'rgba(234, 179, 8, 0.15)',
    gradient: 'linear-gradient(135deg, #EAB308 0%, #CA8A04 100%)',
    badgeClass: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800/40',
    bgClass: 'bg-yellow-500',
  },
  pink: {
    id: 'pink',
    name: 'Pink',
    hex: '#EC4899',
    hover: '#DB2777',
    light: '#FCE7F3',
    dark: '#BE185D',
    ring: 'rgba(236, 72, 153, 0.35)',
    darkSurface: 'rgba(236, 72, 153, 0.15)',
    gradient: 'linear-gradient(135deg, #EC4899 0%, #DB2777 100%)',
    badgeClass: 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300 border-pink-200 dark:border-pink-800/40',
    bgClass: 'bg-pink-500',
  },
  red: {
    id: 'red',
    name: 'Red',
    hex: '#EF4444',
    hover: '#DC2626',
    light: '#FEE2E2',
    dark: '#B91C1C',
    ring: 'rgba(239, 68, 68, 0.35)',
    darkSurface: 'rgba(239, 68, 68, 0.15)',
    gradient: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800/40',
    bgClass: 'bg-red-500',
  },
  blue: {
    id: 'blue',
    name: 'Blue',
    hex: '#3B82F6',
    hover: '#2563EB',
    light: '#DBEAFE',
    dark: '#1D4ED8',
    ring: 'rgba(59, 130, 246, 0.35)',
    darkSurface: 'rgba(59, 130, 246, 0.15)',
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800/40',
    bgClass: 'bg-blue-500',
  },
  green: {
    id: 'green',
    name: 'Green',
    hex: '#22C55E',
    hover: '#16A34A',
    light: '#DCFCE7',
    dark: '#15803D',
    ring: 'rgba(34, 197, 94, 0.35)',
    darkSurface: 'rgba(34, 197, 94, 0.15)',
    gradient: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40',
    bgClass: 'bg-emerald-500',
  },
  purple: {
    id: 'purple',
    name: 'Purple',
    hex: '#A855F7',
    hover: '#9333EA',
    light: '#F3E8FF',
    dark: '#7E22CE',
    ring: 'rgba(168, 85, 247, 0.35)',
    darkSurface: 'rgba(168, 85, 247, 0.15)',
    gradient: 'linear-gradient(135deg, #A855F7 0%, #9333EA 100%)',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800/40',
    bgClass: 'bg-purple-500',
  },
};

export interface HeadingStyleOption {
  id: HeadingStyle;
  name: string;
  description: string;
  className: string;
}

export const HEADING_STYLES: HeadingStyleOption[] = [
  {
    id: 'modern',
    name: 'Modern Bold',
    description: 'Strong typography, bold headings, clear visual hierarchy.',
    className: 'font-sans font-extrabold tracking-tight',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean and simple, moderate font weights, minimal decoration.',
    className: 'font-sans font-semibold tracking-normal',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Distinctive typography, elegant appearance for long-form articles.',
    className: 'font-serif font-bold tracking-tight',
  },
];

export interface ButtonStyleOption {
  id: ButtonStyle;
  name: string;
  description: string;
  shapeClass: string;
}

export const BUTTON_STYLES: ButtonStyleOption[] = [
  {
    id: 'rounded',
    name: 'Rounded',
    description: 'Balanced rounded corners with modern appearance.',
    shapeClass: 'rounded-lg',
  },
  {
    id: 'square',
    name: 'Square',
    description: 'Small corner radius with sharp professional styling.',
    shapeClass: 'rounded-sm',
  },
  {
    id: 'pill',
    name: 'Pill',
    description: 'Fully rounded ends for a soft, friendly aesthetic.',
    shapeClass: 'rounded-full',
  },
  {
    id: 'outline',
    name: 'Outline',
    description: 'Transparent body with crisp accent-colored borders.',
    shapeClass: 'rounded-lg border-2',
  },
];

export interface CardStyleOption {
  id: CardStyle;
  name: string;
  description: string;
  cardClass: string;
}

export const CARD_STYLES: CardStyleOption[] = [
  {
    id: 'elevated',
    name: 'Elevated',
    description: 'Subtle shadow, layered depth, modern appearance.',
    cardClass: 'shadow-md shadow-slate-200/60 dark:shadow-none border border-slate-200/80 dark:border-slate-800',
  },
  {
    id: 'bordered',
    name: 'Bordered',
    description: 'Clearly visible crisp borders, minimal flat shadow.',
    cardClass: 'border-2 border-slate-300 dark:border-slate-700 shadow-none',
  },
  {
    id: 'flat',
    name: 'Flat',
    description: 'Clean subtle background without unnecessary elevation.',
    cardClass: 'border border-slate-200/60 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 shadow-none',
  },
];

export interface CodeBlockStyleOption {
  id: CodeBlockStyle;
  name: string;
  description: string;
  bgClass: string;
}

export const CODE_BLOCK_STYLES: CodeBlockStyleOption[] = [
  {
    id: 'dark-editor',
    name: 'Dark Editor',
    description: 'Dark navy background with vibrant syntax highlighting and monospace font.',
    bgClass: 'bg-navy-900 text-slate-100 border-slate-800',
  },
  {
    id: 'light-editor',
    name: 'Light Editor',
    description: 'Clean white/light background with dark readable code and subtle borders.',
    bgClass: 'bg-slate-50 text-slate-800 border-slate-200 dark:bg-slate-900/90 dark:text-slate-200 dark:border-slate-800',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    description: 'Console-inspired dark styling with window controls and command prompt.',
    bgClass: 'bg-black text-emerald-400 border-slate-900 font-mono',
  },
];

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  accentColor: 'orange',
  headingStyle: 'modern',
  buttonStyle: 'rounded',
  cardStyle: 'elevated',
  codeBlockStyle: 'dark-editor',
  isDarkMode: false,
};

export const THEME_STORAGE_KEY = 'shankking_theme_config';
