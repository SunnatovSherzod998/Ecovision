/* EcoVision — xarita bilan ishlash (Leaflet) */
import { state, esc, catMeta, STATUS, timeAgo, ratingBadge } from './core.js';

export const UZBEKISTAN_CENTER = [41.38, 64.59];

export const REGION_CENTERS = {
  "Qoraqalpog'iston Respublikasi": { coords: [43.0, 59.5], zoom: 7 },
  'Andijon viloyati': { coords: [40.78, 72.34], zoom: 9 },
  'Buxoro viloyati': { coords: [39.77, 64.43], zoom: 9 },
  "Farg'ona viloyati": { coords: [40.39, 71.78], zoom: 9 },
  'Jizzax viloyati': { coords: [40.12, 67.84], zoom: 9 },
  'Xorazm viloyati': { coords: [41.55, 60.63], zoom: 9 },
  'Namangan viloyati': { coords: [41.0, 71.67], zoom: 9 },
  'Navoiy viloyati': { coords: [40.08, 65.38], zoom: 8 },
  'Qashqadaryo viloyati': { coords: [38.86, 65.79], zoom: 9 },
  'Samarqand viloyati': { coords: [39.66, 66.97], zoom: 9 },
  'Surxondaryo viloyati': { coords: [37.22, 67.27], zoom: 9 },
  'Sirdaryo viloyati': { coords: [40.49, 68.78], zoom: 9 },
  'Toshkent viloyati': { coords: [41.24, 69.42], zoom: 9 },
  'Toshkent shahri': { coords: [41.31, 69.28], zoom: 11 },
};

export function regionCenter(name) {
  return name ? REGION_CENTERS[name] || null : null;
}

export function flyToRegion(map, name) {
  if (!map) return false;
  const c = regionCenter(name);
  if (!c) {
    map.flyTo(UZBEKISTAN_CENTER, 6, { duration: 1.2 });
    return false;
  }
  map.flyTo(c.coords, c.zoom, { duration: 1.2 });
  return true;
}

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> hissadorlari';

export function initMap(container, { center = UZBEKISTAN_CENTER, zoom = 6, picker = false, onPick = null, zoomControl = true } = {}) {
  if (!window.L) throw new Error('Xarita kutubxonasi yuklanmadi');
  const map = L.map(container, {
    center,
    zoom,
    zoomControl: false,
    attributionControl: true,
    preferCanvas: true,
  });
  if (zoomControl) L.control.zoom({ position: 'bottomright' }).addTo(map);
  const tiles = L.tileLayer(TILE_URL, {
    attribution: TILE_ATTR,
    maxZoom: 19,
    crossOrigin: true,
  }).addTo(map);

  let tileErrors = 0;
  let warned = false;
  tiles.on('tileerror', () => {
    tileErrors++;
    if (tileErrors > 6 && !warned) {
      warned = true;
      const note = document.createElement('div');
      note.className = 'map-offline';
      note.innerHTML = `<strong>Xarita yuklanmadi</strong><span>Internet aloqasini tekshiring. Xabarlar ro'yxati baribir ishlaydi.</span>`;
      container.appendChild(note);
    }
  });

  if (picker) {
    let marker = null;
    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      if (!marker) {
        marker = L.marker([lat, lng], {
          draggable: true,
          icon: pickerIcon(),
          zIndexOffset: 500,
        }).addTo(map);
        marker.on('dragend', () => {
          const p = marker.getLatLng();
          onPick?.(p.lat, p.lng);
        });
      } else {
        marker.setLatLng([lat, lng]);
      }
      onPick?.(lat, lng);
    });
    map.pickerMarker = () => marker;
    map.setPick = (lat, lng, focus = false) => {
      if (!marker) {
        marker = L.marker([lat, lng], { draggable: true, icon: pickerIcon(), zIndexOffset: 500 }).addTo(map);
        marker.on('dragend', () => { const p = marker.getLatLng(); onPick?.(p.lat, p.lng); });
      } else marker.setLatLng([lat, lng]);
      if (focus) map.setView([lat, lng], Math.max(map.getZoom(), 16));
    };
  }

  return map;
}

function pickerIcon() {
  return L.divIcon({
    className: 'picker-marker-wrap',
    html: `<div class="picker-marker"><span></span></div>`,
    iconSize: [34, 44],
    iconAnchor: [17, 42],
  });
}

export function markerIcon(report) {
  const cat = catMeta(report.category);
  const st = STATUS[report.status] || STATUS.new;
  return L.divIcon({
    className: 'eco-marker-wrap',
    html: `<div class="eco-pin ${report.is_mine ? 'is-mine' : ''}" style="--c:${cat.color}">
      <div class="eco-pin-body"><span>${cat.emoji}</span></div>
      <i class="eco-pin-status" style="background:${st.dot}"></i>
    </div>`,
    iconSize: [42, 52],
    iconAnchor: [21, 50],
    popupAnchor: [0, -46],
  });
}

