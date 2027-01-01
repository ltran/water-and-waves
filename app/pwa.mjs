// Home Screen and offline support, shared by the local server and the website. Addresses are relative.
export const SW = `const C='crab-1';self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.add('./')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;
e.respondWith((e.request.mode=='navigate'?fetch(e.request.url,{cache:'no-cache'}):fetch(e.request)).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(u.pathname,k)))}return r}).catch(async()=>(await caches.match(u.pathname))||Response.error()))});`;
export const MAN = JSON.stringify({ name: 'Crab Times', short_name: 'Crab Times', id: './', start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: '#0b4a7d', theme_color: '#0b4a7d', icons: [180, 512].map(s => ({ src: `icon-${s}.png?v=2`, sizes: `${s}x${s}`, type: 'image/png' })) });
