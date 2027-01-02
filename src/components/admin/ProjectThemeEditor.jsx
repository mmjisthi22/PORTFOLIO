import React, { useState } from 'react';
import { ArrowUpRight, Check, ExternalLink, Github, Loader2, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  DEFAULT_PROJECT_THEME_INPUT,
  PROJECT_THEME_PRESETS,
  buildProjectTheme,
  extractProjectThemeFromImage,
  isValidHexColor,
  normalizeHexColor,
  projectThemeToCssVars,
} from '@/utils/projectTheme';

const COLOR_FIELDS = [
  { key: 'primary', label: 'Primary Color', hint: 'Primary CTA buttons, active tabs, and main highlights' },
  { key: 'secondary', label: 'Secondary Color', hint: 'Eyebrow labels, badges, and subtle gradient highlights' },
  { key: 'accent', label: 'Accent Color', hint: 'Links, icons, borders, and interactive focus rings' },
  { key: 'background', label: 'Page Background', hint: 'Scoped backdrop behind the project detail layout' },
  { key: 'surface', label: 'Card Surface', hint: 'Cards, overview panels, and sidebar sections' },
  { key: 'text', label: 'Text Color', hint: 'Headings and body copy inside project cards' },
];

export function ProjectThemeEditor({
  value,
  onChange,
  thumbnailUrl = '',
  projectTitle = 'Project Preview',
  projectCategory = 'Full-Stack Web',
  shortDescription = 'A preview of how your project detail page and theme tokens will appear to visitors.',
}) {
  const [extracting, setExtracting] = useState(false);

  const currentInput = {
    ...DEFAULT_PROJECT_THEME_INPUT,
    ...(value || {}),
  };

  const resolvedTheme = buildProjectTheme(currentInput, { isConfigured: true });
  const previewVars = projectThemeToCssVars(resolvedTheme);

  const updateColor = (key, nextHex) => {
    onChange({
      ...currentInput,
      presetId: 'custom',
      [key]: nextHex,
    });
  };

  const applyPreset = (preset) => {
    onChange({
      presetId: preset.id,
      primary: preset.primary,
      secondary: preset.secondary,
      accent: preset.accent,
      background: preset.background,
      surface: preset.surface,
      text: preset.text,
    });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_PROJECT_THEME_INPUT });
    toast.success('Project theme reset to default palette');
  };

  const handleAutoDetect = async () => {
    if (!thumbnailUrl) {
      toast.error('Upload a project thumbnail first to auto-detect colors.');
      return;
    }
    setExtracting(true);
    try {
      const detected = await extractProjectThemeFromImage(thumbnailUrl);
      onChange({
        presetId: 'auto-thumbnail',
        primary: detected.primary,
        secondary: detected.secondary,
        accent: detected.accent,
        background: detected.background,
        surface: detected.surface,
        text: detected.text,
      });
      toast.success('Extracted theme palette from project thumbnail');
    } catch {
      toast.error('Could not extract colors from this image. Pick a preset or custom colors instead.');
    } finally {
      setExtracting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#14141b] p-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10"
            style={{ backgroundColor: resolvedTheme.primary, color: resolvedTheme.onPrimary }}
          >
            <Palette className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white">Independent Project Theme</h3>
            <p className="text-xs text-zinc-400">
              Saved directly in Appwrite and applied immediately on open with zero flashing. Does not affect global portfolio colors.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoDetect}
            disabled={extracting || !thumbnailUrl}
            title={thumbnailUrl ? 'Sample dominant colors from uploaded thumbnail' : 'Upload a thumbnail first'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#1c1c26] px-3.5 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-[#ff5c00] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {extracting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ff5c00]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#ff5c00]" />
            )}
            <span>Auto-Detect from Thumbnail</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#181820] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>
        </div>
      </div>

      {/* Predefined Color Palettes */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Predefined Palettes
          </p>
          <span className="text-[11px] text-zinc-500">Click any palette to apply, then customize freely</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PROJECT_THEME_PRESETS.map((preset) => {
            const isSelected = currentInput.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`group flex flex-col rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? 'border-[#ff5c00] bg-[#181416] ring-1 ring-[#ff5c00]/40'
                    : 'border-white/[0.08] bg-[#13131a] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center -space-x-1">
                    {[preset.background, preset.surface, preset.primary, preset.secondary, preset.accent].map(
                      (swatch, idx) => (
                        <span
                          key={idx}
                          className="h-5 w-5 rounded-full border border-white/20"
                          style={{ backgroundColor: swatch }}
                        />
                      ),
                    )}
                  </div>
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ff5c00] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs font-semibold text-white">{preset.name}</p>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Color Pickers + Live Preview Split */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* 6 Visual Color Pickers */}
        <div className="space-y-3 xl:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Custom Color Tokens
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {COLOR_FIELDS.map((field) => {
              const hexValue = normalizeHexColor(currentInput[field.key], DEFAULT_PROJECT_THEME_INPUT[field.key]);
              return (
                <div
                  key={field.key}
                  className="rounded-xl border border-white/[0.08] bg-[#13131a] p-3.5"
                >
                  <label
                    htmlFor={`theme-color-${field.key}`}
                    className="block text-xs font-semibold text-zinc-200"
                  >
                    {field.label}
                  </label>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{field.hint}</p>

                  <div className="mt-3 flex items-center gap-2.5">
                    <label className="relative flex h-9 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/15">
                      <span
                        className="h-full w-full"
                        style={{ backgroundColor: hexValue }}
                        aria-hidden="true"
                      />
                      <input
                        id={`theme-color-${field.key}`}
                        type="color"
                        value={hexValue}
                        onChange={(e) => updateColor(field.key, e.target.value)}
                        className="absolute inset-0 cursor-pointer opacity-0"
                        aria-label={`${field.label} color picker`}
                      />
                    </label>

                    <input
                      type="text"
                      value={currentInput[field.key] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        onChange({
                          ...currentInput,
                          presetId: 'custom',
                          [field.key]: val,
                        });
                      }}
                      onBlur={(e) => {
                        if (!isValidHexColor(e.target.value)) {
                          updateColor(field.key, hexValue);
                        } else {
                          updateColor(field.key, normalizeHexColor(e.target.value, hexValue));
                        }
                      }}
                      spellCheck={false}
                      aria-label={`${field.label} hex value`}
                      className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d12] px-2.5 py-2 font-mono text-xs text-white focus:border-[#ff5c00] focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Scoped Theme Preview */}
        <div className="space-y-3 xl:col-span-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Live Project Theme Preview
            </p>
            <span className="rounded-full border border-white/10 bg-[#14141b] px-2.5 py-0.5 font-mono text-[10px] text-zinc-400">
              {resolvedTheme.isLightSurface ? 'Light Surface' : 'Dark Surface'}
            </span>
          </div>

          <div
            data-testid="project-theme-live-preview"
            style={{
              ...previewVars,
              backgroundColor: 'var(--pt-bg)',
              color: 'var(--pt-text)',
            }}
            className="relative overflow-hidden rounded-2xl border border-white/15 p-5 shadow-xl"
          >
            {/* Ambient Top Glow */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-32"
              style={{
                background:
                  'radial-gradient(ellipse 75% 70% at 50% 0%, rgba(var(--pt-primary-rgb), 0.22), transparent 80%)',
              }}
              aria-hidden="true"
            />

            {/* Preview Frame */}
            <div
              className="relative rounded-2xl p-5"
              style={{
                backgroundColor: 'var(--pt-surface)',
                border: '1px solid rgba(var(--pt-accent-rgb), 0.28)',
              }}
            >
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  className="rounded-full px-2.5 py-0.5 font-semibold"
                  style={{
                    backgroundColor: 'rgba(var(--pt-primary-rgb), 0.16)',
                    border: '1px solid rgba(var(--pt-primary-rgb), 0.42)',
                    color: 'var(--pt-secondary)',
                  }}
                >
                  {projectCategory || 'Engineering'}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5"
                  style={{
                    backgroundColor: 'var(--pt-surface-elevated)',
                    border: '1px solid var(--pt-border)',
                    color: 'var(--pt-text-muted)',
                  }}
                >
                  Case Study
                </span>
              </div>

              <h4 className="mt-3 text-xl font-bold tracking-tight" style={{ color: 'var(--pt-text)' }}>
                {projectTitle || 'Untitled Project'}
              </h4>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--pt-text-muted)' }}>
                {shortDescription}
              </p>

              {/* Preview Buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--pt-primary)',
                    color: 'var(--pt-on-primary)',
                  }}
                >
                  <ExternalLink className="h-3 w-3" />
                  Live Demo
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--pt-surface-elevated)',
                    border: '1px solid rgba(var(--pt-accent-rgb), 0.35)',
                    color: 'var(--pt-text)',
                  }}
                >
                  <Github className="h-3 w-3" style={{ color: 'var(--pt-accent)' }} />
                  Repository
                </span>
              </div>

              {/* Preview Mini Surface + Tech Chips */}
              <div
                className="mt-4 rounded-xl p-3.5"
                style={{
                  backgroundColor: 'rgba(var(--pt-accent-rgb), 0.08)',
                  border: '1px solid rgba(var(--pt-accent-rgb), 0.28)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--pt-secondary)' }}
                  >
                    Architecture Highlights
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" style={{ color: 'var(--pt-accent)' }} />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {['React', 'Appwrite', 'Tailwind'].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-lg px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--pt-surface)',
                        border: '1px solid rgba(var(--pt-accent-rgb), 0.3)',
                        color: 'var(--pt-text)',
                      }}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
