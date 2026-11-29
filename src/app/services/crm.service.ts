import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export const LEAD_STATUSES = ['Nieuw', 'Gecontacteerd', 'Offerte verstuurd', 'Klant', 'Afgewezen'] as const;
export type LeadStatus = typeof LEAD_STATUSES[number];

export interface Lead {
  id: string;
  naam: string;
  email: string;
  telefoon?: string;
  bedrijfsnaam?: string;
  bericht: string;
  status: LeadStatus;
  notities?: string;
  gdprAkkoord: boolean;
  aangemaaktOp: string;
}

export interface CreateLeadRequest {
  naam: string;
  email: string;
  telefoon?: string;
  bedrijfsnaam?: string;
  bericht: string;
  gdprAkkoord: boolean;
}

export interface UpdateLeadRequest {
  status?: LeadStatus;
  notities?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CrmService {
  private readonly leadsUrl = `${environment.apiUrl}/leads`;

  constructor(private http: HttpClient) {}

  createLead(lead: CreateLeadRequest): Observable<{ message: string; id: string }> {
    return this.http.post<{ message: string; id: string }>(this.leadsUrl, lead);
  }

  getLeads(): Observable<Lead[]> {
    return this.http.get<{ leads: Lead[] }>(this.leadsUrl).pipe(map((response) => response.leads));
  }

  updateLead(id: string, changes: UpdateLeadRequest): Observable<Lead> {
    return this.http.patch<{ lead: Lead }>(`${this.leadsUrl}/${id}`, changes).pipe(map((response) => response.lead));
  }

  deleteLead(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.leadsUrl}/${id}`);
  }
}
