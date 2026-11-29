import { Component, OnInit } from '@angular/core';
import { CrmService, Lead, LeadStatus, LEAD_STATUSES } from '../../../services/crm.service';

@Component({
  selector: 'app-crm-dashboard',
  templateUrl: './crm-dashboard.component.html'
})
export class CrmDashboardComponent implements OnInit {
  readonly statuses = LEAD_STATUSES;
  leads: Lead[] = [];
  statusFilter: LeadStatus | '' = '';
  search = '';
  expandedId: string | null = null;
  isLoading = false;
  errorMessage = '';

  constructor(private crmService: CrmService) {}

  ngOnInit(): void {
    this.loadLeads();
  }

  get filteredLeads(): Lead[] {
    const term = this.search.trim().toLowerCase();
    return this.leads.filter((lead) =>
      (!this.statusFilter || lead.status === this.statusFilter) &&
      (!term || [lead.naam, lead.email, lead.bedrijfsnaam].some((value) => (value || '').toLowerCase().includes(term)))
    );
  }

  countByStatus(status: LeadStatus): number {
    return this.leads.filter((lead) => lead.status === status).length;
  }

  loadLeads(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.crmService.getLeads().subscribe({
      next: (leads) => {
        this.leads = leads;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Leads konden niet geladen worden.';
        this.isLoading = false;
      }
    });
  }

  toggle(lead: Lead): void {
    this.expandedId = this.expandedId === lead.id ? null : lead.id;
  }

  changeStatus(lead: Lead, status: LeadStatus): void {
    this.crmService.updateLead(lead.id, { status }).subscribe({
      next: (updated) => Object.assign(lead, updated),
      error: (error) => this.errorMessage = error?.error?.message || 'Status wijzigen mislukt.'
    });
  }

  saveNotes(lead: Lead, notities: string): void {
    this.crmService.updateLead(lead.id, { notities }).subscribe({
      next: (updated) => Object.assign(lead, updated),
      error: (error) => this.errorMessage = error?.error?.message || 'Notities opslaan mislukt.'
    });
  }

  deleteLead(lead: Lead): void {
    if (!confirm(`Lead van ${lead.naam} definitief verwijderen?`)) {
      return;
    }
    this.crmService.deleteLead(lead.id).subscribe({
      next: () => this.leads = this.leads.filter((item) => item.id !== lead.id),
      error: (error) => this.errorMessage = error?.error?.message || 'Verwijderen mislukt.'
    });
  }
}
