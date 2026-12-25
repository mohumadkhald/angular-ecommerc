import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    localStorage.removeItem('ecommerceThemePreferences');
    localStorage.removeItem('adminDashboardPreferences');
    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);
  });

  afterEach(() => {
    localStorage.removeItem('ecommerceThemePreferences');
    localStorage.removeItem('adminDashboardPreferences');
  });

  it('keeps a selected dashboard theme off the global document', () => {
    service.setTheme('dark', 'custom', '#c026d3');

    expect(service.mode).toBe('dark');
    expect(service.accentColor).toBe('#c026d3');
    expect(document.documentElement.dataset['themeMode']).toBeUndefined();
    expect(document.documentElement.style.getPropertyValue('--theme-accent')).toBe('');
  });

  it('persists and restores the chosen mode and color', () => {
    service.setTheme('dark', 'custom', '#0ea5e9');
    service.initialize();

    expect(service.mode).toBe('dark');
    expect(service.palette).toBe('custom');
    expect(service.customColor).toBe('#0ea5e9');
  });

  it('lets the dashboard disable gradients and choose the number of gradient colors', () => {
    service.setTheme('light', 'blue', '#176b78', true, 2);
    expect(service.gradient).toBe('linear-gradient(120deg, #172554 0%, #38bdf8 100%)');

    service.setTheme('light', 'blue', '#176b78', true, 4);
    expect(service.gradient).toContain('color-mix');

    service.setTheme('light', 'blue', '#176b78', false, 4);
    expect(service.gradient).toBe('#2563eb');
    service.initialize();

    expect(service.gradientEnabled).toBeFalse();
    expect(service.gradientColorCount).toBe(4);
    expect(service.gradient).toBe('#2563eb');
  });

  it('persists gradient direction and selected dashboard surfaces', () => {
    const targets = { hero: false, sections: true, buttons: true, cards: false, sidebar: true, page: false };
    service.setTheme('light', 'blue', '#176b78', true, 3, 'center', targets);

    expect(service.gradient).toContain('radial-gradient(circle at center');
    service.initialize();

    expect(service.gradientDirection).toBe('center');
    expect(service.gradientTargets).toEqual(targets);
    expect(service.gradient).toContain('radial-gradient(circle at center');
  });

  it('migrates existing dashboard appearance preferences', () => {
    localStorage.setItem('adminDashboardPreferences', JSON.stringify({ mode: 'dark', palette: 'orange' }));

    service.initialize();

    expect(service.mode).toBe('dark');
    expect(service.palette).toBe('orange');
    expect(service.accentColor).toBe('#ea580c');
  });
});