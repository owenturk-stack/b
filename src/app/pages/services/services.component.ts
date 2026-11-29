import { Component, OnInit } from '@angular/core';
import { ServiceModel } from '../../models/service.model';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-services',
  templateUrl: './services.component.html',
  styleUrls: ['./services.component.scss']
})
export class ServicesComponent implements OnInit {
  services: ServiceModel[] = [];

  constructor(private contentService: ContentService) {}

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices(): void {
    this.contentService.getServices().subscribe(data => {
      this.services = data;
    });
  }
}