import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import {
  AccentColor,
  HeadingStyle,
  ButtonStyle,
  CardStyle,
  CodeBlockStyle,
  ThemeConfig,
} from '@/types';
import {
  ACCENT_COLORS,
  DEFAULT_THEME_CONFIG,
  THEME_STORAGE_KEY,
  AccentColorDefinition,
} from '@/config/themeConfig';

export interface ThemeContextType {
  theme: ThemeConfig;
  activeAccent: AccentColorDefinition;
  setAccentColor: (color: AccentColor) => void;
  setHeadingStyle: (style: HeadingStyle) => void;
  setButtonStyle: (style: ButtonStyle) => void;
  setCardStyle: (style: CardStyle) => void;
  setCodeBlockStyle: (style: CodeBlockStyle) => void;
  setDarkMode: (isDark: boolean) => void;
  toggleDarkMode: () => void;
  resetToDefault: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getInitialTheme(): ThemeConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_THEME_CONFIG;
  }

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Validate schema and fall back to safe defaults for invalid values
      return {
        accentColor: ACCENT_COLORS[parsed.accentColor as AccentColor]
          ? (parsed.accentColor as AccentColor)
          : DEFAULT_THEME_CONFIG.accentColor,
        headingStyle: ['modern', 'minimal', 'editorial'].includes(parsed.headingStyle)
          ? (parsed.headingStyle as HeadingStyle)
          : DEFAULT_THEME_CONFIG.headingStyle,
        buttonStyle: ['rounded', 'square', 'pill', 'outline'].includes(parsed.buttonStyle)
          ? (parsed.buttonStyle as ButtonStyle)
          : DEFAULT_THEME_CONFIG.buttonStyle,
        cardStyle: ['elevated', 'bordered', 'flat'].includes(parsed.cardStyle)
          ? (parsed.cardStyle as CardStyle)
          : DEFAULT_THEME_CONFIG.cardStyle,
        codeBlockStyle: ['dark-editor', 'light-editor', 'terminal'].includes(parsed.codeBlockStyle)
          ? (parsed.codeBlockStyle as CodeBlockStyle)
          : DEFAULT_THEME_CONFIG.codeBlockStyle,
        isDarkMode: typeof parsed.isDarkMode === 'boolean'
          ? parsed.isDarkMode
          : document.documentElement.classList.contains('dark'),
      };
    }

    // Check legacy individual keys
    const legacyTheme = localStorage.getItem('shankking_theme');
    const legacyAccent = localStorage.getItem('shankking_accent') as AccentColor;
    const isDark = legacyTheme === 'dark' || document.documentElement.classList.contains('dark');

    return {
      ...DEFAULT_THEME_CONFIG,
      isDarkMode: isDark,
      accentColor: ACCENT_COLORS[legacyAccent] ? legacyAccent : DEFAULT_THEME_CONFIG.accentColor,
    };
  } catch (e) {
    console.error('Failed to parse stored theme config, falling back to defaults:', e);
    return DEFAULT_THEME_CONFIG;
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeConfig>(getInitialTheme);

  const activeAccent = useMemo(() => {
    return ACCENT_COLORS[theme.accentColor] || ACCENT_COLORS.orange;
  }, [theme.accentColor]);

  // Apply theme tokens to DOM and persist to localStorage
  useEffect(() => {
    const root = document.documentElement;

    // 1. Dark Mode
    if (theme.isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('shankking_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('shankking_theme', 'light');
    }

    // 2. Dynamic CSS Variables for Accent Colors
    root.style.setProperty('--brand-primary', activeAccent.hex);
    root.style.setProperty('--brand-hover', activeAccent.hover);
    root.style.setProperty('--brand-light', activeAccent.light);
    root.style.setProperty('--brand-dark', activeAccent.dark);
    root.style.setProperty('--brand-ring', activeAccent.ring);
    root.style.setProperty('--brand-dark-surface', activeAccent.darkSurface);

    // 3. Data attributes for custom component styling
    root.setAttribute('data-accent-color', theme.accentColor);
    root.setAttribute('data-heading-style', theme.headingStyle);
    root.setAttribute('data-button-style', theme.buttonStyle);
    root.setAttribute('data-card-style', theme.cardStyle);
    root.setAttribute('data-code-style', theme.codeBlockStyle);

    // 4. Persist entire configuration
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
      localStorage.setItem('shankking_accent', theme.accentColor);
    } catch (e) {
      console.error('Failed to persist theme config to localStorage:', e);
    }
  }, [theme, activeAccent]);

  const setAccentColor = (accentColor: AccentColor) => {
    setTheme((prev) => ({ ...prev, accentColor }));
  };

  const setHeadingStyle = (headingStyle: HeadingStyle) => {
    setTheme((prev) => ({ ...prev, headingStyle }));
  };

  const setButtonStyle = (buttonStyle: ButtonStyle) => {
    setTheme((prev) => ({ ...prev, buttonStyle }));
  };

  const setCardStyle = (cardStyle: CardStyle) => {
    setTheme((prev) => ({ ...prev, cardStyle }));
  };

  const setCodeBlockStyle = (codeBlockStyle: CodeBlockStyle) => {
    setTheme((prev) => ({ ...prev, codeBlockStyle }));
  };

  const setDarkMode = (isDarkMode: boolean) => {
    setTheme((prev) => ({ ...prev, isDarkMode }));
  };

  const toggleDarkMode = () => {
    setTheme((prev) => ({ ...prev, isDarkMode: !prev.isDarkMode }));
  };

  const resetToDefault = () => {
    setTheme(DEFAULT_THEME_CONFIG);
  };

  const contextValue: ThemeContextType = {
    theme,
    activeAccent,
    setAccentColor,
    setHeadingStyle,
    setButtonStyle,
    setCardStyle,
    setCodeBlockStyle,
    setDarkMode,
    toggleDarkMode,
    resetToDefault,
  };

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
