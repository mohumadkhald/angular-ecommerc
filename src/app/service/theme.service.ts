import { Injectable } from '@angular/core';

export type ThemeMode = 'light' | 'dark';
export type ThemePalette = 'default' | 'blue' | 'orange' | 'red' | 'green' | 'custom';
export type ThemeGradientColorCount = 2 | 3 | 4;
export type ThemeGradientDirection = 'diagonal' | 'horizontal' | 'reverseHorizontal' | 'vertical' | 'center';

export interface ThemeGradientTargets {
  hero: boolean;
  sections: boolean;
  buttons: boolean;
  cards: boolean;
  sidebar: boolean;
  page: boolean;
}

const DEFAULT_GRADIENT_TARGETS: ThemeGradientTargets = {
  hero: true,
  sections: false,
  buttons: false,
  cards: false,
  sidebar: false,
  page: false,
};

const PALETTE_COLORS: Record<Exclude<ThemePalette, 'custom'>, string> = {
  default: '#176b78',
  blue: '#2563eb',
  orange: '#ea580c',
  red: '#dc2626',
  green: '#16a34a',
};

type PaletteGradientStops = readonly [string, string, string];

const PALETTE_GRADIENT_STOPS: Record<Exclude<ThemePalette, 'custom'>, PaletteGradientStops> = {
  default: ['#102a43', '#145c78', '#1b7a82'],
  blue: ['#172554', '#1d4ed8', '#38bdf8'],
  orange: ['#7c2d12', '#ea580c', '#fbbf24'],
  red: ['#450a0a', '#b91c1c', '#fb7185'],
  green: ['#052e16', '#15803d', '#4ade80'],
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storageKey = 'ecommerceThemePreferences';
  mode: ThemeMode = 'light';
  palette: ThemePalette = 'default';
  customColor = PALETTE_COLORS.default;
  gradientEnabled = true;
  gradientColorCount: ThemeGradientColorCount = 3;
  gradientDirection: ThemeGradientDirection = 'diagonal';
  gradientTargets: ThemeGradientTargets = { ...DEFAULT_GRADIENT_TARGETS };

  get accentColor(): string {
    return this.palette === 'custom' ? this.customColor : PALETTE_COLORS[this.palette];
  }

  get gradient(): string {
    if (!this.gradientEnabled) return this.accentColor;

    const stops = this.palette === 'custom'
      ? [
        'color-mix(in srgb, var(--theme-accent) 42%, #102a43)',
        this.customColor,
        'color-mix(in srgb, var(--theme-accent) 45%, var(--theme-surface))',
      ]
      : PALETTE_GRADIENT_STOPS[this.palette];

    let gradientStops: string[];
    if (this.gradientColorCount === 2) {
      gradientStops = [`${stops[0]} 0%`, `${stops[2]} 100%`];
    } else if (this.gradientColorCount === 4) {
      gradientStops = [
        `${stops[0]} 0%`,
        `color-mix(in srgb, ${stops[0]} 50%, ${stops[1]}) 29%`,
        `${stops[1]} 58%`,
        `${stops[2]} 100%`,
      ];
    } else {
      gradientStops = [`${stops[0]} 0%`, `${stops[1]} 58%`, `${stops[2]} 100%`];
    }

    if (this.gradientDirection === 'center') {
      return `radial-gradient(circle at center, ${gradientStops.join(', ')})`;
    }

    const angles: Record<Exclude<ThemeGradientDirection, 'center'>, string> = {
      diagonal: '120deg',
      horizontal: '90deg',
      reverseHorizontal: '270deg',
      vertical: '180deg',
    };
    return `linear-gradient(${angles[this.gradientDirection]}, ${gradientStops.join(', ')})`;
  }

  get accentContrast(): string {
    return this.getContrastColor(this.accentColor);
  }

  initialize(): void {
    try {
      const savedTheme = localStorage.getItem(this.storageKey);
      const legacySettings = localStorage.getItem('adminDashboardPreferences');
      const preferences = savedTheme
        ? JSON.parse(savedTheme)
        : legacySettings
          ? JSON.parse(legacySettings)
          : {};

      this.mode = preferences.mode === 'dark' ? 'dark' : 'light';
      this.palette = this.isPalette(preferences.palette) ? preferences.palette : 'default';
      this.customColor = this.normalizeColor(preferences.customColor, PALETTE_COLORS.default);
      this.gradientEnabled = preferences.gradientEnabled !== false;
      this.gradientColorCount = this.normalizeGradientColorCount(preferences.gradientColorCount);
      this.gradientDirection = this.normalizeGradientDirection(preferences.gradientDirection);
      this.gradientTargets = this.normalizeGradientTargets(preferences.gradientTargets);
    } catch {
      this.mode = 'light';
      this.palette = 'default';
      this.customColor = PALETTE_COLORS.default;
      this.gradientEnabled = true;
      this.gradientColorCount = 3;
      this.gradientDirection = 'diagonal';
      this.gradientTargets = { ...DEFAULT_GRADIENT_TARGETS };
    }

  }

  setTheme(
    mode: ThemeMode,
    palette: ThemePalette,
    customColor = this.customColor,
    gradientEnabled = this.gradientEnabled,
    gradientColorCount = this.gradientColorCount,
    gradientDirection = this.gradientDirection,
    gradientTargets: ThemeGradientTargets = this.gradientTargets,
  ): void {
    this.mode = mode === 'dark' ? 'dark' : 'light';
    this.palette = this.isPalette(palette) ? palette : 'default';
    this.customColor = this.normalizeColor(customColor, this.customColor);
    this.gradientEnabled = gradientEnabled === true;
    this.gradientColorCount = this.normalizeGradientColorCount(gradientColorCount);
    this.gradientDirection = this.normalizeGradientDirection(gradientDirection);
    this.gradientTargets = this.normalizeGradientTargets(gradientTargets);
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        mode: this.mode,
        palette: this.palette,
        customColor: this.customColor,
        gradientEnabled: this.gradientEnabled,
        gradientColorCount: this.gradientColorCount,
        gradientDirection: this.gradientDirection,
        gradientTargets: this.gradientTargets,
      }));
    } catch {
      // The selected theme remains applied for this session if storage is unavailable.
    }
  }


  private isPalette(value: unknown): value is ThemePalette {
    return ['default', 'blue', 'orange', 'red', 'green', 'custom'].includes(String(value));
  }

  private normalizeColor(value: unknown, fallback: string): string {
    return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
  }

  private normalizeGradientColorCount(value: unknown): ThemeGradientColorCount {
    const colorCount = Number(value);
    return [2, 3, 4].includes(colorCount) ? colorCount as ThemeGradientColorCount : 3;
  }

  private normalizeGradientDirection(value: unknown): ThemeGradientDirection {
    const directions: ThemeGradientDirection[] = ['diagonal', 'horizontal', 'reverseHorizontal', 'vertical', 'center'];
    return directions.includes(value as ThemeGradientDirection) ? value as ThemeGradientDirection : 'diagonal';
  }

  private normalizeGradientTargets(value: unknown): ThemeGradientTargets {
    const targets = value && typeof value === 'object' ? value as Partial<ThemeGradientTargets> : {};
    return {
      hero: typeof targets.hero === 'boolean' ? targets.hero : DEFAULT_GRADIENT_TARGETS.hero,
      sections: typeof targets.sections === 'boolean' ? targets.sections : DEFAULT_GRADIENT_TARGETS.sections,
      buttons: typeof targets.buttons === 'boolean' ? targets.buttons : DEFAULT_GRADIENT_TARGETS.buttons,
      cards: typeof targets.cards === 'boolean' ? targets.cards : DEFAULT_GRADIENT_TARGETS.cards,
      sidebar: typeof targets.sidebar === 'boolean' ? targets.sidebar : DEFAULT_GRADIENT_TARGETS.sidebar,
      page: typeof targets.page === 'boolean' ? targets.page : DEFAULT_GRADIENT_TARGETS.page,
    };
  }

  private getContrastColor(hex: string): string {
    const channels = hex.slice(1).match(/[\da-f]{2}/gi)?.map(channel => parseInt(channel, 16)) ?? [23, 107, 120];
    const luminance = (0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]) / 255;
    return luminance > 0.58 ? '#172b4d' : '#ffffff';
  }
}