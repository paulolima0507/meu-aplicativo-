
'use strict';
var NOME_CACHE = 'plima-control-v1.0.0';
var ARQUIVOS = ['./', 'index.html', 'manifest.json', 'css/estilos.css',
  'js/utilitarios.js', 'js/banco-dados.js', 'js/app.js',
  'assets/icone-180.png', 'assets/icone-192.png', 'assets/icone-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(NOME_CACHE).then(function (cache) {
    return Promise.all(ARQUIVOS.map(function (a) {
      return cache.add(new Request(a, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomes) {
    return Promise.all(nomes.filter(function (n) {
      return n.indexOf('plima-control-') === 0 && n !== NOME_CACHE;
    }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(responder(e, req));
});

function responder(e, req) {
  var alvo = req.mode === 'navigate' ? new Request('index.html') : req;
  return caches.open(NOME_CACHE).then(function (cache) {
    return cache.match(alvo, { ignoreSearch: true }).then(function (guardado) {
      var rede = fetch(alvo, { cache: 'no-cache' }).then(function (r) {
        if (r && r.ok) cache.put(alvo, r.clone());
        return r;
      });
      if (guardado) { e.waitUntil(rede.catch(function () {})); return guardado; }
      return rede;
    });
  });
}
