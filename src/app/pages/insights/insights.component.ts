import { Component, OnInit } from '@angular/core';
import { ContentService, InsightItem } from '../../services/content.service';

@Component({
  selector: 'app-insights',
  templateUrl: './insights.component.html',
  styleUrls: ['./insights.component.scss']
})
export class InsightsComponent implements OnInit {
  insights: InsightItem[] = [];

  constructor(private contentService: ContentService) {}

  ngOnInit(): void {
    this.contentService.getInsights().subscribe((insights) => {
      this.insights = insights;
    });
  }
}