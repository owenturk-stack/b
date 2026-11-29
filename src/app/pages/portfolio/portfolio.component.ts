import { Component, OnInit } from '@angular/core';
import { ProjectModel } from '../../models/project.model';
import { ContentService } from '../../services/content.service';
import { environment } from '../../../environments/environment';

interface UploadedWork {
  name: string;
  image: string;
  createdAt: string;
}

@Component({
  selector: 'app-portfolio',
  templateUrl: './portfolio.component.html',
  styleUrls: ['./portfolio.component.scss']
})
export class PortfolioComponent implements OnInit {
  projects: ProjectModel[] = [];
  uploadedWorks: UploadedWork[] = [];
  ownerCode = '';
  ownerUnlocked = false;
  unlockMessage = '';
  uploadMessage = '';

  private readonly localStorageKey = 'brandlift_uploaded_work';
  private readonly expectedOwnerCode = environment.ownerUploadCode;

  constructor(private contentService: ContentService) {
  }

  ngOnInit(): void {
    this.loadPortfolio();
    this.loadUploadedWork();
  }

  loadPortfolio(): void {
    this.contentService.getPortfolio().subscribe((projects) => {
      this.projects = projects;
    });
  }

  viewProject(projectId: number): void {
    const project = this.projects.find((item) => item.id === projectId);
    if (project?.link) {
      window.open(project.link, '_blank', 'noopener');
    }
  }

  unlockOwnerArea(): void {
    if (this.ownerCode.trim() === this.expectedOwnerCode) {
      this.ownerUnlocked = true;
      this.unlockMessage = '';
      return;
    }

    this.unlockMessage = 'Incorrect owner code.';
  }

  handleFileSelection(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;

    if (!files?.length) {
      return;
    }

    const imageFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));

    if (!imageFiles.length) {
      this.uploadMessage = 'Please select image files only.';
      return;
    }

    let completed = 0;

    imageFiles.forEach((file) => {
      const reader = new FileReader();

      reader.onload = () => {
        this.uploadedWorks.unshift({
          name: file.name,
          image: String(reader.result),
          createdAt: new Date().toISOString()
        });

        completed += 1;
        if (completed === imageFiles.length) {
          this.persistUploadedWork();
          this.uploadMessage = `${imageFiles.length} file(s) added to Our Work.`;
        }
      };

      reader.readAsDataURL(file);
    });

    input.value = '';
  }

  clearUploadedWork(): void {
    this.uploadedWorks = [];
    this.persistUploadedWork();
    this.uploadMessage = 'Uploaded work has been cleared on this device.';
  }

  private loadUploadedWork(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const stored = window.localStorage.getItem(this.localStorageKey);
    if (!stored) {
      return;
    }

    try {
      this.uploadedWorks = JSON.parse(stored) as UploadedWork[];
    } catch {
      this.uploadedWorks = [];
    }
  }

  private persistUploadedWork(): void {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(this.localStorageKey, JSON.stringify(this.uploadedWorks));
  }
}