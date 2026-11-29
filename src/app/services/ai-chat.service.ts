import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface AiChatResponse {
  reply: string;
  meta?: {
    cached?: boolean;
    source?: string;
    model?: string;
    fallbackUsed?: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AiChatService {
  private readonly endpoint = `${environment.apiUrl}/ai/chat`;

  constructor(private http: HttpClient) {}

  sendMessage(messages: ChatTurn[]): Observable<AiChatResponse> {
    return this.http.post<AiChatResponse>(this.endpoint, { messages });
  }
}
