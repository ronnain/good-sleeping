import { Component, OnInit } from '@angular/core';
import { DatePipe, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Article, Page } from '../modeles/interfaces.type';
import { HeaderService } from '../shared/services/header.service';
import { ArticlesService } from '../shared/services/articles.service';
import { RetrieveMailComponent } from '../shared/retrieve-mail/retrieve-mail.component';
import { AnimateThatDirective } from '../shared/directives/animation.directive';
import { LogoComponent } from '../shared/component/logo/logo.component';
import { environment } from '../../environments/environment';
import { QUIZZES, QuizLink } from '../shared/quizzes';
import { articleCategoryLabel, articleIllustration } from '../shared/illustrations/article-illustration';

interface StartTile {
  label: string;
  category: string;
  categoryLabel: string;
  icon: 'clock' | 'moon' | 'battery' | 'wave';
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

  /** « Par où commencer ? » : chaque tuile ouvre la liste filtrée sur une catégorie. */
  readonly startTiles: StartTile[] = [
    { label: "Je n'arrive pas à m'endormir", category: 'insomnie', categoryLabel: 'Insomnies', icon: 'clock' },
    { label: 'Je me réveille la nuit', category: 'troubles', categoryLabel: 'Troubles du sommeil', icon: 'moon' },
    { label: 'Je suis épuisé au réveil', category: 'hygiene', categoryLabel: 'Comment bien dormir', icon: 'battery' },
    { label: 'Je ronfle, apnée du sommeil ?', category: 'apnee', categoryLabel: 'Apnées du sommeil', icon: 'wave' },
  ];

  readonly quizzes: QuizLink[] = QUIZZES;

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
    return articleCategoryLabel(article);
  }

  /** Illustration sans texte (les anciennes vignettes avaient le titre incrusté). */
  illustration(article: Article): string {
    return articleIllustration(article);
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
