import React, { useState, useEffect } from 'react';
import { Palette, Sun, Moon, Check, RotateCcw, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';

export const SettingsPage: React.FC = () => {
  const [isDark, setIsDark] = useState(false);
  const [selectedColor, setSelectedColor] = useState('orange');

  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    setIsDark(isDarkMode);
    const savedColor = localStorage.getItem('shankking_accent') || 'orange';
    setSelectedColor(savedColor);
  }, []);

  const handleThemeChange = (dark: boolean) => {
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('shankking_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('shankking_theme', 'light');
    }
  };

  const colorPresets = [
    { id: 'orange', name: 'Orange (Default Brand)', hex: '#F97316', bgClass: 'bg-orange-500' },
    { id: 'yellow', name: 'Yellow', hex: '#EAB308', bgClass: 'bg-yellow-500' },
    { id: 'pink', name: 'Pink', hex: '#EC4899', bgClass: 'bg-pink-500' },
    { id: 'red', name: 'Red', hex: '#EF4444', bgClass: 'bg-red-500' },
    { id: 'blue', name: 'Blue', hex: '#3B82F6', bgClass: 'bg-blue-500' },
    { id: 'green', name: 'Green', hex: '#10B981', bgClass: 'bg-emerald-500' },
    { id: 'purple', name: 'Purple', hex: '#8B5CF6', bgClass: 'bg-purple-500' },
  ];

  const handleSelectColor = (id: string) => {
    setSelectedColor(id);
    localStorage.setItem('shankking_accent', id);
    // In Module 1, Orange is default. In Module 2, full dynamic variable engine will apply the presets live.
  };

  const handleReset = () => {
    handleThemeChange(false);
    setSelectedColor('orange');
    localStorage.setItem('shankking_accent', 'orange');
    localStorage.setItem('shankking_theme', 'light');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-6">
      <div className="space-y-1">
        <Badge variant="brand" size="md">Customization</Badge>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Appearance & Themes
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Personalize your reading environment and visual styles. Default brand color is Orange (#F97316).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mode Selector */}
        <Card variant="default" className="p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-white">
            <Sun className="w-5 h-5 text-amber-500" />
            <span>Theme Mode</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Switch between crisp light mode and eye-friendly dark mode. Preferences persist in your browser.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => handleThemeChange(false)}
              className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border text-sm font-semibold transition-all ${
                !isDark
                  ? 'border-brand bg-orange-50/50 dark:bg-orange-950/20 text-brand ring-2 ring-brand/20'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Light Mode</span>
            </button>
            <button
              onClick={() => handleThemeChange(true)}
              className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border text-sm font-semibold transition-all ${
                isDark
                  ? 'border-brand bg-orange-50/50 dark:bg-orange-950/20 text-brand ring-2 ring-brand/20'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <Moon className="w-4 h-4 text-slate-400" />
              <span>Dark Mode</span>
            </button>
          </div>
        </Card>

        {/* Accent Color Palette */}
        <Card variant="default" className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-white">
              <Palette className="w-5 h-5 text-brand" />
              <span>Primary Accent Color</span>
            </div>
            <Badge variant="brand" size="sm">Default: Orange</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select an accent color. (Full real-time CSS variable binding is expanded in Module 2).
          </p>
          <div className="grid grid-cols-4 gap-2.5 pt-2">
            {colorPresets.map((color) => (
              <button
                key={color.id}
                onClick={() => handleSelectColor(color.id)}
                className={`relative flex flex-col items-center gap-1.5 p-2 rounded-lg border text-xs font-medium transition-all ${
                  selectedColor === color.id
                    ? 'border-brand bg-slate-100 dark:bg-slate-800 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span className={`w-5 h-5 rounded-full ${color.bgClass} flex items-center justify-center text-white`}>
                  {selectedColor === color.id && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span className="truncate max-w-[65px] text-[11px] text-slate-700 dark:text-slate-300">
                  {color.name.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Reset & Free Tier Notice */}
      <Card variant="subtle" className="p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
          <div className="text-xs text-slate-600 dark:text-slate-400">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Free-Tier User Settings
            </p>
            <p>Guest preferences are safely kept in your browser. Registered accounts sync directly with Supabase.</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleReset} leftIcon={<RotateCcw className="w-4 h-4" />}>
          Reset to Default
        </Button>
      </Card>
    </div>
  );
};