export function popupHtml(report, { showOpen = true } = {}) {
  const cat = catMeta(report.category);
  const st = STATUS[report.status] || STATUS.new;
  return `<div class="map-popup">
    ${report.photo ? `<img class="mp-photo" src="${esc(report.photo)}" alt="">` : ''}
    <div class="mp-body">
      <div class="mp-cat" style="color:${cat.color}">${cat.emoji} ${esc(cat.label)}</div>
      <p class="mp-desc">${esc(report.description.length > 110 ? report.description.slice(0, 110) + '…' : report.description)}</p>
      <div class="mp-meta">
        <span class="badge status-badge" style="--sc:${st.color};--sb:${st.bg}"><i style="background:${st.dot}"></i>${esc(st.label)}</span>
        <span class="mp-time">${timeAgo(report.created_at)}</span>
        ${ratingBadge(report)}
      </div>
      <div class="mp-addr">${esc(report.district || '')}${report.mahalla ? ' · ' + esc(report.mahalla) : ''}</div>
      ${showOpen ? `<button class="btn btn-sm btn-primary mp-open" data-open="${report.id}">Batafsil ko'rish</button>` : ''}
    </div>
  </div>`;
}

export function renderMarkers(map, reports, { onSelect = null, onOpen = null, popup = true } = {}) {
  if (!map) return;
  if (map._ecoLayer) map.removeLayer(map._ecoLayer);
  const layer = L.layerGroup().addTo(map);
  map._ecoLayer = layer;
  const bounds = [];
  for (const report of reports) {
    const marker = L.marker([report.lat, report.lng], { icon: markerIcon(report), riseOnHover: true });
    if (popup) {
      marker.bindPopup(popupHtml(report), { closeButton: true, maxWidth: 300, minWidth: 240, offset: [0, -2] });
      marker.on('popupopen', (e) => {
        const btn = e.popup.getElement()?.querySelector('[data-open]');
        btn?.addEventListener('click', () => onOpen?.(report));
      });
    }
    marker.on('click', () => onSelect?.(report));
    marker.addTo(layer);
    bounds.push([report.lat, report.lng]);
  }
  map._ecoMarkers = reports;
  if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
  else if (bounds.length === 1) map.setView(bounds[0], 14);
  return layer;
}

export function focusReport(map, report) {
  if (!map) return;
  map.flyTo([report.lat, report.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
  setTimeout(() => {
    const markers = map._ecoLayer?.getLayers?.() || [];
    for (const m of markers) {
      const ll = m.getLatLng();
      if (Math.abs(ll.lat - report.lat) < 1e-7 && Math.abs(ll.lng - report.lng) < 1e-7) {
        m.openPopup();
        break;
      }
    }
  }, 650);
}

/* ------------------------------- marshrut ---------------------------------- */

let cachedUserLoc = null;
let userLocFailed = false;

function haversineMeters(a, b) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters) {
  if (meters == null || !Number.isFinite(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return `${km >= 10 ? Math.round(km) : km.toFixed(1).replace(/\.0$/, '')} km`;
}

export function formatDuration(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '';
  const min = Math.max(1, Math.round(seconds / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} soat ${m} min` : `${h} soat`;
}

let userLocPromise = null;

/** Keshlangan joylashuv (so'rovsiz). Yo'q bo'lsa null. */
export function peekUserLocation() {
  return cachedUserLoc;
}

/**
 * Foydalanuvchi joylashuvi (keshlanadi, parallel so'rovlar bitta promise'ni bo'lishadi).
 * Brauzer ruxsat dialogini chiqaradi. Xato/rad bo'lsa null qaytaradi.
 * @param {{force?: boolean, timeout?: number}} opts force — rad etilgandan keyin ham qayta so'rash
 */
export function getUserLocation({ force = false, timeout = 4000 } = {}) {
  if (cachedUserLoc) return Promise.resolve(cachedUserLoc);
  if (force) userLocFailed = false;
  if (userLocFailed || !navigator.geolocation) return Promise.resolve(null);
  if (userLocPromise) return userLocPromise;
  userLocPromise = new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout,
      maximumAge: 60000,
    });
  }).then((pos) => {
    cachedUserLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    userLocPromise = null;
    return cachedUserLoc;
  }).catch(() => {
    userLocFailed = true;
    userLocPromise = null;
    return null;
  });
  return userLocPromise;
}

