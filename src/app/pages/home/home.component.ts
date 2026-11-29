import { Component, OnInit } from '@angular/core';
import { CheckoutPlan } from '../../models/checkout.model';
import { CheckoutService } from '../../services/checkout.service';

interface Stat {
  value: string;
  label: string;
}

interface Service {
  name: string;
  description: string;
  deliverables: string[];
  accent: string;
}

interface CaseStudy {
  name: string;
  category: string;
  summary: string;
  metrics: Stat[];
  palette: string;
}

interface Plan {
  id: string;
  name: string;
  price: string;
  originalPrice?: string;
  trialPrice?: string;
  trialNote?: string;
  description: string;
  featured: boolean;
  badge?: string;
  features: string[];
}

interface FaqItem {
  question: string;
  answer: string;
}

interface ProcessStep {
  step: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  constructor(private checkoutService: CheckoutService) {}

  ngOnInit(): void {
    this.checkoutService.getPlans().subscribe({
      next: (plans) => this.applyPlanPricing(plans.plans),
      error: (message: string) => console.error('Unable to load current pricing:', message)
    });
  }

  readonly heroStats: Stat[] = [
    { value: 'hero.stats.0.value', label: 'hero.stats.0.label' },
    { value: 'hero.stats.1.value', label: 'hero.stats.1.label' },
    { value: 'hero.stats.2.value', label: 'hero.stats.2.label' }
  ];

  readonly services: Service[] = [
    {
      name: 'Social Media Setup',
      description: 'We set up your social channels so your business looks professional and ready for customers.',
      deliverables: [
        'Complete setup for Meta, Instagram, and TikTok business profiles',
        'Clean bio writing with contact details and service highlights',
        'Brand-consistent profile image, cover visuals, and account formatting'
      ],
      accent: 'from-brand-accent/25 to-transparent'
    },
    {
      name: 'Graphic Design',
      description: 'We design marketing visuals that help your business stand out online and offline.',
      deliverables: [
        'Professionally designed posters and flyers for promotions',
        'Custom social media graphics sized for each platform',
        'Consistent visual style that matches your brand look and message'
      ],
      accent: 'from-brand-violet/25 to-transparent'
    },
    {
      name: 'Public Relations',
      description: 'We help you improve how customers experience your business and how they talk about it.',
      deliverables: [
        'Checking customer experience through feedback and review monitoring',
        'Monthly summary of what customers are saying and where to improve',
        'Simple communication recommendations to build trust and reputation'
      ],
      accent: 'from-cyan-400/20 to-transparent'
    }
  ];

  readonly caseStudies: CaseStudy[] = [
    {
      name: 'Fintech Launch Sprint',
      category: 'PR + Launch Strategy',
      summary: 'We repositioned a fast-growing fintech around trust and category clarity, then amplified it with a launch sequence across media, founder channels, and owned assets.',
      metrics: [
        { value: '500k+', label: 'Reach' },
        { value: '+240%', label: 'Inbound growth' }
      ],
      palette: 'from-brand-accent/30 via-brand-violet/20 to-transparent'
    },
    {
      name: 'Retail Rebrand Momentum',
      category: 'Social + Identity',
      summary: 'A legacy retail business needed modern authority. We rebuilt the social narrative, sharpened the voice, and introduced a visual rollout that lifted engagement.',
      metrics: [
        { value: '3.2x', label: 'Engagement rate' },
        { value: '+61%', label: 'Follower growth' }
      ],
      palette: 'from-fuchsia-500/30 via-brand-accent/10 to-transparent'
    },
    {
      name: 'B2B Authority Engine',
      category: 'Thought Leadership',
      summary: 'We turned complex expertise into executive narratives, recurring editorial themes, and founder-led publishing that improved pipeline quality.',
      metrics: [
        { value: '27', label: 'Tier-one placements' },
        { value: '+34%', label: 'Sales-qualified leads' }
      ],
      palette: 'from-cyan-400/25 via-brand-accent/10 to-transparent'
    }
  ];

