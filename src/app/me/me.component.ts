import { Component, OnInit } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Page } from '../modeles/interfaces.type';
import { HeaderService } from '../shared/services/header.service';
import { RetrieveMailComponent } from '../shared/retrieve-mail/retrieve-mail.component';
import { QUIZZES } from '../shared/quizzes';

interface Fact {
  value: string;
  label: string;
}

interface Chapter {
  kicker: string;
  title: string;
  illustration: string;
  paragraphs: string[];
  highlight?: string;
}

interface Principle {
  title: string;
  text: string;
}

const ILLUSTRATIONS = '/assets/illustrations/';

/** Page `/a-propos` : l'histoire de Romain, ancien insomniaque, et sa façon d'aider. */
@Component({
    selector: 'app-me',
    templateUrl: './me.component.html',
    styleUrls: ['./me.component.scss'],
    standalone: true,
    imports: [NgFor, NgIf, RouterLink, RetrieveMailComponent]
})
export default class MeComponent implements OnInit, Page {

  title = "Qui suis-je ? Romain 20 ans d'insomnie & Pourquoi je peux t'aider";
  metaDesc = "Je te présente qui je suis, mon expérience avec l'insomnie et pourquoi j'ai monté ce blog sur le sommeil.";

  readonly facts: Fact[] = [
    { value: '≈ 20 ans', label: "d'insomnie" },
    { value: "Jusqu'à 7", label: 'réveils par nuit' },
    { value: 'Octobre 2018', label: 'ma première nuit complète' },
  ];

  readonly chapters: Chapter[] = [
    {
      kicker: 'Avant',
      title: 'Des nuits hachées',
      illustration: `${ILLUSTRATIONS}a-propos-nuits.svg`,
      paragraphs: [
        "D'aussi loin que je me souvienne, j'ai toujours eu des problèmes de sommeil. Au moindre bruit, je me réveillais, parfois jusqu'à 7 fois par nuit. Il me fallait souvent plusieurs heures pour me rendormir, et c'était encore pire pendant les périodes stressantes, comme les examens.",
        "À chaque réveil, je regardais l'heure et je calculais le temps de sommeil qu'il me restait. Plus la nuit avançait, plus l'angoisse montait. Je me voyais déjà, le lendemain matin, tiré du lit par le réveil et fatigué pour toute la journée.",
      ],
      highlight: 'Pourtant, je faisais comme tout le monde. Mais eux passaient leurs nuits à dormir profondément.',
    },
    {
      kicker: 'La recherche',
      title: 'Des conseils qui ne marchaient pas',
      illustration: `${ILLUSTRATIONS}a-propos-recherches.svg`,
      paragraphs: [
        "J'ai d'abord demandé des conseils autour de moi. Je les appliquais, encore et encore… sans résultat. Puis j'ai cherché sur Internet : des conseils lancés sans explication, sans méthode concrète. Encore un échec.",
        "J'en ai eu marre. J'ai acheté des livres sur le sommeil et je me suis plongé dans les études scientifiques. J'ai pris des notes, puis j'ai construit un plan.",
        "Quand je l'ai présenté à mon entourage, personne n'y croyait. Mais personne autour de moi n'avait fait de recherches sur le sujet : j'ai décidé d'essayer quand même.",
      ],
    },
    {
      kicker: 'Le déclic',
      title: 'Octobre 2018 : ma première nuit complète',
      illustration: `${ILLUSTRATIONS}a-propos-premiere-nuit.svg`,
      paragraphs: [
        "Un soir, j'ai suivi le plan à la lettre, étape par étape. À 23 h 30, je suis allé me coucher. Je me suis réveillé le lendemain matin… à 6 h.",
        "Aujourd'hui, je passe mes nuits à dormir profondément, et je me réveille en pleine forme le matin, sans réveil.",
      ],
      highlight: "Six heures d'affilée à dormir profondément : quel bonheur !",
    },
  ];

  readonly questions: string[] = [
    "Tu as du mal à t'endormir le soir ?",
    'Tu te réveilles plusieurs fois par nuit ?',
    'Tu mets du temps à te rendormir après un réveil ?',
    'Tu as du mal à te réveiller le matin ?',
    "Tu manques d'énergie dans la journée ?",
    'Tu te sens toujours fatigué ?',
    'Tu bois plusieurs tasses de café ?',
    'Tu rattrapes ton sommeil en retard le week-end ?',
    'Tu penses pouvoir améliorer la qualité de ton sommeil ?',
    "Tu veux avoir plus d'énergie dans la journée ?",
  ];

  readonly principles: Principle[] = [
    { title: 'Naturellement', text: 'Ici, je ne te conseillerai ni médicament, ni somnifère. Tu amélioreras la qualité de ton sommeil naturellement.' },
    { title: 'Avec une méthode', text: "Les conseils lancés sans explication ne m'ont jamais aidé. Je t'explique le pourquoi, et je te donne un plan concret à suivre." },
    { title: 'Pour tout le monde', text: 'Les spécialistes du sommeil sont unanimes : tout le monde peut retrouver un sommeil de qualité. Toi aussi, tu as droit à un sommeil profond.' },
  ];

  readonly quizzes = QUIZZES;

  constructor(
    public headerService: HeaderService
  ) { }

  ngOnInit() {
    this.headerService.handleTitleAndMeta(this.title, this.metaDesc);
  }
}
