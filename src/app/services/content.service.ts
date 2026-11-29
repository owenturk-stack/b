import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ArticleModel } from '../models/article.model';
import { ProjectModel } from '../models/project.model';
import { ServiceModel } from '../models/service.model';
import { ShowcaseItem } from '../models/showcase.model';

export interface InsightItem {
  id: number;
  title: string;
  date: string;
  summary: string;
  content: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContentService {
  private insightsUrl = 'assets/data/insights.json';
  private portfolioUrl = 'assets/data/portfolio.json';
  private servicesUrl = 'assets/data/services.json';

  constructor(private http: HttpClient) { }

  getArticles(): Observable<ArticleModel[]> {
    return this.getInsights().pipe(
      map((insights) => insights.map((insight) => ({
        id: insight.id,
        title: insight.title,
        content: insight.content,
        author: 'Brandlift',
        publishedDate: new Date(insight.date),
        tags: []
      })))
    );
  }

  getInsights(): Observable<InsightItem[]> {
    return this.http
      .get<{ insights: Omit<InsightItem, 'id'>[] }>(this.insightsUrl)
      .pipe(
        map((response) => response.insights.map((insight, index) => ({
          id: index + 1,
          ...insight
        })))
      );
  }

  getPortfolio(): Observable<ProjectModel[]> {
    return this.http.get<ProjectModel[]>(this.portfolioUrl);
  }

  getServices(): Observable<ServiceModel[]> {
    return this.http.get<ServiceModel[]>(this.servicesUrl);
  }

  getShowcaseItems(): Observable<ShowcaseItem[]> {
    return this.http
      .get<{ items: ShowcaseItem[] }>('/api/showcase')
      .pipe(map((response) => response.items));
  }

  addShowcaseItem(payload: { name: string; image: string }): Observable<{ item: ShowcaseItem }> {
    return this.http.post<{ item: ShowcaseItem }>('/api/admin/showcase', payload);
  }

  deleteShowcaseItem(itemId: string): Observable<void> {
    return this.http.delete<void>(`/api/admin/showcase/${itemId}`);
  }
}