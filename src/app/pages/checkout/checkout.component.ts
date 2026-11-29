import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CheckoutPlan, CreateCheckoutSessionPayload } from '../../models/checkout.model';
import { CheckoutService } from '../../services/checkout.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {
  plans: CheckoutPlan[] = [];
  selectedPlanId = '';
  isLoadingPlans = true;
  isSubmitting = false;
  errorMessage = '';

  form: CreateCheckoutSessionPayload = {
    planId: '',
    customerName: '',
    customerEmail: '',
    businessName: '',
    newsletterSubscribed: false
  };

  acceptedTerms = false;

  constructor(
    private checkoutService: CheckoutService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private analyticsService: AnalyticsService
  ) {}

  ngOnInit(): void {
    const currentUser = this.authService.getCurrentUser();

    if (!currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    this.form.customerName = currentUser.name;
    this.form.customerEmail = currentUser.email;
    this.form.newsletterSubscribed = currentUser.newsletterSubscribed;

    this.checkoutService.getPlans().subscribe({
      next: (response) => {
        this.plans = response.plans;
        const routePlanId = this.route.snapshot.queryParamMap.get('planId') || '';
        const initialPlan = this.plans.find((plan) => plan.id === routePlanId) || this.plans[0];

        if (initialPlan) {
          this.selectedPlanId = initialPlan.id;
          this.form.planId = initialPlan.id;
        }

        this.isLoadingPlans = false;
      },
      error: (message: string) => {
        this.errorMessage = message;
        this.isLoadingPlans = false;
      }
    });
  }

  get selectedPlan(): CheckoutPlan | undefined {
    return this.plans.find((plan) => plan.id === this.selectedPlanId);
  }

  selectPlan(planId: string): void {
    this.selectedPlanId = planId;
    this.form.planId = planId;
  }

  isPlanSelected(planId: string): boolean {
    return this.selectedPlanId === planId;
  }

  submitCheckout(): void {
    this.errorMessage = '';

    if (!this.selectedPlanId) {
      this.errorMessage = 'Please select a plan.';
      return;
    }

    if (!this.acceptedTerms) {
      this.errorMessage = 'Please accept the trial and subscription terms to continue.';
      return;
    }

    this.form.planId = this.selectedPlanId;
    this.isSubmitting = true;

    this.checkoutService.createSession(this.form).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.analyticsService.trackConversion('begin_checkout');
        this.router.navigate(['/checkout/success'], {
          queryParams: {
            session_id: response.session.id
          }
        });
      },
      error: (message: string) => {
        if (message === 'Authentication required.') {
          this.router.navigate(['/login']);
          return;
        }

        this.errorMessage = message;
        this.isSubmitting = false;
      }
    });
  }
}
