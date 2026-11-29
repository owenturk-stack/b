import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  email = '';
  password = '';
  passwordVisible = false;
  statusMessage = '';
  isSubmitting = false;

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    this.isSubmitting = true;
    this.statusMessage = '';

    this.authService
      .login({
        email: this.email,
        password: this.password
      })
      .subscribe({
        next: (user) => {
          this.isSubmitting = false;
          this.statusMessage = 'You are now logged in.';
          this.router.navigate([user.isAdmin ? '/admin' : '/subscription']);
        },
        error: (message: string) => {
          this.statusMessage = message;
          this.isSubmitting = false;
        }
      });
  }
}
