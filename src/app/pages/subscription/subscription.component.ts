import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { UserAccount } from '../../models/user-account.model';

@Component({
  selector: 'app-subscription',
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.scss']
})
export class SubscriptionComponent implements OnInit {
  currentUser: UserAccount | null = null;
  selectedPlan = 'No subscription yet';
  statusMessage = '';
  isSaving = false;

  readonly plans = [
    'No subscription yet',
    'Bronze PR Package',
    'Silver PR and Social Package',
    'Premium Social Media Management'
  ];

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    if (this.currentUser) {
      this.selectedPlan = this.currentUser.subscriptionPlan;
    }
  }

  get isAdmin(): boolean {
    return !!this.currentUser?.isAdmin;
  }

  saveSubscription(): void {
    if (!this.isAdmin) {
      this.statusMessage = 'Only admin accounts can adjust subscriptions manually. Use checkout to change your plan.';
      return;
    }

    this.isSaving = true;
    this.statusMessage = '';

    this.authService.updateSubscription(this.selectedPlan).subscribe({
      next: (user) => {
        this.currentUser = user;
        this.statusMessage = 'Your subscription package has been updated.';
        this.isSaving = false;
      },
      error: (message: string) => {
        this.statusMessage = message;
        this.isSaving = false;
      }
    });
  }
}
