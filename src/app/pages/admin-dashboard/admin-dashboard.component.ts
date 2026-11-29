import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { CheckoutPlan } from '../../models/checkout.model';
import { CheckoutService } from '../../services/checkout.service';
import { ContactSubmission, ContactSubmissionReply, NewsletterSubscriber, UserAccount } from '../../models/user-account.model';
import { ThemeId, ThemeService, ThemeSettingsResponse, THEMES } from '../../services/theme.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  users: UserAccount[] = [];
  newsletterSubscribers: NewsletterSubscriber[] = [];
  contactSubmissions: ContactSubmission[] = [];
  pricingPlans: CheckoutPlan[] = [];
  readonly themes = THEMES;
  readonly seasonalThemes = THEMES.filter((theme) => theme.id !== 'default');
  themeSettings: ThemeSettingsResponse | null = null;
  selectedTheme: ThemeId = 'default';
  scheduledTheme: ThemeId = 'holiday';
  scheduleStart = '';
  scheduleEnd = '';
  themeMessage = '';
  isSavingTheme = false;
  recipientSelection: { [email: string]: boolean } = {};

  selectAll = false;
  isLoading = true;

  subject = '';
  message = '';
  statusMessage = '';
  isSending = false;

  editingUserId: string | null = null;
  editingUserPlan: string = '';
  isSavingUserPlan = false;
  editingPricingId: string | null = null;
  editingMonthlyPrice = '';
  editingTrialPrice = '';
  isSavingPricing = false;

  replyingToSubmissionId: string | null = null;
  replyTemplate: string = 'thank-you';
  replyCustomText: string = '';
  isSendingReply = false;
  replySentPopupMessage = '';

  readonly replyTemplates = [
    {
      id: 'thank-you',
      name: 'Thank You - Standard',
      text: 'Thank you for contacting us! We appreciate your inquiry and will review your message shortly. A member of our team will get back to you within 1-2 business days.'
    },
    {
      id: 'thank-you-urgent',
      name: 'Thank You - ASAP',
      text: 'Thank you for reaching out! We understand this is urgent and will prioritize your request accordingly. We aim to respond within 24 hours.'
    },
    {
      id: 'thank-you-exploring',
      name: 'Thank You - Exploring',
      text: 'Thank you for your interest in BrandLift! We\'d be happy to discuss how we can support your business goals. Our team will reach out shortly to learn more about your needs.'
    },
    {
      id: 'need-info',
      name: 'Need More Information',
      text: 'Thank you for contacting us. To better assist you, we\'d like to learn more about your specific needs and timeline. Could you provide additional details about your project or requirements?'
    }
  ];

  readonly plans = [
    { id: 'starter', name: 'Starter Plan' },
    { id: 'growth', name: 'Growth Plan' },
    { id: 'premium', name: 'Premium Plan' },
    { id: 'none', name: 'No subscription yet' }
  ];

  constructor(
    private authService: AuthService,
    private checkoutService: CheckoutService,
    public themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.refreshData();
    this.themeService.getSettings().subscribe({
      next: (response) => this.updateThemeSettings(response),
      error: (error: HttpErrorResponse) => this.showThemeError(error)
    });
  }

  themeName(id: ThemeId): string {
    return this.themes.find((theme) => theme.id === id)?.name || id;
  }

  saveManualTheme(): void {
    this.isSavingTheme = true;
    this.themeMessage = '';
    this.themeService.setManualTheme(this.selectedTheme).subscribe({
      next: (response) => {
        this.updateThemeSettings(response);
        this.themeMessage = 'Default theme saved.';
        this.isSavingTheme = false;
      },
      error: (error: HttpErrorResponse) => this.showThemeError(error)
    });
  }

  addThemeSchedule(): void {
    this.isSavingTheme = true;
    this.themeMessage = '';
    this.themeService.addSchedule(this.scheduledTheme, this.scheduleStart, this.scheduleEnd).subscribe({
      next: (response) => {
        this.updateThemeSettings(response);
        this.scheduleStart = '';
        this.scheduleEnd = '';
        this.themeMessage = 'Theme schedule added.';
        this.isSavingTheme = false;
      },
      error: (error: HttpErrorResponse) => this.showThemeError(error)
    });
  }

  removeThemeSchedule(id: string): void {
    this.isSavingTheme = true;
    this.themeMessage = '';
    this.themeService.removeSchedule(id).subscribe({
      next: (response) => {
        this.updateThemeSettings(response);
        this.themeMessage = 'Theme schedule removed.';
        this.isSavingTheme = false;
      },
      error: (error: HttpErrorResponse) => this.showThemeError(error)
    });
  }

  private updateThemeSettings(response: ThemeSettingsResponse): void {
    this.themeSettings = response;
    this.selectedTheme = response.settings.manualTheme;
  }

  private showThemeError(error: HttpErrorResponse): void {
    this.themeMessage = error.error?.message || 'Unable to update or load theme settings. Check the API connection and try again.';
    this.isSavingTheme = false;
  }

  refreshData(): void {
    this.isLoading = true;
    this.statusMessage = '';

    forkJoin({
      clients: this.authService.getAllClients(),
      subscribers: this.authService.getNewsletterSubscribers(),
      submissions: this.authService.getContactSubmissions(),
      pricing: this.checkoutService.getPlans()
    }).subscribe({
      next: (result) => {
        this.users = result.clients;
        this.newsletterSubscribers = result.subscribers;
        this.contactSubmissions = this.prioritizeSubmissions(result.submissions);
        this.pricingPlans = result.pricing.plans;

        this.newsletterSubscribers.forEach((subscriber) => {
          if (this.recipientSelection[subscriber.email] === undefined) {
            this.recipientSelection[subscriber.email] = false;
          }
        });

        this.syncSelectAllState();
        this.isLoading = false;
      },
      error: (message: string) => {
        this.statusMessage = message;
        this.isLoading = false;
      }
    });
  }

  onSelectAllChange(): void {
    this.newsletterSubscribers.forEach((subscriber) => {
      this.recipientSelection[subscriber.email] = this.selectAll;
    });
  }

  onRecipientChange(): void {
    this.syncSelectAllState();
  }

  sendNewsletter(): void {
    const recipients = this.newsletterSubscribers
      .filter((subscriber) => this.recipientSelection[subscriber.email])
      .map((subscriber) => subscriber.email);
    this.isSending = true;
    this.statusMessage = '';

    this.authService
      .sendNewsletterCampaign({
        subject: this.subject,
        body: this.message,
        recipients
      })
      .subscribe({
        next: (response) => {
          this.statusMessage = `${response.message} (${response.delivered} recipients, mode: ${response.mode}).`;
          this.subject = '';
          this.message = '';
          this.isSending = false;
        },
        error: (message: string) => {
          this.statusMessage = message;
          this.isSending = false;
        }
      });
  }

  private syncSelectAllState(): void {
    this.selectAll =
      this.newsletterSubscribers.length > 0 &&
      this.newsletterSubscribers.every((subscriber) => this.recipientSelection[subscriber.email]);
  }

  startEditingUserPlan(user: UserAccount): void {
    this.editingUserId = user.id;
    this.editingUserPlan = user.subscriptionPlan;
  }

  cancelEditingUserPlan(): void {
    this.editingUserId = null;
    this.editingUserPlan = '';
  }

  saveUserPlan(): void {
    if (!this.editingUserId || !this.editingUserPlan) return;
    this.isSavingUserPlan = true;

    this.authService.updateUserSubscription(this.editingUserId, this.editingUserPlan).subscribe({
      next: (updatedUser) => {
        const userIndex = this.users.findIndex((u) => u.id === this.editingUserId);
        if (userIndex !== -1) {
          this.users[userIndex] = updatedUser;
        }

        this.statusMessage = `Subscription updated for ${updatedUser.name}`;
        this.editingUserId = null;
        this.editingUserPlan = '';
        this.isSavingUserPlan = false;
      },
      error: (err: string) => {
        this.statusMessage = err || 'Failed to update subscription.';
        this.isSavingUserPlan = false;
      }
    });
  }

  startEditingPricing(plan: CheckoutPlan): void {
    this.editingPricingId = plan.id;
    this.editingMonthlyPrice = plan.monthlyPriceEuro.toFixed(2);
    this.editingTrialPrice = plan.trialPriceEuro === null ? '' : plan.trialPriceEuro.toFixed(2);
  }

  cancelEditingPricing(): void {
    this.editingPricingId = null;
    this.editingMonthlyPrice = '';
    this.editingTrialPrice = '';
  }

  savePricing(): void {
    if (!this.editingPricingId) {
      return;
    }

    const monthlyPrice = Number(this.editingMonthlyPrice);
    const trialPrice = this.editingTrialPrice.trim() === '' ? null : Number(this.editingTrialPrice);
    if (!Number.isFinite(monthlyPrice) || monthlyPrice <= 0 ||
      (trialPrice !== null && (!Number.isFinite(trialPrice) || trialPrice < 0))) {
      this.statusMessage = 'Enter a valid monthly price and an optional valid sale price.';
      return;
    }

    this.isSavingPricing = true;
    this.checkoutService.updatePlanPricing(this.editingPricingId, monthlyPrice, trialPrice).subscribe({
      next: (response) => {
        const index = this.pricingPlans.findIndex((plan) => plan.id === response.plan.id);
        if (index !== -1) {
          this.pricingPlans[index] = response.plan;
        }
        this.statusMessage = `${response.plan.name} pricing updated.`;
        this.isSavingPricing = false;
        this.cancelEditingPricing();
      },
      error: (message: string) => {
        this.statusMessage = message;
        this.isSavingPricing = false;
      }
    });
  }

  private prioritizeSubmissions(submissions: ContactSubmission[]): ContactSubmission[] {
    return submissions.sort((a, b) => {
      const priorityA = this.getPriority(a.timeframe);
      const priorityB = this.getPriority(b.timeframe);
      
      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }
      
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
  }

  private getPriority(timeframe: string): number {
    const priorityMap: { [key: string]: number } = {
      'ASAP': 0,
      'Within 1 week': 1,
      'Within 2 weeks': 2,
      'Within a month': 3,
      'Just exploring': 4
    };
    return priorityMap[timeframe] ?? 5;
  }

  getPriorityLabel(timeframe: string): string {
    const priority = this.getPriority(timeframe);
    const labels = ['🔴 URGENT', '🟠 High', '🟡 Medium', '🟢 Low', '⚪ Exploring'];
    return labels[priority] ?? 'Unknown';
  }

  getPriorityColor(timeframe: string): string {
    const priority = this.getPriority(timeframe);
    const colors = ['red', 'orange', 'yellow', 'green', 'gray'];
    return colors[priority] ?? 'gray';
  }

  openReplyModal(submissionId: string): void {
    this.replyingToSubmissionId = submissionId;
    this.replyTemplate = 'thank-you';
    this.replyCustomText = '';
  }

  closeReplyModal(): void {
    this.replyingToSubmissionId = null;
    this.replyTemplate = 'thank-you';
    this.replyCustomText = '';
  }

  getReplyText(): string {
    if (this.replyTemplate === 'custom') {
      return this.replyCustomText;
    }
    const template = this.replyTemplates.find((t) => t.id === this.replyTemplate);
    return template?.text || '';
  }

  get sentEmails(): Array<{
    reply: ContactSubmissionReply;
    contactName: string;
    recipient: string;
    sender: string;
    subject: string;
  }> {
    const emails: Array<{
      reply: ContactSubmissionReply;
      contactName: string;
      recipient: string;
      sender: string;
      subject: string;
    }> = [];

    this.contactSubmissions.forEach((submission) => {
      (submission.replies || []).forEach((reply) => {
        emails.push({
          reply,
          contactName: submission.name,
          recipient: reply.to || submission.email,
          sender: reply.from || 'brandlift.customerservice@gmail.com',
          subject: reply.subject || (submission.subject ? `Re: ${submission.subject}` : 'Reply from BrandLift')
        });
      });
    });

    return emails.sort((a, b) => new Date(b.reply.sentAt).getTime() - new Date(a.reply.sentAt).getTime());
  }

  dismissReplySentPopup(): void {
    this.replySentPopupMessage = '';
  }

  sendReply(): void {
    if (!this.replyingToSubmissionId) return;

    const replyText = this.getReplyText();
    if (!replyText) {
      this.statusMessage = 'Please enter a reply message.';
      return;
    }

    this.isSendingReply = true;
    const submission = this.contactSubmissions.find((item) => item.id === this.replyingToSubmissionId);
    this.authService.replyToContactSubmission(this.replyingToSubmissionId, this.replyTemplate, replyText).subscribe({
      next: () => {
        this.replySentPopupMessage = `Email sent successfully to ${submission?.email || 'the contact'}.`;
        this.closeReplyModal();
        this.refreshData();
        this.isSendingReply = false;
      },
      error: (err: string) => {
        this.statusMessage = err || 'Failed to send reply.';
        this.isSendingReply = false;
      }
    });
  }
}