/** Xaritaga foydalanuvchi joylashuvi markerini chizadi (alohida qatlamda). */
export function drawUserLocationMarker(map, loc) {
  if (!map || !loc || !window.L) return null;
  if (!map._ecoUserLayer) map._ecoUserLayer = L.layerGroup().addTo(map);
  map._ecoUserLayer.clearLayers();
  const marker = L.marker([loc.lat, loc.lng], {
    icon: L.divIcon({
      className: 'route-start-wrap',
      html: '<div class="route-start"><span></span></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    }),
    zIndexOffset: 700,
  }).addTo(map._ecoUserLayer);
  marker.bindPopup('<strong>Siz shu yerdasiz</strong>', { closeButton: false });
  return marker;
}

export function clearRoute(map) {
  if (!map || !map._ecoRouteLayer) return;
  try { map.removeLayer(map._ecoRouteLayer); } catch { /* ignore */ }
  map._ecoRouteLayer = null;
}

export function openReportPopup(map, report) {
  if (!map || !report) return false;
  const markers = map._ecoLayer?.getLayers?.() || [];
  for (const m of markers) {
    const ll = m.getLatLng?.();
    if (ll && Math.abs(ll.lat - report.lat) < 1e-7 && Math.abs(ll.lng - report.lng) < 1e-7) {
      m.openPopup();
      return true;
    }
  }
  return false;
}

/**
 * Tanlangan muammoga marshrut chizadi: foydalanuvchi joylashuvidan (bo'lmasa
 * xarita markazidan) muammo nuqtasigacha OSRM yo'li, iloji bo'lmasa to'g'ri chiziq.
 * @returns {Promise<{from, fromSource, to, distance, duration, mode}|null>}
 */
export async function drawRoute(map, report, { from = null } = {}) {
  if (!map || !window.L || !report) return null;
  clearRoute(map);
  const to = { lat: report.lat, lng: report.lng };
  let fromLoc = from ? { lat: from.lat, lng: from.lng } : null;
  let fromSource = from ? 'geo' : null;
  if (!fromLoc) {
    const geo = await getUserLocation();
    if (geo) {
      fromLoc = geo;
      fromSource = 'geo';
    } else {
      const c = map.getCenter();
      fromLoc = { lat: c.lat, lng: c.lng };
      fromSource = 'center';
    }
  }

  let latlngs = null;
  let distance = null;
  let duration = null;
  let mode = 'driving';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLoc.lng},${fromLoc.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      const coords = route?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length > 1) {
        latlngs = coords.map(([lng, lat]) => [lat, lng]);
        distance = route.distance;
        duration = route.duration;
      }
    }
  } catch { /* quyida to'g'ri chiziq zaxirasi */ }

  if (!latlngs) {
    latlngs = [[fromLoc.lat, fromLoc.lng], [to.lat, to.lng]];
    distance = haversineMeters(fromLoc, to);
    duration = distance / 8.33;
    mode = 'straight';
  }

  const group = L.layerGroup();
  L.polyline(latlngs, { color: '#ffffff', weight: 8, opacity: 0.75, lineCap: 'round', lineJoin: 'round' }).addTo(group);
  L.polyline(latlngs, {
    color: '#2563eb', weight: 4.5, opacity: 0.92, lineCap: 'round', lineJoin: 'round',
    ...(mode === 'straight' ? { dashArray: '2 7' } : {}),
  }).addTo(group);
  const start = L.marker([fromLoc.lat, fromLoc.lng], {
    icon: L.divIcon({
      className: 'route-start-wrap',
      html: '<div class="route-start"><span></span></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    }),
    zIndexOffset: 600,
  }).addTo(group);
  start.bindPopup(
    fromSource === 'geo'
      ? '<strong>Siz shu yerdasiz</strong>'
      : '<strong>Boshlang‘ich nuqta</strong><br>Marshrut xarita markazidan chizildi',
    { closeButton: false },
  );
  group.addTo(map);
  map._ecoRouteLayer = group;

  try {
    const bounds = L.latLngBounds(latlngs);
    if (bounds.isValid() && latlngs.length > 1) {
      const d = typeof distance === 'number' ? distance : 0;
      if (d < 30) map.setView([to.lat, to.lng], Math.max(map.getZoom(), 15));
      else map.fitBounds(bounds, { padding: [46, 46], maxZoom: 16 });
    }
  } catch { /* ignore */ }

  return { from: fromLoc, fromSource, to, distance, duration, mode };
}

export function destroyMap() {
  if (state.map) {
    try { state.map.remove(); } catch { /* ignore */ }
    state.map = null;
  }
}

export async function reverseGeocode(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=uz`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    const a = data.address || {};
    const district = a.city_district || a.suburb || a.county || a.state_district || a.borough || '';
    const mahalla = a.neighbourhood || a.quarter || a.residential || a.hamlet || '';
    return {
      address: data.display_name || '',
      district: String(district).replace(/\s*(tumani|district)$/i, '').trim(),
      mahalla: String(mahalla).replace(/\s*(mahallasi|MFY)$/i, '').trim(),
    };
  } catch {
    return null;
  }
}

export function routeLink(report) {
  return `https://www.google.com/maps/dir/?api=1&destination=${report.lat},${report.lng}`;
}

export function openStreetLink(report) {
  return `https://www.openstreetmap.org/?mlat=${report.lat}&mlon=${report.lng}#map=17/${report.lat}/${report.lng}`;
}
