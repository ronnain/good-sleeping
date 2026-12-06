import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Page } from '../modeles/interfaces.type';
import { HeaderService } from '../shared/services/header.service';
import { RetrieveMailComponent } from '../shared/retrieve-mail/retrieve-mail.component';
import { LogoComponent } from '../shared/component/logo/logo.component';

interface GuideStep {
  time: string;
  label: string;
}

interface GuideChapter {
  title: string;
  text: string;
}

interface Reassurance {
  icon: 'gift' | 'mail' | 'exit' | 'lock';
  title: string;
  text: string;
}

/** Page `/bonus` : inscription au guide gratuit « Le Guide du Bon Dormeur ». */
@Component({
    selector: 'app-landing-page',
    templateUrl: './landing-page.component.html',
    styleUrls: ['./landing-page.component.scss'],
    standalone: true,
    imports: [NgFor, NgIf, RouterLink, RetrieveMailComponent, LogoComponent]
})
export default class LandingPageComponent implements OnInit, Page {

  bonusTitle = "Guide du Bon Dormeur : Programme pour retrouver un sommeil de qualité";
  metaDesc = "Télécharge gratuitement le Guide du Bon Dormeur : une journée type, heure par heure, pour retrouver un sommeil de qualité.";

  /** Extrait de la page « Ta journée idéale en un coup d'œil » du guide. */
  readonly day: GuideStep[] = [
    { time: '7 h 00', label: 'Réveil' },
    { time: 'Avant 8 h', label: 'Petit-déjeuner protéiné' },
    { time: '12 h 00', label: 'Déjeuner' },
    { time: '13 h 00', label: 'Pas de café, une pause détente' },
    { time: '16 h 00', label: 'Collation' },
    { time: '17 h 00', label: 'Activité physique' },
    { time: '19 h 00', label: 'Dîner léger' },
  ];

  readonly chapters: GuideChapter[] = [
    { title: 'Ta journée idéale, heure par heure', text: 'Le programme complet, de 7 h à 23 h 30, et trois règles pour réussir.' },
    { title: 'Matin, après-midi, soir, coucher', text: "Chaque moment détaillé, avec des exemples concrets de repas, d'activités et de rituels pour s'endormir." },
    { title: 'Ta routine, à ta mesure', text: 'Café, écrans, lumière du jour, travail tardif : les facteurs à observer pour adapter le programme à ta vie.' },
    { title: 'Ta première semaine, à imprimer', text: 'Un tableau pour cocher tes habitudes jour après jour et noter comment tu as dormi.' },
  ];

  readonly reassurances: Reassurance[] = [
    { icon: 'gift', title: '100 % gratuit', text: "Pas de carte bancaire, pas d'engagement." },
    { icon: 'mail', title: 'Reçu en quelques minutes', text: 'Le guide (PDF de 10 pages) arrive dans ta boîte mail.' },
    { icon: 'exit', title: 'Désinscription en 1 clic', text: 'Un lien de désabonnement dans chaque e-mail.' },
    { icon: 'lock', title: 'Tes données respectées', text: "Ton e-mail sert à t'envoyer le guide, les nouveaux articles et parfois des offres, dans le respect du RGPD." },
  ];

  private isBrowser = false;

  constructor(
    public headerService: HeaderService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit() {
    this.headerService.handleTitleAndMeta(this.bonusTitle, this.metaDesc);
  }

  /** Les boutons du bas de page ramènent au formulaire et placent le curseur sur « Prénom ». */
  scrollToForm() {
    if (!this.isBrowser) {
      return;
    }
    const form = document.getElementById('guide-form');
    form?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const firstField = form?.querySelector<HTMLInputElement>('input[name="firstName"]');
    setTimeout(() => firstField?.focus({ preventScroll: true }), 400);
  }
}
