import { Component, OnInit, OnDestroy, ViewEncapsulation, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ArticlesService } from '../shared/services/articles.service';
import { Page, MyArticle, Article } from '../modeles/interfaces.type';
import { isPlatformBrowser, NgIf, NgFor, DatePipe } from '@angular/common';
import { HeaderService } from '../shared/services/header.service';
import { CategoriesService } from '../shared/services/categories.service';
import { SafeHtmlPipe } from '../shared/pipes/safeHtmlPipe';
import ArticlesComponent from '../articles/articles.component';
import { CommentComponent } from '../shared/component/comment/comment.component';
import { RetrieveMailComponent } from '../shared/retrieve-mail/retrieve-mail.component';
import { SocialNetworkShareButtonsComponent } from '../social-network-share-buttons/social-network-share-buttons.component';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import { environment } from '../../environments/environment';
import { EMPTY, of, switchMap } from 'rxjs';
import { PreparedArticle, prepareArticle } from './article-content';

@Component({
    selector: 'app-article',
    templateUrl: './article.component.html',
    styleUrls: ['./article.component.css'],
    encapsulation: ViewEncapsulation.None,
    standalone: true,
    imports: [NgIf, NgFor, RouterLink, MatProgressBarModule, SocialNetworkShareButtonsComponent, RetrieveMailComponent, CommentComponent, ArticlesComponent, DatePipe, SafeHtmlPipe]
})
export default  class ArticleComponent implements OnInit, OnDestroy, Page {
  isBrowser: boolean;
  article: Article;

  articleName: string;
  articleContent: string = "Recherche en cours.";
  /** Contenu découpé (titre, début, fin) + sommaire : voir `prepareArticle`. */
  prepared: PreparedArticle = prepareArticle(this.articleContent);
  /** Titre de section visible à l'écran, pour surligner le sommaire. */
  activeHeadingId: string | null = null;
  private headingsObserver?: IntersectionObserver;
  articleRetrieve: boolean = false;
  failSave: boolean;
  loading: boolean;

  isLoadedFromArticle: boolean = false;

  /** Vrai pendant la petite transition de fermeture de la barre « guide gratuit ». */
  guideBarClosing = false;
  private guideBarTimer?: ReturnType<typeof setTimeout>;

  articleUrl: string;
  sharedArticleImg: string;

  constructor(
    @Inject(PLATFORM_ID) platformId: Object,
    private _Activatedroute:ActivatedRoute,
    private articlesService: ArticlesService,
    private _router: Router,
    public headerService: HeaderService,
    private categoriesService: CategoriesService,
    private zone: NgZone
    ) {
    this.isBrowser = isPlatformBrowser(platformId);
   }

  /**
   * Ferme la barre « guide gratuit » et retient la fermeture 7 jours (localStorage).
   * L'attribut data-guide-bar sur <html> est lu par la règle CSS qui masque la barre :
   * il est aussi posé très tôt par le script de index.html pour les visites suivantes.
   */
  closeGuideBar() {
    if (!this.isBrowser || this.guideBarClosing) {
      return;
    }
    this.guideBarClosing = true;
    try {
      localStorage.setItem('sp-guide-bar-closed-at', String(Date.now()));
    } catch { /* stockage indisponible : la barre reste fermée pour cette visite seulement */ }
    this.guideBarTimer = setTimeout(() => {
      document.documentElement.setAttribute('data-guide-bar', 'closed');
      this.guideBarClosing = false;
    }, 250);
  }

  ngOnInit() {
    this.loadArticle();
  }

  loadArticle(articleName?: string) {
    this.articleName = articleName? articleName : this._Activatedroute.snapshot.paramMap.get("articleName");
    this.setHead();
    this.getArticle();
  }

  getArticle() {
    this.loading = true;
    this.failSave = false;
    this.articleRetrieve = false;

    this.articlesService.getArticleContent(this.articleName).subscribe({
      next: data => {
        if (data) {
          this.setContent(data);
          this.articleRetrieve = true;
        } else {
          this.failSave = true;
        }
        this.loading = false;
      },
      error: err => {
        this.setContent(null);
        this.loading = false;
        this.failSave = true;
        this.scrollToTop();
      },
      complete: () => {
        this.scrollToTop();
      }});
  }

  get authorName(): string {
    const author = this.article?.author;
    return !author || author === 'Romain' ? 'Romain Geffrault' : author;
  }

