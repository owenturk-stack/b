import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  CheckoutPlan,
  CheckoutSessionResponse,
  CreateCheckoutSessionPayload,
  CreateCheckoutSessionResponse,
  SimulateWebhookPayload,
  SimulateWebhookResponse
} from '../models/checkout.model';

@Injectable({
  providedIn: 'root'
})
export class CheckoutService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getPlans(): Observable<{ plans: CheckoutPlan[] }> {
    return this.http
      .get<{ plans: CheckoutPlan[] }>(`${this.apiUrl}/checkout/plans`)
      .pipe(catchError((error) => throwError(() => this.extractErrorMessage(error))));
  }

  updatePlanPricing(planId: string, monthlyPriceEuro: number, trialPriceEuro: number | null): Observable<{ plan: CheckoutPlan }> {
    return this.http
      .patch<{ plan: CheckoutPlan }>(`${this.apiUrl}/admin/pricing/${encodeURIComponent(planId)}`, {
        monthlyPriceEuro,
        trialPriceEuro
      })
      .pipe(catchError((error) => throwError(() => this.extractErrorMessage(error))));
  }

  createSession(payload: CreateCheckoutSessionPayload): Observable<CreateCheckoutSessionResponse> {
    return this.http
      .post<CreateCheckoutSessionResponse>(`${this.apiUrl}/checkout/sessions`, payload)
      .pipe(catchError((error) => throwError(() => this.extractErrorMessage(error))));
  }

  getSession(sessionId: string): Observable<CheckoutSessionResponse> {
    return this.http
      .get<CheckoutSessionResponse>(`${this.apiUrl}/checkout/sessions/${encodeURIComponent(sessionId)}`)
      .pipe(catchError((error) => throwError(() => this.extractErrorMessage(error))));
  }

  simulateWebhook(sessionId: string, payload: SimulateWebhookPayload): Observable<SimulateWebhookResponse> {
    return this.http
      .post<SimulateWebhookResponse>(`${this.apiUrl}/checkout/sessions/${encodeURIComponent(sessionId)}/simulate-webhook`, payload)
      .pipe(catchError((error) => throwError(() => this.extractErrorMessage(error))));
  }

  private extractErrorMessage(error: any): string {
    if (error?.status === 0) {
      return 'Cannot reach the checkout server. Start the API with "npm run start:api" and keep it running.';
    }

    if (error?.status === 404) {
      return 'Checkout endpoint not found. Ensure your API is running on http://localhost:3000.';
    }

    return error?.error?.message || 'Checkout failed. Please try again.';
  }
}
