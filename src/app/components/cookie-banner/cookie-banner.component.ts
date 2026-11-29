import { Component, OnInit } from '@angular/core';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-cookie-banner',
  templateUrl: './cookie-banner.component.html'
})
export class CookieBannerComponent implements OnInit {
  visible = false;

  constructor(private analyticsService: AnalyticsService) {}

  ngOnInit(): void {
    this.visible = this.analyticsService.getConsent() === null;
  }

  accept(): void {
    this.saveChoice(true);
  }

  decline(): void {
    this.saveChoice(false);
  }

  openPreferences(): void {
    this.visible = true;
  }

  private saveChoice(accepted: boolean): void {
    this.analyticsService.setConsent(accepted);
    this.visible = false;
  }
}
