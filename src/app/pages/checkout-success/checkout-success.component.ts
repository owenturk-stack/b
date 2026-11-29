import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CheckoutSessionDetails } from '../../models/checkout.model';
import { CheckoutService } from '../../services/checkout.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-checkout-success',
  templateUrl: './checkout-success.component.html',
  styleUrls: ['./checkout-success.component.scss']
})
export class CheckoutSuccessComponent implements OnInit, OnDestroy {
  session: CheckoutSessionDetails | null = null;
  isLoading = true;
  errorMessage = '';
  isSimulating = false;
  private sessionId = '';
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private purchaseTracked = false;

  constructor(
    private route: ActivatedRoute,
    private checkoutService: CheckoutService,
    private analyticsService: AnalyticsService
  ) {}

  ngOnInit(): void {
    const sessionId = this.route.snapshot.queryParamMap.get('session_id') || '';
    this.sessionId = sessionId;

    if (!sessionId) {
      this.errorMessage = 'Checkout session id is missing.';
      this.isLoading = false;
      return;
    }

    this.loadSession();
    this.refreshTimer = setInterval(() => this.loadSession(false), 4000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  get statusLabel(): string {
    const status = this.session?.status || '';

    if (status === 'paid') {
      return 'Paid';
    }

    if (status === 'payment_failed') {
      return 'Payment failed';
    }

    if (status === 'expired') {
      return 'Expired';
    }

    return 'Pending';
  }

  get statusClass(): string {
    const status = this.session?.status || '';

    if (status === 'paid') {
      return 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100';
    }

    if (status === 'payment_failed') {
      return 'border-red-400/40 bg-red-500/10 text-red-100';
    }

    if (status === 'expired') {
      return 'border-amber-400/40 bg-amber-500/10 text-amber-100';
    }

    return 'border-sky-400/40 bg-sky-500/10 text-sky-100';
  }

  simulatePaymentSuccess(): void {
    if (!this.sessionId) {
      return;
    }

    this.errorMessage = '';
    this.isSimulating = true;

    this.checkoutService.simulateWebhook(this.sessionId, { eventType: 'checkout.session.completed' }).subscribe({
      next: (response) => {
        this.session = response.session;
        this.isSimulating = false;
      },
      error: (message: string) => {
        this.errorMessage = message;
        this.isSimulating = false;
      }
    });
  }

  private loadSession(setLoading = true): void {
    if (!this.sessionId) {
      return;
    }

    if (setLoading) {
      this.isLoading = true;
    }

    this.checkoutService.getSession(this.sessionId).subscribe({
      next: (response) => {
        this.session = response.session;
        if (response.session.status === 'paid' && !this.purchaseTracked) {
          this.purchaseTracked = true;
          this.analyticsService.trackConversion('purchase');
        }
        this.isLoading = false;
      },
      error: (message: string) => {
        this.errorMessage = message;
        this.isLoading = false;
      }
    });
  }
}
