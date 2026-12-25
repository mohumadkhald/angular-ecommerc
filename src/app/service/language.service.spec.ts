import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { LanguageService } from './language.service';

describe('LanguageService', () => {
  let service: LanguageService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('app_language', 'en');
    localStorage.setItem('admin_app_language', 'ar');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LanguageService);
    httpTestingController = TestBed.inject(HttpTestingController);
    const translations = { dashboard: { lightMode: 'Light mode', darkMode: 'Dark mode' } };
    httpTestingController.expectOne('/assets/i18n/en.json').flush(translations);
    httpTestingController.expectOne('/assets/i18n/ar.json').flush(translations);
  });

  afterEach(() => {
    httpTestingController.verify();
    localStorage.removeItem('app_language');
    localStorage.removeItem('admin_app_language');
    document.documentElement.removeAttribute('dir');
    document.documentElement.removeAttribute('lang');
  });

  it('keeps the dashboard language independent from the store language', () => {
    expect(service.currentLanguage).toBe('en');

    service.setDashboardContext(true);
    expect(service.currentLanguage).toBe('ar');
    expect(service.isRTL).toBeTrue();
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');

    service.setLanguage('en');
    expect(localStorage.getItem('admin_app_language')).toBe('en');
    expect(localStorage.getItem('app_language')).toBe('en');

    service.setDashboardContext(false);
    expect(service.currentLanguage).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
  });
});