  plans: Plan[] = [
    {
      id: 'starter',
      name: 'Starter Plan',
      price: '€49.99',
      originalPrice: '€49.99',
      trialPrice: '€0.99',
      trialNote: 'for the first month to try us',
      description: 'The Foundation: a clean and professional online presence for new businesses.',
      featured: false,
      badge: 'The Foundation',
      features: [
        'Done-for-you social profile setup (Meta, Instagram, TikTok)',
        'Clean bios and consistent branding setup',
        '1 custom-designed digital poster or graphic each month'
      ]
    },
    {
      id: 'growth',
      name: 'Growth Plan',
      price: '€99.99',
      description: 'Most Popular: consistent posting and customer feedback collection without extra workload.',
      featured: true,
      badge: 'Most Popular',
      features: [
        'Everything in Starter Plan',
        '4 to 6 scheduled social media posts per month',
        '2 printable poster designs per month',
        'Automated customer feedback form setup (Google Forms or Tally)'
      ]
    },
    {
      id: 'premium',
      name: 'Premium Plan',
      price: '€199.99',
      description: 'The Best Value: full support with higher content volume and monthly recommendations.',
      featured: false,
      badge: 'Best Value',
      features: [
        'Everything in Growth Plan',
        '10 to 12 scheduled social media posts per month',
        'Up to 5 custom poster or flyer designs',
        'Monthly feedback summary with practical relationship recommendations'
      ]
    }
  ];

  private applyPlanPricing(currentPlans: CheckoutPlan[]): void {
    this.plans = this.plans.map((plan) => {
      const currentPlan = currentPlans.find((entry) => entry.id === plan.id);
      if (!currentPlan) {
        return plan;
      }

      return {
        ...plan,
        price: this.formatPrice(currentPlan.monthlyPriceEuro),
        originalPrice: currentPlan.trialPriceEuro !== null
          ? this.formatPrice(currentPlan.monthlyPriceEuro)
          : undefined,
        trialPrice: currentPlan.trialPriceEuro !== null
          ? this.formatPrice(currentPlan.trialPriceEuro)
          : undefined
      };
    });
  }

  private formatPrice(price: number): string {
    return `€${price.toFixed(2)}`;
  }

  readonly processSteps: ProcessStep[] = [
    {
      step: '01',
      title: 'Assess the gap',
      description: 'We review your positioning, audience, and current brand presence to identify what is helping or holding you back.'
    },
    {
      step: '02',
      title: 'Build the system',
      description: 'We create the content, design, and communication plan needed to present your business with more clarity and consistency.'
    },
    {
      step: '03',
      title: 'Keep momentum going',
      description: 'We turn the strategy into a simple rollout plan so your team can keep showing up with more confidence and less guesswork.'
    }
  ];

  readonly faqs: FaqItem[] = [
    {
      question: 'How quickly can Brandlift start?',
      answer: 'Most retainers begin within 10 business days. We use that window to align messaging, gather context, and prepare the first 30-day sprint.'
    },
    {
      question: 'Do you work as an external team or alongside internal marketing?',
      answer: 'Both. We often act as a senior strategic layer for in-house teams, founders, and consultants who need stronger narrative and execution discipline.'
    },
    {
      question: 'What does success look like in the first 90 days?',
      answer: 'The first quarter is about sharper positioning, faster content velocity, better media readiness, and early proof in reach, engagement, and inbound quality.'
    },
    {
      question: 'Can you support launches or time-sensitive campaigns?',
      answer: 'Yes. Brandlift can run focused launch sprints, executive visibility programs, and reputation-sensitive communications when timing matters most.'
    }
  ];

  openFaqIndex = 0;

  toggleFaq(index: number): void {
    this.openFaqIndex = this.openFaqIndex === index ? -1 : index;
  }
}