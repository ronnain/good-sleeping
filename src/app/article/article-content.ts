/**
 * Prépare le HTML d'un article (servi tel quel par l'API `sleeping-bs`) pour la mise en page :
 * - ajoute un `id` aux H2/H3 et en tire le sommaire ;
 * - isole le H1 pour placer la signature juste dessous ;
 * - coupe le corps en deux au milieu des H2 pour y glisser l'encart « guide gratuit » ;
 * - estime le temps de lecture.
 *
 * Tout se fait sur la chaîne de caractères : aucun accès au DOM, donc compatible SSR,
 * et le sommaire comme les ancres sont présents dans le HTML pré-rendu.
 */
export interface TocItem {
  id: string;
  /** HTML du titre sans balises (les entités restent encodées : à afficher via innerHTML). */
  html: string;
  level: 2 | 3;
}

export interface PreparedArticle {
  head: string;
  bodyStart: string;
  bodyEnd: string;
  toc: TocItem[];
  readingMinutes: number;
}

const HEADING_REGEX = /<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi;

export function prepareArticle(html: string | null | undefined): PreparedArticle {
  const source = html ?? '';
  const toc: TocItem[] = [];
  const usedIds = new Set<string>();

  const withIds = source.replace(HEADING_REGEX, (match, level: string, attrs: string = '', inner: string) => {
    const text = stripTags(inner).trim();
    if (!text) {
      return match;
    }
    const existingId = /\sid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const id = existingId ?? uniqueId(slugify(decodeEntities(text)), usedIds);
    usedIds.add(id);
    toc.push({ id, html: text, level: Number(level) as 2 | 3 });
    return existingId ? match : `<h${level} id="${id}"${attrs}>${inner}</h${level}>`;
  });

  // Le H1 (s'il existe) reste en tête, la signature viendra juste après.
  const h1End = withIds.search(/<\/h1>/i);
  const head = h1End === -1 ? '' : withIds.slice(0, h1End + '</h1>'.length);
  const body = h1End === -1 ? withIds : withIds.slice(h1End + '</h1>'.length);

  // Encart au milieu de l'article : avant le H2 central (il en faut au moins 2).
  const h2Positions: number[] = [];
  const h2Regex = /<h2[\s>]/gi;
  let found: RegExpExecArray | null;
  while ((found = h2Regex.exec(body)) !== null) {
    h2Positions.push(found.index);
  }
  let bodyStart = body;
  let bodyEnd = '';
  if (h2Positions.length >= 2) {
    const splitAt = h2Positions[Math.floor(h2Positions.length / 2)];
    bodyStart = body.slice(0, splitAt);
    bodyEnd = body.slice(splitAt);
  }

  const words = decodeEntities(stripTags(source)).split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 230));

  return { head, bodyStart, bodyEnd, toc, readingMinutes };
}

function stripTags(value: string): string {
  return value.replace(/<[^>]*>/g, '');
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = {
    nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>',
    rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', laquo: '"', raquo: '"', hellip: '…', ndash: '-', mdash: '-',
    eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', agrave: 'à', acirc: 'â', auml: 'ä',
    ccedil: 'ç', icirc: 'î', iuml: 'ï', ocirc: 'ô', ouml: 'ö', ugrave: 'ù', ucirc: 'û', uuml: 'ü',
    Eacute: 'É', Egrave: 'È', Ecirc: 'Ê', Agrave: 'À', Acirc: 'Â', Ccedil: 'Ç', Ocirc: 'Ô', oelig: 'œ', OElig: 'Œ',
  };
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => named[name] ?? match);
}

function slugify(value: string): string {
  const slug = value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/gi, 'oe')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
  return slug || 'partie';
}

function uniqueId(base: string, used: Set<string>): string {
  let id = base;
  let suffix = 2;
  while (used.has(id)) {
    id = `${base}-${suffix++}`;
  }
  return id;
}
