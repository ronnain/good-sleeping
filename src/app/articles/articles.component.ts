import { Component, OnInit, Input, Output, EventEmitter, SimpleChanges, OnChanges, OnDestroy, Inject, PLATFORM_ID, ElementRef } from '@angular/core';
import { isPlatformBrowser, NgIf, NgFor, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Article, Page } from '../modeles/interfaces.type';
import { ArticlesService } from '../shared/services/articles.service';
import { HeaderService } from '../shared/services/header.service';
import { CATEGORIES } from '../modeles/categories-list.type';
import { CategoriesService } from '../shared/services/categories.service';
import { Categories } from '../modeles/categories.dto';
import { CategoryNameEnum, CategoryNameKeys } from '../modeles/category.type';
import { articleCategoryLabel, articleIllustration, hasCategory, listIllustrations } from '../shared/illustrations/article-illustration';
import { QUIZZES } from '../shared/quizzes';

interface CategoryFilter extends Categories {
  count: number;
}

/**
 * Liste des articles.
 * - Page `/articles` : en-tête, filtres par catégorie (`?categorie=`),
 *   grille paginée (`?page=`, bouton « Voir plus »), tests et guide mis en avant.
 * - Intégrée dans un article ou un test (`currentArticleName`) : bloc « À lire aussi »,
 *   la grille seule.
 */
@Component({
    selector: 'app-articles',
    templateUrl: './articles.component.html',
    styleUrls: ['./articles.component.scss'],
    standalone: true,
    imports: [NgIf, NgFor, RouterLink, DatePipe]
})
export default class ArticlesComponent implements OnInit, OnChanges, OnDestroy, Page {

  title: string = "Les meilleurs articles et conseils pour retrouver le sommeil.";
  metaDesc = "Liste des meilleurs articles, guides et conseils pour retrouver le sommeil.";

  /** Nombre d'articles affichés par « page » (le bouton « Voir plus » en ajoute autant). */
  readonly pageSize = 12;
  /** Position de la carte « Guide gratuit » dans la grille. */
  readonly guideCardAfter = 6;

  failSave: boolean = false;
  loading: boolean = false;

  @Input()
  articlesName: string[];

  @Input()
  currentArticleName: string;

  @Input()
  hideDescription: boolean = false;

  @Output()
  loadArticleEvent = new EventEmitter<string>();

  articles: Article[] = [];
  private illustrations = new Map<string, string>();
  filters: CategoryFilter[] = [];
  selectedCategory: CategoryNameKeys = CategoryNameEnum.all;
  page = 1;

  readonly quizzes = QUIZZES;
  readonly skeletons = [1, 2, 3, 4, 5, 6];

  isDisplayOnArticlePage: boolean = false;

  private isBrowser = false;
  private focusFrom: number | null = null;
  private subscriptions = new Subscription();

  constructor(
    private articlesService: ArticlesService,
    public headerService: HeaderService,
    private categoriesService: CategoriesService,
    private route: ActivatedRoute,
    private host: ElementRef<HTMLElement>,
    @Inject(PLATFORM_ID) platformId: Object
    ) {
      this.isBrowser = isPlatformBrowser(platformId);
    }

  ngOnInit() {
    // Page principale, sinon le composant est appelé dans un article ou un test
    this.isDisplayOnArticlePage = !!this.currentArticleName;
    if (!this.isDisplayOnArticlePage) {
      this.headerService.handleTitleAndMeta(this.title, this.metaDesc);
      this.buildFilters();
      this.listenToUrl();
    }
    this.getArticles();
    this.articlesService.loadFromArticles = true;
  }

