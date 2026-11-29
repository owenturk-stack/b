export interface UserAccount {
  id: string;
  name: string;
  email: string;
  subscriptionPlan: string;
  newsletterSubscribed: boolean;
  isAdmin: boolean;
  createdAt: string;
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

export interface ContactSubmissionReply {
  id: string;
  submissionId: string;
  templateName: string;
  from?: string;
  to?: string;
  cc?: string;
  subject?: string;
  replyText: string;
  sentAt: string;
  sentBy: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  serviceFocus: string[];
  timeframe: string;
  cc: string;
  submittedAt: string;
  replies?: ContactSubmissionReply[];
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  newsletterSubscribed: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: UserAccount;
}

export interface CampaignPayload {
  subject: string;
  body: string;
  recipients: string[];
}

