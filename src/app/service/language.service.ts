import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

export type SupportedLanguage = 'en' | 'ar';

export interface Translation {
  [key: string]: string | Translation;
}

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private languages: SupportedLanguage[] = ['en', 'ar'];
  private currentLang: SupportedLanguage = 'en';
  private dashboardLang: SupportedLanguage = 'en';
  private translations: Record<SupportedLanguage, Translation> = {
    en: {},
    ar: {},
  };
  private readonly STORAGE_KEY = 'app_language';
  private readonly DASHBOARD_STORAGE_KEY = 'admin_app_language';
  private dashboardContext = false;

  constructor(private http: HttpClient) {
    this.currentLang = this.readSavedLanguage(this.STORAGE_KEY);
    this.dashboardLang = this.readSavedLanguage(this.DASHBOARD_STORAGE_KEY);
    this.applyDirection();
    this.loadTranslations('en').subscribe();
    this.loadTranslations('ar').subscribe();
  }

  get currentLanguage(): SupportedLanguage {
    return this.dashboardContext ? this.dashboardLang : this.currentLang;
  }

  get isRTL(): boolean {
    return this.currentLanguage === 'ar';
  }

  get availableLanguages(): SupportedLanguage[] {
    return this.languages;
  }

  setLanguage(lang: SupportedLanguage): void {
    const dashboardContext = this.dashboardContext;
    const updateLanguage = () => {
      if (dashboardContext) {
        this.dashboardLang = lang;
        localStorage.setItem(this.DASHBOARD_STORAGE_KEY, lang);
      } else {
        this.currentLang = lang;
        localStorage.setItem(this.STORAGE_KEY, lang);
      }
      if (this.dashboardContext === dashboardContext) {
        this.applyDirection();
      }
    };

    if (this.translations[lang] && Object.keys(this.translations[lang]).length > 0) {
      updateLanguage();
    } else {
      this.loadTranslations(lang).subscribe(updateLanguage);
    }
  }

  setDashboardContext(isDashboard: boolean): void {
    if (this.dashboardContext === isDashboard) return;
    this.dashboardContext = isDashboard;
    this.applyDirection();
  }

  t(key: string): string {
    const keys = key.split('.');
    let value: any = this.translations[this.currentLanguage];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to English
        value = this.translations['en'];
        for (const fk of keys) {
          if (value && typeof value === 'object' && fk in value) {
            value = value[fk];
          } else {
            return key;
          }
        }
        return typeof value === 'string' ? value : key;
      }
    }

    return typeof value === 'string' ? value : key;
  }

  tWithParams(key: string, params: Record<string, string>): string {
    let text = this.t(key);
    for (const [param, value] of Object.entries(params)) {
      text = text.replace(`{{${param}}}`, value);
    }
    return text;
  }

  private loadTranslations(lang: SupportedLanguage): Observable<Translation> {
    if (this.translations[lang] && Object.keys(this.translations[lang]).length > 0) {
      return of(this.translations[lang]);
    }

    return this.http.get<Translation>(`/assets/i18n/${lang}.json`).pipe(
      tap((data) => {
        this.translations[lang] = data;
      }),
      catchError(() => {
        console.warn(`Failed to load translations for ${lang}, using empty object`);
        return of({});
      })
    );
  }

  private applyDirection(): void {
    const dir = this.currentLanguage === 'ar' ? 'rtl' : 'ltr';
    const lang = this.currentLanguage;
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
  }

  private readSavedLanguage(key: string): SupportedLanguage {
    const saved = localStorage.getItem(key);
    return saved === 'ar' || saved === 'en' ? saved : 'en';
  }
}