  ngOnChanges(changes: SimpleChanges) {
    // Appelé depuis l'article, quand le lecteur clique sur un autre article
    if (changes['currentArticleName'] && changes['currentArticleName'].previousValue) {
      this.getArticles();
    }
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  /* ---------- Données affichées ---------- */

  get filteredArticles(): Article[] {
    if (this.isDisplayOnArticlePage || this.selectedCategory === CategoryNameEnum.all) {
      return this.articles;
    }
    return this.articles.filter(article => hasCategory(article, this.selectedCategory));
  }

  get visibleArticles(): Article[] {
    if (this.isDisplayOnArticlePage) {
      return this.articles;
    }
    return this.filteredArticles.slice(0, this.page * this.pageSize);
  }

  get remaining(): number {
    return Math.max(0, this.filteredArticles.length - this.visibleArticles.length);
  }

  /** La carte « Guide gratuit » se place après le 6e article (ou après le dernier s'il y en a moins). */
  get guideIndex(): number {
    return Math.min(this.guideCardAfter, this.visibleArticles.length) - 1;
  }

  get selectedLabel(): string {
    return CATEGORIES.find(category => category.categoryName === this.selectedCategory)?.label ?? '';
  }

  /** Paramètres d'URL d'un filtre (`/articles` pour « Tous »). */
  filterParams(category: CategoryNameKeys) {
    return category === CategoryNameEnum.all ? {} : { categorie: category };
  }

  get moreParams() {
    return { ...this.filterParams(this.selectedCategory), page: this.page + 1 };
  }

  illustration(article: Article): string {
    return this.illustrations.get(article.articleName) ?? articleIllustration(article);
  }

  categoryLabel(article: Article): string {
    return articleCategoryLabel(article);
  }

  /** Les dates de l'API sont au format « AAAA-MM-JJ hh:mm:ss ». */
  toDate(value: string): Date | null {
    const time = Date.parse(String(value ?? '').replace(' ', 'T'));
    return Number.isNaN(time) ? null : new Date(time);
  }

  trackByName(_: number, article: Article) {
    return article.articleName;
  }

  /* ---------- Actions ---------- */

  loadArticle(articleName: string) {
    this.loadArticleEvent.emit(articleName);
  }

  /** Après « Voir plus », le focus va sur le premier nouvel article (clavier, lecteur d'écran). */
  onMore() {
    this.focusFrom = this.visibleArticles.length;
  }

  getArticles() {
    this.failSave = false;
    this.loading = true;

    const request = this.isDisplayOnArticlePage
      ? this.articlesService.getOtherArticles(this.currentArticleName, this.categoriesService.getLinkedArticlesCategory())
      : this.articlesService.getAllArticles();

    request.subscribe({
      next: (data: Article[] | unknown) => {
        const articles = Array.isArray(data) ? data as Article[] : [];
        this.articles = this.isDisplayOnArticlePage ? articles : this.sortByDate(articles);
        this.loading = false;
        this.illustrations = listIllustrations(this.articles);
        this.handleNewBadgeDisplay();
        this.buildFilters();
      },
      error: () => {
        this.loading = false;
        this.failSave = true;
      }
    });
  }

  /* ---------- Interne ---------- */

  /** `?categorie=insomnie&page=2` : catégorie filtrée et nombre de pages affichées. */
  private listenToUrl() {
    this.subscriptions.add(this.route.queryParamMap.subscribe(params => {
      const requested = params.get('categorie') as CategoryNameKeys;
      const known = CATEGORIES.some(category => category.categoryName === requested);
      const category = known ? requested : CategoryNameEnum.all;
      const page = Math.max(1, Math.min(50, parseInt(params.get('page') ?? '1', 10) || 1));

      if (category !== this.selectedCategory) {
        this.focusFrom = null;
      }
      this.selectedCategory = category;
      this.page = page;
      // Garde la catégorie pour le bloc « À lire aussi » des articles
      this.categoriesService.setSelectedCategory(category);
      this.focusNewCard();
    }));
  }

  private focusNewCard() {
    if (!this.isBrowser || this.focusFrom === null) {
      return;
    }
    const index = this.focusFrom;
    this.focusFrom = null;
    setTimeout(() => {
      const links = this.host.nativeElement.querySelectorAll<HTMLAnchorElement>('.post-card__link');
      links[index]?.focus();
    });
  }

  private buildFilters() {
    this.filters = CATEGORIES.map(category => ({
      ...category,
      count: category.categoryName === CategoryNameEnum.all
        ? this.articles.length
        : this.articles.filter(article => hasCategory(article, category.categoryName)).length
    }));
  }

  private handleNewBadgeDisplay() {
    const previousMonthDate = new Date();
    previousMonthDate.setMonth(previousMonthDate.getMonth() - 1);

    this.articles.forEach(article => {
      const date = this.toDate(article.datePublished);
      article.displayNewArticleBadge = !!date && date > previousMonthDate;
    });
  }

  private sortByDate(articles: Article[]): Article[] {
    const time = (article: Article) => this.toDate(article.datePublished)?.getTime() ?? 0;
    return [...articles].sort((a, b) => time(b) - time(a));
  }
}
