import { Component, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { AiChatService, ChatTurn } from '../../services/ai-chat.service';

interface Message {
  from: 'bot' | 'user';
  text: string;
}

interface QuickReply {
  label: string;
  key: string;
}

@Component({
  selector: 'app-chat-bot',
  templateUrl: './chat-bot.component.html',
  styleUrls: ['./chat-bot.component.scss']
})
export class ChatBotComponent implements AfterViewChecked {
  @ViewChild('messageList') private messageList!: ElementRef<HTMLDivElement>;

  isOpen = false;
  view: 'chat' | 'email' = 'chat';

  // Email form fields
  emailName = '';
  emailFrom = '';
  emailMessage = '';
  emailSent = false;
  userInput = '';
  isReplying = false;

  messages: Message[] = [
    {
      from: 'bot',
      text: 'Hi! 👋 I\'m the BrandLift assistant. Ask me anything or pick a topic below.'
    }
  ];

  quickReplies: QuickReply[] = [
    { label: 'How quickly can you start?', key: 'start' },
    { label: 'What plans do you offer?', key: 'plans' },
    { label: 'Can you support launches?', key: 'launches' },
    { label: 'Do you work with internal teams?', key: 'internal' },
    { label: 'How does pricing work?', key: 'pricing' },
    { label: '✉️ Send us an email', key: 'email' }
  ];

  private readonly faqAnswers: Record<string, string> = {
    start: 'Most retainers begin within 10 business days. We use that window to align messaging, gather context, and prepare the first 30-day sprint.',
    plans: 'We offer three monthly plans:\n\n• Starter (€49.99 / €0.99 first month) — social profile setup + 1 graphic/month\n• Growth (€99.99) — 4–6 posts, 2 poster designs + feedback form\n• Premium (€199.99) — 10–12 posts, up to 5 designs + monthly strategy summary',
    launches: 'Yes! BrandLift can run focused launch sprints, executive visibility programs, and reputation-sensitive communications when timing matters most.',
    internal: 'Both. We often act as a senior strategic layer for in-house teams, founders, and consultants who need stronger narrative and execution discipline.',
    pricing: 'Our plans start from €0.99 for the first month (Starter), then €49.99/mo. Growth is €99.99/mo and Premium is €199.99/mo. All plans are month-to-month with no long-term commitment.'
  };

  private shouldScroll = false;

  constructor(private aiChatService: AiChatService) {}

  toggle(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.shouldScroll = true;
    }
  }

  close(): void {
    this.isOpen = false;
  }

  handleQuickReply(reply: QuickReply): void {
    if (reply.key === 'email') {
      this.view = 'email';
      return;
    }

    const answer = this.faqAnswers[reply.key];
    if (answer) {
      this.messages.push({ from: 'user', text: reply.label });
      setTimeout(() => {
        this.messages.push({ from: 'bot', text: answer });
        this.shouldScroll = true;
      }, 300);
      this.shouldScroll = true;
      return;
    }

    this.sendMessage(reply.label);
  }

  submitChat(): void {
    this.sendMessage(this.userInput);
  }

  private sendMessage(rawText: string): void {
    const content = String(rawText || '').trim();
    if (!content || this.isReplying) {
      return;
    }

    this.messages.push({ from: 'user', text: content });
    this.userInput = '';
    this.isReplying = true;
    this.shouldScroll = true;

    const history = this.toChatTurns();

    this.aiChatService.sendMessage(history).subscribe({
      next: (response) => {
        const reply = String(response?.reply || '').trim();
        this.messages.push({
          from: 'bot',
          text: reply || 'I could not generate a reply just now. Please try again.'
        });
        this.isReplying = false;
        this.shouldScroll = true;
      },
      error: () => {
        this.messages.push({
          from: 'bot',
          text: 'I am temporarily unavailable. Please try again in a moment or email brandlift.customerservice@gmail.com.'
        });
        this.isReplying = false;
        this.shouldScroll = true;
      }
    });
  }

  private toChatTurns(): ChatTurn[] {
    return this.messages
      .slice(-10)
      .map((message) => ({
        role: message.from === 'user' ? 'user' : 'assistant',
        content: message.text
      }));
  }

  submitEmail(): void {
    const subject = encodeURIComponent(`Website enquiry from ${this.emailName}`);
    const body = encodeURIComponent(
      `Name: ${this.emailName}\nEmail: ${this.emailFrom}\n\nMessage:\n${this.emailMessage}`
    );
    const mailto = `mailto:brandlift.customerservice@gmail.com?subject=${subject}&body=${body}`;

    if (typeof window !== 'undefined') {
      window.location.href = mailto;
    }

    this.emailSent = true;
    setTimeout(() => {
      this.view = 'chat';
      this.emailSent = false;
      this.emailName = '';
      this.emailFrom = '';
      this.emailMessage = '';
      this.messages.push({ from: 'bot', text: 'Your email has been prepared. We\'ll get back to you within 1 business day!' });
      this.shouldScroll = true;
    }, 1500);
  }

  backToChat(): void {
    this.view = 'chat';
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll && this.messageList) {
      this.messageList.nativeElement.scrollTop = this.messageList.nativeElement.scrollHeight;
      this.shouldScroll = false;
    }
  }
}
