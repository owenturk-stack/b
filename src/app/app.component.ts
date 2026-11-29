import { Component } from '@angular/core';
import { LanguageService } from './services/language.service';
import { AuthService } from './services/auth.service';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'Brandlift';

  constructor(private languageService: LanguageService, private authService: AuthService, themeService: ThemeService) {
    this.authService.hydrateSession().subscribe();
    themeService.start();
  }
}