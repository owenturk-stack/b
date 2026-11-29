import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { LanguageService } from '../../services/language.service';

type SupportedLanguage = 'nl' | 'fr' | 'en';

interface HeroServiceCard {
  title: string;
  description: string;
}

interface HeroContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCta: string;
  primaryCtaRoute: string;
  secondaryCta: string;
  secondaryCtaHref: string;
  trustLine: string;
  services: HeroServiceCard[];
}

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hero.component.html'
})
export class HeroComponent implements OnInit, OnDestroy {
  currentLanguage: SupportedLanguage = 'nl';

  private readonly contentByLanguage: Record<SupportedLanguage, HeroContent> = {
    nl: {
      eyebrow: 'Lokale groei voor Belgische KMO\'s',
      title: 'Meer lokale klanten en zichtbaarheid voor jouw zaak.',
      subtitle:
        'Brandlift helpt Belgische KMO\'s om lokaal op te vallen met krachtige social media en regionale PR-strategieen.',
      primaryCta: 'Gratis adviesgesprek',
      primaryCtaRoute: '/contact',
      secondaryCta: 'Bekijk onze aanpak',
      secondaryCtaHref: '#services',
      trustLine: 'Vertrouwd door lokale ondernemers in Vlaanderen en Wallonie',
      services: [
        {
          title: 'Regionale Zichtbaarheid',
          description: 'Doelgerichte campagnes in jouw eigen regio of stad, zodat je sneller opvalt bij lokale klanten.'
        },
        {
          title: 'Social Media Beheer',
          description: 'Aantrekkelijke content en visuals die voor jou gepost worden, zonder dat jij er dagelijks tijd aan verliest.'
        },
        {
          title: 'Lokale Community PR',
          description: 'Samenwerkingen en verhalen die resoneren in jouw buurt en jouw zaak een herkenbaar gezicht geven.'
        }
      ]
    },
    fr: {
      eyebrow: 'Croissance locale pour les PME belges',
      title: 'Plus de clients locaux et plus de visibilite pour votre entreprise.',
      subtitle:
        'Brandlift aide les PME belges a se demarquer localement grace a des reseaux sociaux efficaces et des strategies PR regionales.',
      primaryCta: 'Conseil gratuit',
      primaryCtaRoute: '/contact',
      secondaryCta: 'Voir notre approche',
      secondaryCtaHref: '#services',
      trustLine: 'La confiance des entrepreneurs locaux en Flandre et en Wallonie',
      services: [
        {
          title: 'Visibilite Regionale',
          description: 'Des campagnes ciblees dans votre region ou votre ville pour attirer davantage de clients proches de chez vous.'
        },
        {
          title: 'Gestion des Reseaux Sociaux',
          description: 'Du contenu et des visuels attractifs publies pour vous, afin de gagner du temps chaque semaine.'
        },
        {
          title: 'PR Communautaire Locale',
          description: 'Des collaborations et des histoires qui trouvent un echo dans votre quartier et renforcent votre notoriete locale.'
        }
      ]
    },
    en: {
      eyebrow: 'Local growth for Belgian SMEs',
      title: 'More local customers and stronger visibility for your business.',
      subtitle:
        'Brandlift helps Belgian SMEs stand out locally with effective social media and regional PR strategies.',
      primaryCta: 'Free strategy call',
      primaryCtaRoute: '/contact',
      secondaryCta: 'See our approach',
      secondaryCtaHref: '#services',
      trustLine: 'Trusted by local business owners across Flanders and Wallonia',
      services: [
        {
          title: 'Regional Visibility',
          description: 'Targeted campaigns in your own city or region to get noticed faster by nearby customers.'
        },
        {
          title: 'Social Media Management',
          description: 'Engaging content and visuals posted for you, so you can focus on running your business.'
        },
        {
          title: 'Local Community PR',
          description: 'Partnerships and stories that resonate in your area and keep your brand top of mind.'
        }
      ]
    }
  };

  private languageSubscription?: Subscription;

  constructor(private readonly languageService: LanguageService) {}

  get content(): HeroContent {
    return this.contentByLanguage[this.currentLanguage] ?? this.contentByLanguage.en;
  }

  ngOnInit(): void {
    const initial = this.languageService.getCurrentLanguage();
    this.currentLanguage = this.toSupportedLanguage(initial);

    this.languageSubscription = this.languageService.currentLanguage$.subscribe((lang) => {
      this.currentLanguage = this.toSupportedLanguage(lang);
    });
  }

  ngOnDestroy(): void {
    this.languageSubscription?.unsubscribe();
  }

  private toSupportedLanguage(lang: string): SupportedLanguage {
    if (lang === 'nl' || lang === 'fr' || lang === 'en') {
      return lang;
    }

    return 'en';
  }
}
