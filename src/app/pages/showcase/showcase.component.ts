import { Component, OnInit } from '@angular/core';
import { forkJoin, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { ContentService } from '../../services/content.service';
import { ShowcaseItem } from '../../models/showcase.model';

@Component({
  selector: 'app-showcase',
  templateUrl: './showcase.component.html',
  styleUrls: ['./showcase.component.scss']
})
export class ShowcaseComponent implements OnInit {
  items: ShowcaseItem[] = [];
  isLoading = true;
  isUploading = false;
  statusMessage = '';
  errorMessage = '';

  constructor(
    public authService: AuthService,
    private contentService: ContentService
  ) {}

  ngOnInit(): void {
    this.loadItems();
  }

  loadItems(): void {
    this.isLoading = true;
    this.contentService.getShowcaseItems().subscribe({
      next: (items) => {
        this.items = items;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'The showcase could not be loaded. Please try again.';
        this.isLoading = false;
      }
    });
  }

  handleFileSelection(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    input.value = '';

    if (!files.length) {
      return;
    }

    const imageFiles = files.filter((file) => file.type.startsWith('image/') && file.size <= 10 * 1024 * 1024);
    if (imageFiles.length !== files.length) {
      this.errorMessage = 'Only image files up to 10 MB can be uploaded.';
    }
    if (!imageFiles.length) {
      return;
    }

    this.isUploading = true;
    this.statusMessage = '';
    this.errorMessage = '';

    forkJoin(imageFiles.map((file) => this.readFile(file))).subscribe({
      next: (images) => {
        forkJoin(images.map((image, index) =>
          this.contentService.addShowcaseItem({ name: imageFiles[index].name, image })
        )).subscribe({
          next: () => {
            this.statusMessage = `${images.length} poster${images.length === 1 ? '' : 's'} added to the showcase.`;
            this.isUploading = false;
            this.loadItems();
          },
          error: (error) => {
            this.errorMessage = error?.error?.message || 'The posters could not be uploaded.';
            this.isUploading = false;
            this.loadItems();
          }
        });
      },
      error: () => {
        this.errorMessage = 'The selected files could not be read.';
        this.isUploading = false;
      }
    });
  }

  deleteItem(item: ShowcaseItem): void {
    if (!window.confirm(`Remove "${item.name}" from the showcase?`)) {
      return;
    }

    this.contentService.deleteShowcaseItem(item.id).subscribe({
      next: () => {
        this.items = this.items.filter((entry) => entry.id !== item.id);
        this.statusMessage = 'Poster removed from the showcase.';
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'The poster could not be removed.';
      }
    });
  }

  private readFile(file: File): Observable<string> {
    return new Observable<string>((subscriber) => {
      const reader = new FileReader();
      reader.onload = () => {
        subscriber.next(String(reader.result));
        subscriber.complete();
      };
      reader.onerror = () => subscriber.error(reader.error);
      reader.readAsDataURL(file);
    });
  }
}
