import { Component } from '@angular/core';
import { of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { CrmService } from '../../services/crm.service';
import { ContactFormData, ContactService } from '../../services/contact.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-contact',
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.scss']
})
export class ContactComponent {
  contact: ContactFormData = {
    name: '',
    email: '',
    subject: '',
    cc: '',
    message: '',
    serviceFocus: [],
    timeframe: ''
  };

  readonly serviceOptions = [
    'Social media setup',
    'Graphic design',
    'Public relations',
    'Newsletter / content',
    'Brand refresh'
  ];

  telefoon = '';
  bedrijfsnaam = '';
  gdprAkkoord = false;
  submissionMessage = '';
  submissionSuccess = false;
  isSubmitting = false;

  constructor(
    private contactService: ContactService,
    private crmService: CrmService,
    private analyticsService: AnalyticsService
  ) {}

  toggleService(service: string): void {
    const currentSelection = this.contact.serviceFocus ?? [];
    const exists = currentSelection.includes(service);

    this.contact.serviceFocus = exists
      ? currentSelection.filter((item) => item !== service)
      : [...currentSelection, service];
  }

  onSubmit(): void {
    if (!this.gdprAkkoord) {
      this.submissionSuccess = false;
      this.submissionMessage = 'Je moet akkoord gaan met het privacybeleid om het formulier te versturen.';
      return;
    }

    this.isSubmitting = true;
    this.submissionMessage = '';

    const bericht = this.contact.subject
      ? `${this.contact.subject}\n\n${this.contact.message}`
      : this.contact.message;

    this.crmService.createLead({
      naam: this.contact.name,
      email: this.contact.email,
      telefoon: this.telefoon,
      bedrijfsnaam: this.bedrijfsnaam,
      bericht,
      gdprAkkoord: this.gdprAkkoord
    }).pipe(
      switchMap(() => this.contactService.submitContactForm(this.contact).pipe(catchError(() => of(null))))
    ).subscribe({
      next: () => {
        this.analyticsService.trackConversion('generate_lead');
        this.submissionSuccess = true;
        this.submissionMessage = 'Bedankt! Je bericht is ontvangen. Ons team neemt binnenkort contact met je op.';
        this.telefoon = '';
        this.bedrijfsnaam = '';
        this.gdprAkkoord = false;
        this.contact = {
          name: '',
          email: '',
          subject: '',
          cc: '',
          message: '',
          serviceFocus: [],
          timeframe: ''
        };
        this.isSubmitting = false;
      },
      error: (error) => {
        this.submissionSuccess = false;
        this.submissionMessage = error?.error?.message || 'An error occurred. Please try again.';
        this.isSubmitting = false;
      }
    });
  }
}