import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import bootstrap from './src/main.server';
import { HOST_ID } from './src/app/host';
import { USER_AGENT } from './src/app/user-agent';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { ServerPageCacheHandler } from './server-page-cache-handler';
import { RESPONSE } from './src/app/response';

const CACHE_REFRESH_PREFIX = '/cache-refresh';


console.log('startJESUISLA');
// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  console.log('app');
  const server = express();

  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  console.log('serverDistFolder', serverDistFolder);
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  console.log('browserDistFolder', browserDistFolder);
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const exposedBrowserFolder = resolve(serverDistFolder, '../../../public_html');
  console.log('exposedBrowserFolder', exposedBrowserFolder);


  const serverPageCacheHandler = new ServerPageCacheHandler(exposedBrowserFolder);

  const commonEngine = new CommonEngine();

  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  // Example Express Rest API endpoints
  // server.get('/api/**', (req, res) => { });
  // Serve static files from /browser
  server.get('*.*', express.static(browserDistFolder, {
    maxAge: '1y'
  }));

  const render = (req: express.Request, res: express.Response, url: string) => {
    const { protocol, baseUrl, headers } = req;
    return commonEngine.render({
      bootstrap,
      documentFilePath: indexHtml,
      url: `${protocol}://${headers.host}${url}`,
      publicPath: browserDistFolder,
      providers: [{ provide: APP_BASE_HREF, useValue: baseUrl },
      { provide: HOST_ID, useValue: req.get('host') + url }, // sending host name in provider
      { provide: USER_AGENT, useValue: req.get('User-Agent') },
      {
        provide: RESPONSE,
        useValue: res
      }
      ]
    });
  };

  /**
   * Régénère la page en cache, puis redirige vers elle.
   *
   * Une page en cache (public_html/<chemin>.html) est servie directement par Passenger :
   * une requête vers /articles/xxx n'arrive plus jamais ici, même avec un paramètre.
   * /cache-refresh/articles/xxx n'a pas de fichier en cache, donc il arrive bien jusqu'à Node.
   */
  server.get(`${CACHE_REFRESH_PREFIX}/*`, (req, res, next) => {
    const targetPath = req.path.slice(CACHE_REFRESH_PREFIX.length) || '/';

    if (!ServerPageCacheHandler.isCacheablePath(targetPath)) {
      res.status(400).send('Chemin invalide');
      return;
    }

    render(req, res, targetPath)
      .then((html) => {
        res.set('Cache-Control', 'no-store');
        if (res.statusCode === 404) {
          res.send(html);
          return;
        }
        serverPageCacheHandler.save(targetPath + '.html', html);
        res.redirect(302, targetPath);
      })
      .catch((err) => {
        console.log('Node App Error', err);
        next(err)
      });
  });

  // All regular routes use the Angular engine
  server.get('*', (req, res, next) => {
    const { originalUrl } = req;

    console.log('originalUrl', originalUrl);

    render(req, res, originalUrl)
      .then((html) => {
        // Passenger cherche <chemin>.html sans tenir compte des paramètres :
        // une page rendue avec des paramètres (?utm_…, ?fbclid…) ne doit pas créer de fichier.
        const hasQuery = originalUrl.includes('?');
        if (res.statusCode !== 404 && !hasQuery && ServerPageCacheHandler.isCacheablePath(req.path)) {
          serverPageCacheHandler.save(req.path + '.html', html);
        }

        res.send(html);
      })
      .catch((err) => {
        console.log('Node App Error', err);
        next(err)
      });
  });

  return server;
}

export function run(): void {
  const port = process.env['PORT'] || 4000;

  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

run();
