/**
 * Service worker « de sécurité » (copie de @angular/service-worker/safety-worker.js).
 *
 * Le site n'utilise plus de service worker : l'ancien restait bloqué sur une vieille
 * version du site chez les visiteurs déjà venus. Les navigateurs qui en ont encore un
 * vont chercher /ngsw-worker.js, reçoivent ce fichier, puis le service worker se
 * désinstalle et vide ses caches. À garder en ligne tant que d'anciens visiteurs
 * peuvent revenir.
 */

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());

  event.waitUntil(self.registration.unregister().then(() => {
    console.log('NGSW Safety Worker - unregistered old service worker');
  }));

  event.waitUntil(caches.keys().then(cacheNames => {
    const ngswCacheNames = cacheNames.filter(name => /^ngsw:/.test(name));
    return Promise.all(ngswCacheNames.map(name => caches.delete(name)));
  }));
});
