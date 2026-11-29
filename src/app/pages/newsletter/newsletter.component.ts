import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { UserAccount } from '../../models/user-account.model';

@Component({
  selector: 'app-newsletter',
  templateUrl: './newsletter.component.html',
  styleUrls: ['./newsletter.component.scss']
})
export class NewsletterComponent implements OnInit {
  currentUser: UserAccount | null = null;
  newsletterSubscribed = false;
  statusMessage = '';
  isSaving = false;

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    if (this.currentUser) {
      this.newsletterSubscribed = this.currentUser.newsletterSubscribed;
    }
  }

  savePreference(): void {
    this.isSaving = true;
    this.statusMessage = '';

    this.authService.updateNewsletterPreference(this.newsletterSubscribed).subscribe({
      next: (user) => {
        this.currentUser = user;
        this.statusMessage = 'Your newsletter preference has been updated.';
        this.isSaving = false;
      },
      error: (message: string) => {
        this.statusMessage = message;
        this.isSaving = false;
      }
    });
  }
}
