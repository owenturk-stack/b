import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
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
import { SalesComponent } from './pages/sales/sales.component';
import { PricingComponent } from './pages/pricing/pricing.component';
import { ShowcaseComponent } from './pages/showcase/showcase.component';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';

const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'services', component: ServicesComponent },
  { path: 'about', component: AboutComponent },
  { path: 'our-work', component: PortfolioComponent },
  { path: 'portfolio', component: PortfolioComponent },
  { path: 'showcase', component: ShowcaseComponent },
  { path: 'insights', component: InsightsComponent },
  { path: 'contact', component: ContactComponent },
  { path: 'privacy', component: PrivacyComponent },
  { path: 'sales', component: SalesComponent },
  { path: 'pricing', component: PricingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'checkout', component: CheckoutComponent, canActivate: [AuthGuard] },
  { path: 'checkout/success', component: CheckoutSuccessComponent, canActivate: [AuthGuard] },
  { path: 'checkout/cancel', component: CheckoutCancelComponent, canActivate: [AuthGuard] },
  { path: 'subscription', component: SubscriptionComponent, canActivate: [AuthGuard] },
  { path: 'newsletter', component: NewsletterComponent, canActivate: [AuthGuard] },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [AdminGuard] },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { anchorScrolling: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }