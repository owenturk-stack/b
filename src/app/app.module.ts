import { NgModule } from '@angular/core';
import { HttpClientModule, HttpClient, HTTP_INTERCEPTORS } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';
import { LanguageSwitcherComponent } from './components/language-switcher/language-switcher.component';
import { HomeComponent } from './pages/home/home.component';
import { ServicesComponent } from './pages/services/services.component';
import { AboutComponent } from './pages/about/about.component';
import { PortfolioComponent } from './pages/portfolio/portfolio.component';
import { InsightsComponent } from './pages/insights/insights.component';
import { ContactComponent } from './pages/contact/contact.component';
import { LoginComponent } from './pages/login/login.component';
import { SignupComponent } from './pages/signup/signup.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { NewsletterComponent } from './pages/newsletter/newsletter.component';
import { PrivacyComponent } from './pages/privacy/privacy.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { CheckoutSuccessComponent } from './pages/checkout-success/checkout-success.component';
import { CheckoutCancelComponent } from './pages/checkout-cancel/checkout-cancel.component';
import { ButtonComponent } from './components/shared/button/button.component';
import { TranslatePipe } from './pipes/translate.pipe';
import { AuthTokenInterceptor } from './interceptors/auth-token.interceptor';
import { CookieBannerComponent } from './components/cookie-banner/cookie-banner.component';
import { ChatBotComponent } from './components/chat-bot/chat-bot.component';
import { CrmDashboardComponent } from './pages/admin-dashboard/crm-dashboard/crm-dashboard.component';
import { SalesComponent } from './pages/sales/sales.component';
import { PricingComponent } from './pages/pricing/pricing.component';
import { ShowcaseComponent } from './pages/showcase/showcase.component';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    FooterComponent,
    LanguageSwitcherComponent,
    HomeComponent,
    ServicesComponent,
    AboutComponent,
    PortfolioComponent,
    InsightsComponent,
    ContactComponent,
    LoginComponent,
    SignupComponent,
    SubscriptionComponent,
    NewsletterComponent,
    PrivacyComponent,
    CheckoutComponent,
    CheckoutSuccessComponent,
    CheckoutCancelComponent,
    AdminDashboardComponent,
    CrmDashboardComponent,
    ButtonComponent,
    TranslatePipe,
    CookieBannerComponent,
    ChatBotComponent,
    SalesComponent,
    PricingComponent,
    ShowcaseComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    FormsModule,
    HttpClientModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthTokenInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }