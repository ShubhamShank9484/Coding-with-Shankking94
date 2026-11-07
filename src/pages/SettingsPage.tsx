import React, { useState } from 'react';
import {
  Palette,
  Sun,
  Moon,
  Check,
  RotateCcw,
  ShieldCheck,
  Type,
  Square,
  Layout as LayoutIcon,
  Terminal,
  Eye,
  Sparkles,
  ArrowRight,
  Code2,
} from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Heading } from '@/components/common/Heading';
import { CodeBlock } from '@/components/common/CodeBlock';
import { useTheme } from '@/hooks/useTheme';
import {
  ACCENT_COLORS,
  HEADING_STYLES,
  BUTTON_STYLES,
  CARD_STYLES,
  CODE_BLOCK_STYLES,
} from '@/config/themeConfig';
import {
  AccentColor,
} from '@/types';

export const SettingsPage: React.FC = () => {
  const {
    theme,
    activeAccent,
    setAccentColor,
    setHeadingStyle,
    setButtonStyle,
    setCardStyle,
    setCodeBlockStyle,
    setDarkMode,
    resetToDefault,
  } = useTheme();

  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleReset = () => {
    resetToDefault();
    showToast('Theme reset to original defaults (Orange, Modern Bold, Rounded, Elevated, Dark Editor).');
  };

  const samplePythonCode = `def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return [] # No solution found`;

  return (
    <div className="max-w-6xl mx-auto space-y-12 py-4 sm:py-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="brand" size="md">
              <Palette className="w-3.5 h-3.5" />
              <span>Theme Engine</span>
            </Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Module 2 Active
            </span>
          </div>
          <Heading as="h1" className="text-3xl sm:text-4xl text-slate-900 dark:text-white">
            Appearance & Themes
          </Heading>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Customize every visual element of your learning environment. All settings update in real-time and persist in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            leftIcon={<RotateCcw className="w-4 h-4" />}
          >
            Reset to Default
          </Button>
        </div>
      </div>

      {/* Floating Notification */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-slate-900 text-white shadow-brand border border-brand text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-bottom duration-200">
          <Check className="w-4 h-4 text-brand" />
          <span>{notification}</span>
        </div>
      )}

      {/* SECTION A: COLOUR THEMES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                A. Accent Colour Presets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose from seven carefully balanced brand accents. Orange remains the default.
              </p>
            </div>
          </div>
          <Badge variant="brand" size="sm">
            Active: {activeAccent.name}
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {(Object.keys(ACCENT_COLORS) as AccentColor[]).map((key) => {
            const color = ACCENT_COLORS[key];
            const isSelected = theme.accentColor === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setAccentColor(key);
                  showToast(`Accent color updated to ${color.name}`);
                }}
                className={`relative flex flex-col items-center p-3.5 rounded-xl border text-left transition-all duration-150 ${
                  isSelected
                    ? 'border-brand bg-brand-light/60 dark:bg-brand-dark-surface/60 ring-2 ring-brand shadow-sm scale-[1.02]'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                {/* Color Swatch Circle */}
                <div
                  className="w-8 h-8 rounded-full shadow-inner flex items-center justify-center text-white mb-2 transition-transform group-hover:scale-105"
                  style={{ backgroundColor: color.hex }}
                >
                  {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                </div>

                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate w-full text-center">
                  {color.name.split(' ')[0]}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                  {color.hex}
                </span>

                {key === 'orange' && (
                  <span className="mt-1 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300">
                    Default
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION B: DARK / LIGHT MODE */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
            <Sun className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              B. Theme Mode (Dark & Light)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Instant class-based mode switching. Both modes support all seven accent colors.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => {
              setDarkMode(false);
              showToast('Switched to Light Mode');
            }}
            className={`p-5 rounded-xl border text-left flex items-start gap-4 transition-all ${
              !theme.isDarkMode
                ? 'border-brand bg-brand-light/40 dark:bg-brand-dark-surface/30 ring-2 ring-brand'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  Light Mode
                </span>
                {!theme.isDarkMode && (
                  <Badge variant="brand" size="sm">Active</Badge>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Crisp, high-contrast daylight reading layout with neutral soft slate backgrounds.
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              setDarkMode(true);
              showToast('Switched to Dark Mode');
            }}
            className={`p-5 rounded-xl border text-left flex items-start gap-4 transition-all ${
              theme.isDarkMode
                ? 'border-brand bg-brand-light/40 dark:bg-brand-dark-surface/30 ring-2 ring-brand'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  Dark Mode
                </span>
                {theme.isDarkMode && (
                  <Badge variant="brand" size="sm">Active</Badge>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Eye-friendly dark slate and navy palette optimized for long coding sessions and night reading.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* SECTION C: HEADING STYLES */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
            <Type className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              C. Heading Styles
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select the typography personality for headings across the entire application.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HEADING_STYLES.map((style) => {
            const isSelected = theme.headingStyle === style.id;
            return (
              <button
                key={style.id}
                onClick={() => {
                  setHeadingStyle(style.id);
                  showToast(`Heading style changed to ${style.name}`);
                }}
                className={`p-5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-brand bg-brand-light/30 dark:bg-brand-dark-surface/30 ring-2 ring-brand shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {style.name}
                    </span>
                    {isSelected && <Badge variant="brand" size="sm">Active</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {style.description}
                  </p>
                </div>

                {/* Typography Live Preview */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className={`text-base block text-slate-900 dark:text-slate-100 ${style.className}`}>
                    Coding with Shankking94
                  </span>
                  <span className="text-[11px] text-brand font-medium">
                    Sample H2 Section Header
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION D: BUTTON STYLES */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
            <Square className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              D. Button Styles
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize the corner radius and visual weight of action buttons across the site.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BUTTON_STYLES.map((style) => {
            const isSelected = theme.buttonStyle === style.id;
            return (
              <button
                key={style.id}
                onClick={() => {
                  setButtonStyle(style.id);
                  showToast(`Button style changed to ${style.name}`);
                }}
                className={`p-5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-brand bg-brand-light/30 dark:bg-brand-dark-surface/30 ring-2 ring-brand shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {style.name}
                    </span>
                    {isSelected && <Badge variant="brand" size="sm">Active</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {style.description}
                  </p>
                </div>

                {/* Button Sample */}
                <div className="pt-2 flex flex-col gap-2">
                  <Button size="sm" variant="primary" shape={style.id}>
                    Action Button
                  </Button>
                  <Button size="sm" variant="secondary" shape={style.id}>
                    Secondary
                  </Button>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION E: CARD STYLES */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
            <LayoutIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              E. Card Styles
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select elevation, borders, or flat styling for content boxes and article cards.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {CARD_STYLES.map((style) => {
            const isSelected = theme.cardStyle === style.id;
            return (
              <button
                key={style.id}
                onClick={() => {
                  setCardStyle(style.id);
                  showToast(`Card style changed to ${style.name}`);
                }}
                className={`p-5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-brand bg-brand-light/30 dark:bg-brand-dark-surface/30 ring-2 ring-brand shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {style.name}
                    </span>
                    {isSelected && <Badge variant="brand" size="sm">Active</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {style.description}
                  </p>
                </div>

                {/* Card Sample Demonstration */}
                <div className="mt-3">
                  <Card cardStyle={style.id} className="p-4 space-y-1">
                    <div className="text-xs font-semibold text-brand">Sample Card</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Renders with {style.name.toLowerCase()} styling.
                    </div>
                  </Card>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION F: CODE BLOCK STYLES */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              F. Code Block Styles
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose how code solutions and programming snippets are rendered.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {CODE_BLOCK_STYLES.map((style) => {
            const isSelected = theme.codeBlockStyle === style.id;
            return (
              <button
                key={style.id}
                onClick={() => {
                  setCodeBlockStyle(style.id);
                  showToast(`Code block style changed to ${style.name}`);
                }}
                className={`p-5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-brand bg-brand-light/30 dark:bg-brand-dark-surface/30 ring-2 ring-brand shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {style.name}
                    </span>
                    {isSelected && <Badge variant="brand" size="sm">Active</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {style.description}
                  </p>
                </div>

                <div className="mt-2 w-full text-left">
                  <CodeBlock
                    code={`print("Coding with Shankking94")`}
                    language="python"
                    styleVariant={style.id}
                    showLineNumbers={false}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION G: COMPREHENSIVE LIVE PREVIEW */}
      <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-light dark:bg-brand-dark-surface text-brand flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                G. Comprehensive Live Preview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Test and observe your combined customization in real-time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Active Mode: <strong>{theme.isDarkMode ? 'Dark' : 'Light'}</strong>
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDarkMode(!theme.isDarkMode)}
              leftIcon={theme.isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            >
              Toggle {theme.isDarkMode ? 'Light' : 'Dark'}
            </Button>
          </div>
        </div>

        {/* Live Preview Container Card */}
        <Card variant="default" className="p-6 sm:p-8 space-y-6">
          {/* Header Preview */}
          <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="md">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Featured Masterclass</span>
              </Badge>
              <Badge variant="outline" size="md">
                DSA & Algorithms
              </Badge>
              <span className="text-xs text-slate-400 ml-auto">
                Heading: {theme.headingStyle} • Buttons: {theme.buttonStyle} • Cards: {theme.cardStyle}
              </span>
            </div>

            <Heading as="h1" className="text-2xl sm:text-3xl text-slate-900 dark:text-white">
              Two Sum: Optimal Hash Map Strategy in Python & Java
            </Heading>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
              This preview showcases your custom typography, active accent color (<span className="font-semibold text-brand">{activeAccent.name}</span>), button borders, card elevations, and code block styling working harmoniously together.
            </p>
          </div>

          {/* Interactive Button Bar Preview */}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Primary Action
            </Button>
            <Button variant="secondary" size="md" leftIcon={<Sparkles className="w-4 h-4 text-brand" />}>
              AI Generator
            </Button>
            <Button variant="outline" size="md">
              Practice MCQ
            </Button>
            <Button variant="ghost" size="md">
              Save Question
            </Button>
          </div>

          {/* Reusable Content Card Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <Card variant="interactive" className="p-5 space-y-2 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand uppercase tracking-wider">
                  Complexity Analysis
                </span>
                <Badge variant="brand" size="sm">O(n) Time</Badge>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors">
                Hash Table Single-Pass Approach
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                We store each number and its index into a hash map. For each element, we look up its complement in O(1) time.
              </p>
            </Card>

            <Card variant="interactive" className="p-5 space-y-2 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand uppercase tracking-wider">
                  Space Complexity
                </span>
                <Badge variant="brand" size="sm">O(n) Memory</Badge>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand transition-colors">
                Auxiliary Storage Overhead
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                In the worst case, the hash map stores up to n elements where n is the number of items in the array.
              </p>
            </Card>
          </div>

          {/* Code Block Live Preview */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-brand" />
                <span>Code Block Preview ({theme.codeBlockStyle})</span>
              </span>
              <span className="text-[11px] text-slate-400">
                Click Copy to test clipboard
              </span>
            </div>
            <CodeBlock
              code={samplePythonCode}
              language="python"
              filename="two_sum_solution.py"
              showLineNumbers={true}
            />
          </div>
        </Card>
      </section>

      {/* SECTION H: PERSISTENCE & STORAGE FOOTER */}
      <Card variant="subtle" className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
          <div className="text-xs text-slate-600 dark:text-slate-400">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Persistent Local Storage & Future Database Sync
            </p>
            <p className="mt-0.5">
              All chosen themes are saved to your browser’s LocalStorage. When user authentication is added in Module 3, these preferences will seamlessly sync to your Supabase profile.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleReset}
          leftIcon={<RotateCcw className="w-4 h-4" />}
        >
          Reset All Settings
        </Button>
      </Card>
    </div>
  );
};
