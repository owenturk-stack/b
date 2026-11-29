import { Component } from '@angular/core';
import { LanguageService } from '../../services/language.service';

@Component({
  selector: 'app-language-switcher',
  template: `<div class="relative"><button (click)="toggleDropdown()" type="button" class="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-brand-accent hover:text-white"><span class="text-xs uppercase tracking-[0.2em]">{{ currentLanguage$ | async }}</span><span class="text-xs">▼</span></button><div *ngIf="isOpen" class="absolute right-0 mt-2 w-32 rounded-lg border border-white/10 bg-brand-950/95 backdrop-blur-xl shadow-lg z-50"><button *ngFor="let lang of languages" type="button" (click)="switchLanguage(lang.code)" class="block w-full px-4 py-2 text-left text-sm text-slate-300 transition hover:bg-white/10 hover:text-white first:rounded-t-lg last:rounded-b-lg" [ngClass]="{'bg-brand-accent/20': (currentLanguage$ | async) === lang.code}">{{ lang.name }}</button></div></div>`,
  styleUrls: ['./language-switcher.component.scss']
})
export class LanguageSwitcherComponent {
  languages: { code: string; name: string }[] = [];
  currentLanguage$ = this.languageService.currentLanguage$;
  isOpen = false;

  constructor(private languageService: LanguageService) {
    this.languages = this.languageService.getLanguages();
  }

  switchLanguage(lang: string): void {
    this.languageService.setLanguage(lang);
    this.isOpen = false;
  }

  toggleDropdown(): void {
    this.isOpen = !this.isOpen;
  }

  closeDropdown(): void {
    this.isOpen = false;
  }
}
