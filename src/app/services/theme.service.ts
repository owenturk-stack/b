import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import { BehaviorSubject, EMPTY, Observable, timer } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export type ThemeId = 'default' | 'holiday' | 'christmas' | 'halloween' | 'summer' | 'fall' | 'spring';

export interface ThemeSchedule {
  id: string;
  theme: ThemeId;
  startDate: string;
  endDate: string;
}

export interface ThemeSettingsResponse {
  settings: { manualTheme: ThemeId; schedules: ThemeSchedule[] };
  activeTheme: ThemeId;
}

export const THEMES: { id: ThemeId; name: string }[] = [
  { id: 'default', name: 'Brandlift default' },
  { id: 'holiday', name: 'Holiday season' },
  { id: 'christmas', name: 'Christmas' },
  { id: 'halloween', name: 'Halloween' },
  { id: 'summer', name: 'Summer' },
  { id: 'fall', name: 'Fall' },
  { id: 'spring', name: 'Spring' }
];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly apiUrl = environment.apiUrl;
  private readonly activeThemeSubject = new BehaviorSubject<ThemeId>('default');
  readonly activeTheme$ = this.activeThemeSubject.asObservable();

  constructor(private http: HttpClient, @Inject(DOCUMENT) private document: Document) {}

  start(): void {
    timer(0, 60000).pipe(
      switchMap(() => this.http.get<{ theme: ThemeId }>(`${this.apiUrl}/theme`).pipe(
        catchError((error: HttpErrorResponse) => {
          console.error('Unable to load the website theme:', error.message);
          return EMPTY;
        })
      ))
    ).subscribe((response) => this.applyTheme(response.theme));
  }

  getSettings(): Observable<ThemeSettingsResponse> {
    return this.http.get<ThemeSettingsResponse>(`${this.apiUrl}/admin/theme`)
      .pipe(tap((response) => this.applyTheme(response.activeTheme)));
  }

  setManualTheme(manualTheme: ThemeId): Observable<ThemeSettingsResponse> {
    return this.http.patch<ThemeSettingsResponse>(`${this.apiUrl}/admin/theme`, { manualTheme })
      .pipe(tap((response) => this.applyTheme(response.activeTheme)));
  }

  addSchedule(theme: ThemeId, startDate: string, endDate: string): Observable<ThemeSettingsResponse> {
    return this.http.post<ThemeSettingsResponse>(`${this.apiUrl}/admin/theme/schedules`, { theme, startDate, endDate })
      .pipe(tap((response) => this.applyTheme(response.activeTheme)));
  }

  removeSchedule(id: string): Observable<ThemeSettingsResponse> {
    return this.http.delete<ThemeSettingsResponse>(`${this.apiUrl}/admin/theme/schedules/${encodeURIComponent(id)}`)
      .pipe(tap((response) => this.applyTheme(response.activeTheme)));
  }

  private applyTheme(theme: ThemeId): void {
    this.document.documentElement.setAttribute('data-theme', theme);
    this.activeThemeSubject.next(theme);
  }
}
