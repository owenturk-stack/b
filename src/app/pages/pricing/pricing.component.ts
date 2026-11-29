import { Component, OnInit } from '@angular/core';
import { CheckoutPlan } from '../../models/checkout.model';
import { CheckoutService } from '../../services/checkout.service';

@Component({
  selector: 'app-pricing',
  templateUrl: './pricing.component.html',
  styleUrls: ['./pricing.component.scss']
})
export class PricingComponent implements OnInit {
  plans: CheckoutPlan[] = [];
  isLoading = true;
  errorMessage = '';

  constructor(private checkoutService: CheckoutService) {}

  ngOnInit(): void {
    this.checkoutService.getPlans().subscribe({
      next: (response) => {
        this.plans = response.plans;
        this.isLoading = false;
      },
      error: (message: string) => {
        this.errorMessage = message;
        this.isLoading = false;
      }
    });
  }
}
