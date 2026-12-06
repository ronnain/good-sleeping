import { CATEGORIES } from '../../modeles/categories-list.type';
import { CategoryNameKeys } from '../../modeles/category.type';
import { Article } from '../../modeles/interfaces.type';

/**
 * Vignettes des articles : illustrations SVG sans texte, générées par
 * `scripts/generate-illustrations.mjs` dans `src/assets/illustrations/`.
 *
 * Chaque catégorie a son thème (6 variantes). La variante dépend du nom
 * de l'article : un article garde toujours la même illustration.
 */
export type IllustrationTheme = 'sommeil' | 'insomnie' | 'apnee' | 'hygiene' | 'troubles' | 'quizz';

export const ILLUSTRATIONS_PATH = '/assets/illustrations/';
const VARIANTS = 6;

/** Ordre de priorité quand un article a plusieurs catégories. */
const THEME_PRIORITY: CategoryNameKeys[] = ['quizz', 'apnee', 'insomnie', 'troubles', 'hygiene'];

/** L'API renvoie les catégories sous forme de chaîne « a,b » ou de tableau. */
export function articleCategories(article: Pick<Article, 'categories'>): CategoryNameKeys[] {
  const raw = article?.categories as unknown;
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
  return list.map(category => String(category).trim()).filter(Boolean) as CategoryNameKeys[];
}

export function hasCategory(article: Pick<Article, 'categories'>, category: CategoryNameKeys): boolean {
  return articleCategories(article).includes(category);
}

/** Libellé de la première catégorie connue (« Insomnies », « Teste ton sommeil »…). */
export function articleCategoryLabel(article: Pick<Article, 'categories'>): string {
  const categories = articleCategories(article);
  for (const name of categories) {
    const found = CATEGORIES.find(category => category.categoryName === name && name !== 'all');
    if (found) {
      return found.categoryName === 'quizz' ? 'Test du sommeil' : found.label;
    }
  }
  return 'Article';
}

/** Sans catégorie connue, le titre donne une indication du sujet. */
const TITLE_KEYWORDS: [RegExp, IllustrationTheme][] = [
  [/apn[ée]e|ronfl|respir/i, 'apnee'],
  [/insomni|endorm|rendorm|nuit blanche|r[ée]veil/i, 'insomnie'],
  [/magn[ée]sium|compl[ée]ment|aliment|tisane|caf[ée]|routine|chambre|logement|matelas|oreiller|sport|lumi[èe]re/i, 'hygiene'],
  [/cauchemar|somnambul|jambes|narcolep|trouble|stress|anxi|covid|parent|b[ée]b[ée]|enfant/i, 'troubles'],
];

export function illustrationTheme(article: Pick<Article, 'categories'> & Partial<Pick<Article, 'title'>>): IllustrationTheme {
  const categories = articleCategories(article);
  const theme = THEME_PRIORITY.find(category => categories.includes(category));
  if (theme) {
    return theme as IllustrationTheme;
  }
  const title = article?.title ?? '';
  return TITLE_KEYWORDS.find(([pattern]) => pattern.test(title))?.[1] ?? 'sommeil';
}

type IllustratedArticle = Pick<Article, 'categories' | 'articleName'> & Partial<Pick<Article, 'title' | 'id'>>;

/**
 * Variante d'un article : son `id` (séquentiel et stable) fait tourner les
 * 6 variantes au fil des publications ; à défaut, un hash de son nom.
 */
function variantKey(article: IllustratedArticle): number {
  const id = Number(article?.id);
  return Number.isFinite(id) && id > 0 ? id : hash(article?.articleName ?? '');
}

function articleSrc(article: IllustratedArticle, shift = 0): string {
  const theme = illustrationTheme(article);
  return `${ILLUSTRATIONS_PATH}${theme}-${((variantKey(article) + shift) % VARIANTS) + 1}.svg`;
}

export function articleIllustration(article: IllustratedArticle): string {
  return articleSrc(article);
}

/**
 * Illustrations d'une liste : même règle que `articleIllustration`, mais une
 * vignette ne reprend pas l'une des trois précédentes (sinon variante suivante).
 */
export function listIllustrations(articles: Article[]): Map<string, string> {
  const result = new Map<string, string>();
  const recent: string[] = [];
  for (const article of articles) {
    let shift = 0;
    let src = articleSrc(article);
    while (recent.includes(src) && shift < VARIANTS - 1) {
      src = articleSrc(article, ++shift);
    }
    result.set(article.articleName, src);
    recent.push(src);
    if (recent.length > 3) {
      recent.shift();
    }
  }
  return result;
}

/** FNV-1a, puis mélange final : répartit bien des noms proches. */
function hash(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return h >>> 0;
}
