import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, tap, throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  AuthResponse,
  CampaignPayload,
  ContactSubmission,
  LoginPayload,
  NewsletterSubscriber,
  SignupPayload,
  UserAccount
} from '../models/user-account.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly tokenStorageKey = 'brandlift-auth-token';
  private readonly userStorageKey = 'brandlift-auth-user';

  private readonly currentUserSubject = new BehaviorSubject<UserAccount | null>(this.readUserFromStorage());
  readonly currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  signup(payload: SignupPayload): Observable<UserAccount> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/signup`, payload).pipe(
      tap((response) => this.setSession(response.token, response.user)),
      tap((response) => this.currentUserSubject.next(response.user)),
      map((response) => response.user),
      catchError((error) => throwError(() => this.extractErrorMessage(error)))
    );
  }

  login(payload: LoginPayload): Observable<UserAccount> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((response) => this.setSession(response.token, response.user)),
      tap((response) => this.currentUserSubject.next(response.user)),
      map((response) => response.user),
      catchError((error) => throwError(() => this.extractErrorMessage(error)))
    );
  }

  logout(): void {
    this.currentUserSubject.next(null);
    this.clearSession();
  }

  hydrateSession(): Observable<UserAccount | null> {
    const token = this.getToken();

    if (!token) {
      return of(null);
    }

    return this.http.get<{ user: UserAccount }>(`${this.apiUrl}/auth/me`).pipe(
      tap((response) => {
        this.currentUserSubject.next(response.user);
        this.writeUserToStorage(response.user);
      }),
      map((response) => response.user),
      catchError(() => {
        this.logout();
        return of(null);
      })
    );
  }

  getCurrentUser(): UserAccount | null {
    return this.currentUserSubject.value;
  }

  getToken(): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    return localStorage.getItem(this.tokenStorageKey);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();

    if (!token || !this.currentUserSubject.value) {
      return false;
    }

    const payload = this.decodeJwtPayload(token);
    if (!payload?.exp) {
      return false;
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp > nowSeconds;
  }

  isCurrentUserAdmin(): boolean {
    return !!this.currentUserSubject.value?.isAdmin;
  }

  updateSubscription(subscriptionPlan: string): Observable<UserAccount> {
    return this.http
      .patch<{ user: UserAccount }>(`${this.apiUrl}/users/me/subscription`, { subscriptionPlan })
      .pipe(
        tap((response) => this.updateCurrentUser(response.user)),
        map((response) => response.user),
        catchError((error) => throwError(() => this.extractErrorMessage(error)))
      );
  }

  updateNewsletterPreference(newsletterSubscribed: boolean): Observable<UserAccount> {
    return this.http
      .patch<{ user: UserAccount }>(`${this.apiUrl}/users/me/newsletter`, { newsletterSubscribed })
      .pipe(
        tap((response) => this.updateCurrentUser(response.user)),
        map((response) => response.user),
        catchError((error) => throwError(() => this.extractErrorMessage(error)))
      );
  }

  subscribeToNewsletter(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/newsletter/subscribe`, { email }).pipe(
      catchError((error) => throwError(() => this.extractErrorMessage(error)))
    );
  }

  getAllClients(): Observable<UserAccount[]> {
    return this.http.get<{ clients: UserAccount[] }>(`${this.apiUrl}/admin/clients`).pipe(
      map((response) => response.clients),
      catchError((error) => throwError(() => this.extractErrorMessage(error)))
    );
  }

  getNewsletterSubscribers(): Observable<NewsletterSubscriber[]> {
    return this.http
      .get<{ subscribers: NewsletterSubscriber[] }>(`${this.apiUrl}/admin/newsletter-subscribers`)
      .pipe(
        map((response) => response.subscribers),
        catchError((error) => throwError(() => this.extractErrorMessage(error)))
      );
  }

  sendNewsletterCampaign(payload: CampaignPayload): Observable<{ message: string; delivered: number; mode: string }> {
    return this.http
      .post<{ message: string; delivered: number; mode: string }>(`${this.apiUrl}/admin/newsletter-campaign`, payload)
      .pipe(catchError((error) => throwError(() => this.extractErrorMessage(error))));
  }

  getContactSubmissions(): Observable<ContactSubmission[]> {
    return this.http
      .get<{ submissions: ContactSubmission[] }>(`${this.apiUrl}/admin/contact-submissions`)
      .pipe(
        map((response) => response.submissions),
        catchError((error) => throwError(() => this.extractErrorMessage(error)))
      );
  }

  replyToContactSubmission(submissionId: string, templateName: string, replyText: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/contact-submissions/${submissionId}/reply`, {
      templateName,
      replyText
    });
  }

  updateUserSubscription(userId: string, subscriptionPlan: string): Observable<UserAccount> {
    return this.http
      .patch<{ user: UserAccount }>(`${this.apiUrl}/admin/users/${userId}/subscription`, { subscriptionPlan })
      .pipe(
        map((response) => response.user),
        catchError((error) => throwError(() => this.extractErrorMessage(error)))
      );
  }

  private updateCurrentUser(user: UserAccount): void {
    this.currentUserSubject.next(user);
    this.writeUserToStorage(user);
  }

  private setSession(token: string, user: UserAccount): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.tokenStorageKey, token);
    }

    this.writeUserToStorage(user);
  }

  private clearSession(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.removeItem(this.tokenStorageKey);
    localStorage.removeItem(this.userStorageKey);
  }

  private readUserFromStorage(): UserAccount | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    const raw = localStorage.getItem(this.userStorageKey);

    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as UserAccount;
    } catch {
      return null;
    }
  }

  private writeUserToStorage(user: UserAccount): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.setItem(this.userStorageKey, JSON.stringify(user));
  }

  private extractErrorMessage(error: any): string {
    if (error?.status === 0) {
      return 'Cannot reach the authentication server. Start the API with "npm run start:api" and keep it running.';
    }

    if (error?.status === 404) {
      return 'Authentication endpoint not found. Ensure your API is running on http://localhost:3000.';
    }

    return error?.error?.message || 'Something went wrong. Please try again.';
  }

  private decodeJwtPayload(token: string): { exp?: number } | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      const payload = JSON.parse(atob(parts[1]));
      return payload;
    } catch {
      return null;
    }
  }
}