  get isRomainAuthor(): boolean {
    return this.authorName === 'Romain Geffrault';
  }

  get articlePath(): string {
    return '/articles/' + this.articleName;
  }

  /** Date de mise à jour (format API « AAAA-MM-JJ hh:mm:ss »). */
  get updatedDate(): Date | null {
    const time = Date.parse(String(this.article?.dateModified ?? '').replace(' ', 'T'));
    return Number.isNaN(time) ? null : new Date(time);
  }

  /** Les liens du sommaire gardent un vrai href (SSR, clic molette) ; au clic, défilement doux. */
  scrollToHeading(event: MouseEvent, id: string) {
    if (!this.isBrowser || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
      return;
    }
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    event.preventDefault();
    // Refermer le sommaire mobile avant de défiler : sinon la page se décale pendant le défilement.
    (event.target as HTMLElement).closest('details')?.removeAttribute('open');
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    this.activeHeadingId = id;
  }

  ngOnDestroy() {
    clearTimeout(this.guideBarTimer);
    this.headingsObserver?.disconnect();
  }

  private setContent(html: string | null) {
    this.articleContent = html;
    this.prepared = prepareArticle(html);
    this.activeHeadingId = this.prepared.toc[0]?.id ?? null;
    this.observeHeadings();
  }

  /** Surligne dans le sommaire la section en cours de lecture (navigateur uniquement). */
  private observeHeadings() {
    this.headingsObserver?.disconnect();
    if (!this.isBrowser || typeof IntersectionObserver === 'undefined' || !this.prepared.toc.length) {
      return;
    }
    // Attendre que le nouveau HTML soit dans le DOM.
    setTimeout(() => {
      this.headingsObserver = new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {
          this.zone.run(() => this.activeHeadingId = (visible.target as HTMLElement).id);
        }
      }, { rootMargin: '-80px 0px -65% 0px' });
      this.prepared.toc
        .map(item => document.getElementById(item.id))
        .filter((element): element is HTMLElement => !!element)
        .forEach(element => this.headingsObserver!.observe(element));
    });
  }

  scrollToTop() {
    if(this.isBrowser) {
      window.scrollTo(0, 0);
    }
  }

  setHead() {
    this.articlesService.getArticleByName(this.articleName).pipe(
      switchMap(data => {
        if(!data) {
          this._router.navigateByUrl('404');
          return EMPTY;
        }

        return of(data);
      })
    ).subscribe({
      next: data => {
        this.article = new MyArticle (data.id, data.title, data.metaDesc, data.description, data.datePublished, data.dateModified, data.img, data.imgTitle, data.articleName, data.categories, data.author);
        if (!this.articlesService.loadFromArticles) {
          this.categoriesService.setCurrentArticleCategories(this.article.categories);
        }
        this.headerService.handleTitleAndMeta(this.article.title, this.article.metaDesc);
        this.createStructuredData();
        this.sharedArticleImg = environment.serverConfig.imgPath + this.articleName + 'img1/xm.jpg';
        this.headerService.createOpenGraphMeta(this.article.title, this.article.description, this.sharedArticleImg)
      },
      error: error => console.error('Une erreur est survenue à la récupération des articles !', error)
      });
  }

  createStructuredData() {
    // Use of literal expression
    const structuredData = `{
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": "https://sommeilprofond.fr/articles/${this.article.articleName}"
      },
      "headline": "${this.article.title}",
      "image": [
        "https://sommeilprofond.fr/sleeping-bs/img/${this.article.img}/structuredData/11.jpg",
        "https://sommeilprofond.fr/sleeping-bs/img/${this.article.img}/structuredData/43.jpg",
        "https://sommeilprofond.fr/sleeping-bs/img/${this.article.img}/structuredData/169.jpg"
       ],
      "datePublished": "${this.article.datePublished.replace(' ', 'T')}",
      "dateModified": "${this.article.dateModified.replace(' ', 'T')}",
      "author": {
        "@type": "Person",
        "name": "Romain"
      },
       "publisher": {
        "@type": "Organization",
        "name": "Sommeil Profond",
        "logo": {
          "@type": "ImageObject",
          "url": "https://sommeilprofond.fr/assets/logo/favicon.png"
        }
      },
      "description": "${this.article.description}"
    }`;
    this.headerService.createStructuredData(structuredData);
  }

  onLoadArticle(articleName?: string) {
    this.articlesService.loadFromArticles = !!articleName;
    this.loadArticle(articleName);
  }
}
