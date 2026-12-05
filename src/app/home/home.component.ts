import { Component, OnInit } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Article, Page } from '../modeles/interfaces.type';
import { CATEGORIES } from '../modeles/categories-list.type';
import { HeaderService } from '../shared/services/header.service';
import { ArticlesService } from '../shared/services/articles.service';
import { RetrieveMailComponent } from '../shared/retrieve-mail/retrieve-mail.component';
import { AnimateThatDirective } from '../shared/directives/animation.directive';
import { LogoComponent } from '../shared/component/logo/logo.component';
import { environment } from '../../environments/environment';

interface StartTile {
  label: string;
  category: string;
  categoryLabel: string;
  icon: 'clock' | 'moon' | 'battery' | 'wave';
}

interface QuizLink {
  path: string;
  title: string;
  hint: string;
}

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss'],
    standalone: true,
    imports: [AnimateThatDirective, RetrieveMailComponent, RouterLink, NgFor, NgIf, DatePipe, LogoComponent]
})
export default class HomeComponent implements OnInit, Page {

  title = "Le blog pour retrouver un sommeil réparateur et être en pleine forme"
  metaDesc = "Ton guide du sommeil pour être en pleine forme. Dans chaque publication, je t'apprends à bien dormir et je réponds à toutes tes questions.";
  shareImg = environment.siteUrl + "/assets/img/homeBanniere/xl.jpg";
  imgPath = environment.serverConfig.imgPath;

  /** « Par où commencer ? » : chaque tuile ouvre la liste filtrée sur une catégorie. */
  readonly startTiles: StartTile[] = [
    { label: "Je n'arrive pas à m'endormir", category: 'insomnie', categoryLabel: 'Insomnies', icon: 'clock' },
    { label: 'Je me réveille la nuit', category: 'troubles', categoryLabel: 'Troubles du sommeil', icon: 'moon' },
    { label: 'Je suis épuisé au réveil', category: 'hygiene', categoryLabel: 'Comment bien dormir', icon: 'battery' },
    { label: 'Je ronfle, apnée du sommeil ?', category: 'apnee', categoryLabel: 'Apnées du sommeil', icon: 'wave' },
  ];

  readonly quizzes: QuizLink[] = [
    { path: '/articles/test-chronotype-animal', title: 'Chronotype animal', hint: 'Lion, ours, loup ou dauphin ?' },
    { path: '/articles/test-depistage-apnee-sommeil', title: "Dépistage de l'apnée", hint: '13 questions' },
    { path: '/articles/test-severite-insomnie', title: "Sévérité de l'insomnie", hint: 'Où en es-tu vraiment ?' },
    { path: '/articles/test-chronotype', title: 'Test chronotype', hint: 'Plutôt du matin ou du soir ?' },
  ];

  latestArticles: Article[] = [];
  articlesCount = 0;

  constructor(
    public headerService: HeaderService,
    private articlesService: ArticlesService
    ) { }

  ngOnInit() {
    this.headerService.handleTitleAndMeta(this.title, this.metaDesc);
    this.headerService.createOpenGraphMeta(this.title, this.metaDesc, this.shareImg, 'website');

    this.articlesService.getAllArticles().subscribe({
      next: (articles: Article[] | unknown) => {
        if (!Array.isArray(articles)) {
          return;
        }
        this.articlesCount = articles.length;
        this.latestArticles = [...articles]
          .sort((a, b) => this.toTime(b.datePublished) - this.toTime(a.datePublished))
          .slice(0, 3);
      },
      error: () => this.latestArticles = []
    });
  }

  categoryLabel(article: Article): string {
    const first = String(article.categories ?? '').split(',')[0]?.trim();
    return CATEGORIES.find(category => category.categoryName === first)?.label ?? 'Article';
  }

  /** Les dates de l'API sont au format « AAAA-MM-JJ hh:mm:ss ». */
  toDate(value: string): Date | null {
    const time = this.toTime(value);
    return time ? new Date(time) : null;
  }

  private toTime(value: string): number {
    const time = Date.parse(String(value ?? '').replace(' ', 'T'));
    return Number.isNaN(time) ? 0 : time;
  }
}
