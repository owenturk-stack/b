export class SeoService {
  private title: string;
  private description: string;

  constructor() {
    this.title = 'Brandlift - PR & Social Media Agency';
    this.description = 'Brandlift is a leading PR and social media agency that helps brands elevate their presence and engage with their audience.';
  }

  setTitle(newTitle: string): void {
    this.title = newTitle;
    document.title = this.title;
  }

  setDescription(newDescription: string): void {
    this.description = newDescription;
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', this.description);
    }
  }

  getTitle(): string {
    return this.title;
  }

  getDescription(): string {
    return this.description;
  }
}