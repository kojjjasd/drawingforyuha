const CACHE_NAME = 'yuha-sketchbook-v4.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-512.png',
  './nail_hand_base.png',
  './css/style.css',
  './css/modes.css',
  './js/config.js',
  './js/templates.js',
  './js/storage.js',
  './js/audio.js',
  './js/pearl.js',
  './js/effects.js',
  './js/drawing.js',
  './js/photo.js',
  './js/app.js',
  './js/modes/nail.js',
  './js/modes/hub.js',
  './coloring_fairy_mushroom.png',
  './coloring_rainbow_unicorn.png',
  './coloring_cat_baker.png',
  './coloring_princess_castle.png',
  './coloring_bunny_cake.png',
  './coloring_butterfly_flowers.png',
  './coloring_mermaid_princess.png',
  './coloring_icecream_party.png',
  './coloring_ballerina_princess.png',
  './coloring_flower_princess.png',
  './coloring_space_astronaut.png',
  './coloring_cute_dinosaurs.png',
  './coloring_ocean_whale.png',
  './coloring_animal_train.png',
  './coloring_carousel_pony.png',
  './coloring_excavator_truck.png',
  './coloring_fire_truck.png',
  './coloring_police_car.png',
  './coloring_helicopter.png',
  './coloring_robot_friend.png',
  './coloring_princess_carriage.png',
  './coloring_puppy_picnic.png',
  './coloring_unicorn_tea_party.png',
  './coloring_anime_star_princess.png',
  './coloring_anime_rose_princess.png',
  './coloring_anime_ice_princess.png',
  './coloring_ribbon_bunny.png',
  './coloring_crown_kitten.png',
  './coloring_jewel_unicorn.png',
  './coloring_anime_mermaid.png',
  './coloring_anime_ballerina.png',
  './coloring_anime_fairy.png',
  './coloring_ribbon_puppy.png',
  './coloring_princess_cake.png',
  './coloring_crown_parfait.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isImage = url.pathname.endsWith('.png') || url.pathname.endsWith('.jpg');

  if (isImage) {
    /* Cache-first for static coloring PNGs */
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  /* Network-first for HTML/CSS/JS so updates always load immediately, with offline cache fallback */
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
