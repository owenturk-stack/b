import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LanguageService {
  private currentLanguage = new BehaviorSubject<string>('en');
  public currentLanguage$ = this.currentLanguage.asObservable();

  private supportedLanguages = ['en', 'fr', 'nl'];
  private languageNames: { [key: string]: string } = {
    en: 'English',
    fr: 'Français',
    nl: 'Nederlands'
  };

  private translations: { [key: string]: any } = {};
  private translationsLoaded: { [key: string]: boolean } = {};

  constructor(private http: HttpClient) {
    this.initializeLanguage();
  }

  private initializeLanguage(): void {
    const savedLanguage = this.getSavedLanguage();
    this.setLanguage(savedLanguage);
  }

  private getSavedLanguage(): string {
    const saved = localStorage.getItem('brandlift-language');
    return saved && this.supportedLanguages.includes(saved) ? saved : 'en';
  }

  setLanguage(lang: string): void {
    if (this.supportedLanguages.includes(lang)) {
      this.currentLanguage.next(lang);
      localStorage.setItem('brandlift-language', lang);
      
      // Load translations if not already loaded
      if (!this.translationsLoaded[lang]) {
        this.loadTranslations(lang);
      }
    }
  }

  private loadTranslations(lang: string): void {
    this.http.get(`./assets/i18n/${lang}.json`).subscribe(
      (translations: any) => {
        this.translations[lang] = translations;
        this.translationsLoaded[lang] = true;
      },
      (error) => {
        console.error(`Failed to load translations for language: ${lang}`, error);
      }
    );
  }

  getCurrentLanguage(): string {
    return this.currentLanguage.value;
  }

  getLanguages(): { code: string; name: string }[] {
    return this.supportedLanguages.map(code => ({
      code,
      name: this.languageNames[code]
    }));
  }

  getLanguageName(code: string): string {
    return this.languageNames[code] || code;
  }

  translate(key: string): string {
    const lang = this.currentLanguage.value;
    const keys = key.split('.');
    let translation: any = this.translations[lang];

    if (!translation) {
      return key; // Return key if language not loaded
    }

    for (const k of keys) {
      if (translation && typeof translation === 'object' && k in translation) {
        translation = translation[k];
      } else {
        return key; // Return key if translation not found
      }
    }

    return typeof translation === 'string' ? translation : key;
  }

  getTranslation(key: string): Observable<string> {
    return new Observable(observer => {
      this.currentLanguage$.subscribe(() => {
        observer.next(this.translate(key));
      });
    });
  }
}
