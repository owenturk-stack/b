export interface ArticleModel {
    id: number;
    title: string;
    content: string;
    author: string;
    publishedDate: Date;
    tags: string[];
}