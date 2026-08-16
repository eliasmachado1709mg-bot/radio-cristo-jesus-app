/* ============================================================
   Service Worker — Radio Cristo Jesus (PWA)
   Pré-carrega os arquivos do app para funcionar offline e
   como aplicativo instalável. Nunca intercepta a API
   (/.netlify/functions), o stream da rádio nem o áudio.
   ============================================================ */
'use strict';

var CACHE = 'radio-cristo-jesus-v2';

var PRECACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/library.css',
  '/config.js',
  '/musicService.js',
  '/script.js',
  '/library.js',
  '/vendor/appwrite.iife.js',
  '/logo.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/manifest.webmanifest'
];

/* Instalação: pré-carrega o shell do app */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

/* Ativação: limpa caches antigos */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

/* Intercepta requisições */
self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);

  // Nunca intercepta a API nem mídias externas
  if (url.origin !== location.origin || url.pathname.indexOf('/.netlify/') === 0) {
    return;
  }

  // Navegação: rede primeiro, cache como fallback (fica online sempre)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put('/index.html', copy); });
          return res;
        })
        .catch(function () {
          return caches.match('/index.html');
        })
    );
    return;
  }

  // Arquivos estáticos: cache primeiro, depois rede (e atualiza o cache)
  if (event.request.method === 'GET') {
    event.respondWith(
      caches.match(event.request).then(function (cached) {
        if (cached) return cached;
        return fetch(event.request).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(event.request, copy); });
          }
          return res;
        });
      })
    );
  }
});