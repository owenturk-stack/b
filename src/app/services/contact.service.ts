import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  cc: string;
  message: string;
  serviceFocus: string[];
  timeframe: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContactService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  submitContactForm(contactData: ContactFormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/contact/submit`, {
      name: contactData.name,
      email: contactData.email,
      subject: contactData.subject,
      cc: contactData.cc,
      message: contactData.message,
      serviceFocus: contactData.serviceFocus,
      timeframe: contactData.timeframe
    });
  }
}