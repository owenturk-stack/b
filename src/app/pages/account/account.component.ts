import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UserAccount } from '../../models/user-account.model';

interface PlanOption {
  id: string;
  name: string;
  price: string;
  features: string[];
}

@Component({
  selector: 'app-account',
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.scss']
})
export class AccountComponent implements OnInit {
  currentUser: UserAccount | null = null;
  newsletterSubscribed = false;
  statusMessage = '';
  statusError = false;
  isSavingPlan = false;
  isSavingNewsletter = false;
  confirmingPlan: PlanOption | null = null;
  isAdmin = false;

  readonly plans: PlanOption[] = [
    {
      id: 'starter',
      name: 'Starter Plan',
      price: '€49.99 / mo',
      features: ['5 custom posters/flyers per month', 'Brand kit setup', 'Printable + digital formats', 'Email delivery']
    },
    {
      id: 'growth',
      name: 'Growth Plan',
      price: '€99.99 / mo',
      features: ['Everything in Starter', 'Social media scheduling (3 platforms)', '12 posts per month', 'Monthly feedback form']
    },
    {
      id: 'premium',
      name: 'Premium Plan',
      price: '€199.99 / mo',
      features: ['Everything in Growth', '25 posts per month', 'Priority support', 'Monthly strategy call']
    }
  ];

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    this.isAdmin = this.currentUser.isAdmin;
    this.newsletterSubscribed = this.currentUser.newsletterSubscribed;
  }

  isCurrentPlan(plan: PlanOption): boolean {
    return this.currentUser?.subscriptionPlan === plan.name;
  }

  requestPlanChange(plan: PlanOption): void {
    if (this.isCurrentPlan(plan)) return;
    if (!this.isAdmin) {
      this.statusMessage = 'Only administrators can change subscription plans.';
      this.statusError = true;
      return;
    }
    this.confirmingPlan = plan;
  }

  cancelPlanChange(): void {
    this.confirmingPlan = null;
  }

  confirmPlanChange(): void {
    if (!this.confirmingPlan) return;
    if (!this.isAdmin) {
      this.statusMessage = 'Only administrators can change subscription plans.';
      this.statusError = true;
      this.confirmingPlan = null;
      return;
    }
    const plan = this.confirmingPlan;
    this.confirmingPlan = null;
    this.isSavingPlan = true;
    this.statusMessage = '';

    this.authService.updateSubscription(plan.name).subscribe({
      next: (user) => {
        this.currentUser = user;
        this.isSavingPlan = false;
        this.statusError = false;
        this.statusMessage = `Plan updated to ${plan.name}.`;
      },
      error: (err: string) => {
        this.isSavingPlan = false;
        this.statusError = true;
        this.statusMessage = err || 'Failed to update plan. Please try again.';
      }
    });
  }

  saveNewsletter(): void {
    this.isSavingNewsletter = true;
    this.statusMessage = '';

    this.authService.updateNewsletterPreference(this.newsletterSubscribed).subscribe({
      next: (user) => {
        this.currentUser = user;
        this.isSavingNewsletter = false;
        this.statusError = false;
        this.statusMessage = this.newsletterSubscribed ? 'Newsletter subscription enabled.' : 'Newsletter subscription disabled.';
      },
      error: (err: string) => {
        this.isSavingNewsletter = false;
        this.statusError = true;
        this.statusMessage = err || 'Failed to update newsletter preference.';
      }
    });
  }
}
