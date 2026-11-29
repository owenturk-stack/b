import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss']
})
export class SignupComponent {
  name = '';
  email = '';
  password = '';
  passwordVisible = false;
  confirmPassword = '';
  confirmPasswordVisible = false;
  newsletterSubscribed = true;
  statusMessage = '';
  isSubmitting = false;

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    if (this.password !== this.confirmPassword) {
      this.statusMessage = 'Passwords do not match.';
      return;
    }

    if (this.password.length < 8) {
      this.statusMessage = 'Password must be at least 8 characters.';
      return;
    }

    this.isSubmitting = true;
    this.statusMessage = '';

    this.authService
      .signup({
        name: this.name,
        email: this.email,
        password: this.password,
        newsletterSubscribed: this.newsletterSubscribed
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.statusMessage = 'Your account was created successfully.';
          this.router.navigate(['/subscription']);
        },
        error: (message: string) => {
          this.statusMessage = message;
          this.isSubmitting = false;
        }
      });
  }
}
