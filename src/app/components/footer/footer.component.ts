import { Component, EventEmitter, Output } from '@angular/core';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  @Output() manageCookies = new EventEmitter<void>();

  currentYear: number;
  newsletterEmail = '';
  newsletterMessage = '';
  isSubmitting = false;

  constructor(private authService: AuthService) {
    this.currentYear = new Date().getFullYear();
  }

  subscribeToNewsletter(): void {
    this.isSubmitting = true;
    this.newsletterMessage = '';

    this.authService.subscribeToNewsletter(this.newsletterEmail).subscribe({
      next: (response) => {
        this.newsletterMessage = response.message;
        this.newsletterEmail = '';
        this.isSubmitting = false;
      },
      error: (message: string) => {
        this.newsletterMessage = message;
        this.isSubmitting = false;
      }
    });
  }
}