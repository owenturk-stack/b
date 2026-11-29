export interface CheckoutPlan {
  id: string;
  name: string;
  description: string;
  monthlyPriceEuro: number;
  trialPriceEuro: number | null;
  trialMonths: number;
  currency: string;
}

export interface CreateCheckoutSessionPayload {
  planId: string;
  customerName: string;
  customerEmail: string;
  businessName: string;
  newsletterSubscribed: boolean;
}

export interface CheckoutSessionDetails {
  id: string;
  status: string;
  mode: string;
  createdAt: string;
  updatedAt?: string;
  paidAt?: string;
  lastWebhookEvent?: string;
  webhookReceivedAt?: string;
  plan: {
    id: string;
    name: string;
    monthlyPriceEuro: number;
    trialPriceEuro: number | null;
    trialMonths: number;
    currency: string;
  };
  customer: {
    name: string;
    email: string;
    businessName: string;
    newsletterSubscribed: boolean;
  };
}

export interface CreateCheckoutSessionResponse {
  session: CheckoutSessionDetails;
  checkout: {
    provider: string;
    mode: string;
    paymentEnabled: boolean;
    nextUrl: string;
    cancelUrl: string;
  };
}

export interface CheckoutSessionResponse {
  session: CheckoutSessionDetails;
}

export interface SimulateWebhookPayload {
  eventType: string;
}

export interface SimulateWebhookResponse {
  message: string;
  session: CheckoutSessionDetails;
}
