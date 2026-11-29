import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { environment } from '../../environments/environment';

declare global {
  interface Window {
    dataLayer?: unknown[][];
    gtag?: (...args: unknown[]) => void;
  }
}

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private readonly consentStorageKey = 'brandlift-analytics-consent';
  private readonly measurementId = environment.googleAnalyticsId;
  private trackingAllowed = false;
  private configured = false;
  private lastTrackedPath = '';

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private router: Router
  ) {
    this.trackingAllowed = this.getConsent() === 'accepted';
    if (this.trackingAllowed) {
      this.configureGoogleAnalytics();
    }

    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event) => this.trackPageView(event.urlAfterRedirects));
  }

  getConsent(): 'accepted' | 'declined' | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    const savedConsent = localStorage.getItem(this.consentStorageKey);
    return savedConsent === 'accepted' || savedConsent === 'declined'
      ? savedConsent
      : null;
  }

  setConsent(accepted: boolean): void {
    const consent = accepted ? 'accepted' : 'declined';
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.consentStorageKey, consent);
    }

    this.trackingAllowed = accepted;
    if (accepted) {
      this.configureGoogleAnalytics();
      this.trackPageView(this.router.url);
      return;
    }

    this.revokeGoogleAnalytics();
  }

  trackConversion(eventName: 'begin_checkout' | 'generate_lead' | 'purchase'): void {
    if (!this.trackingAllowed || !this.configured) {
      return;
    }

    this.sendGoogleAnalytics('event', eventName);
  }

  private configureGoogleAnalytics(): void {
    if (!this.measurementId) {
      if (environment.production) {
        console.warn('Google Analytics is disabled: configure a GA4 measurement ID.');
      }
      return;
    }

    if (!/^G-[A-Z0-9]+$/i.test(this.measurementId)) {
      console.error('Google Analytics is disabled: the GA4 measurement ID is invalid.');
      return;
    }

    if (this.configured) {
      return;
    }

    const browserWindow = this.document.defaultView;
    if (!browserWindow) {
      return;
    }

    const dataLayer = browserWindow.dataLayer || [];
    browserWindow.dataLayer = dataLayer;
    browserWindow.gtag = (...args: unknown[]) => dataLayer.push(args);

    const script = this.document.createElement('script');
    script.id = 'brandlift-google-analytics';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.measurementId)}`;
    script.onerror = () => {
      console.error('Unable to load Google Analytics.');
      this.configured = false;
    };
    this.document.head.appendChild(script);

    this.sendGoogleAnalytics('js', new Date());
    this.sendGoogleAnalytics('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    this.sendGoogleAnalytics('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    this.sendGoogleAnalytics('config', this.measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    this.configured = true;
  }

  private trackPageView(url: string): void {
    if (!this.trackingAllowed || !this.configured) {
      return;
    }

    const pagePath = url.split(/[?#]/, 1)[0] || '/';
    if (pagePath === this.lastTrackedPath) {
      return;
    }

    this.lastTrackedPath = pagePath;
    const browserWindow = this.document.defaultView;
    this.sendGoogleAnalytics('event', 'page_view', {
      page_path: pagePath,
      page_location: browserWindow ? `${browserWindow.location.origin}${pagePath}` : pagePath,
      page_title: this.document.title
    });
  }

  private revokeGoogleAnalytics(): void {
    this.configured = false;
    this.lastTrackedPath = '';
    this.document.getElementById('brandlift-google-analytics')?.remove();

    const browserWindow = this.document.defaultView;
    if (browserWindow) {
      delete browserWindow.gtag;
      delete browserWindow.dataLayer;
    }

    const analyticsCookies = this.document.cookie
      .split(';')
      .map((cookie) => cookie.trim().split('=')[0])
      .filter((name) => /^_ga(?:_|$)/.test(name));
    const hostname = this.document.defaultView?.location.hostname || '';
    const cookieDomains = hostname
      .split('.')
      .map((_, index, parts) => parts.slice(index).join('.'))
      .filter((domain) => domain.includes('.'));

    analyticsCookies.forEach((name) => {
      this.document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
      cookieDomains.forEach((domain) => {
        this.document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}; SameSite=Lax`;
      });
    });
  }

  private sendGoogleAnalytics(...args: unknown[]): void {
    this.document.defaultView?.gtag?.(...args);
  }
}
