// Bootstrap + hash router for the Velmarra statistics site.
// Routes are hash routes so the whole site is one static index.html.
// Rendering is synchronous from local data files: no network, no fetch.
import { overviewView, populationView, economyView, healthView, educationView, regionsView, methodologyView, notFoundView } from './views.js';
import { wireControls } from './controls.js';

export const ROUTES = {
  '#/': { title: 'Velmarra in numbers — Velmarra National Statistics Office', view: overviewView },
  '#/population': { title: 'Population — Velmarra National Statistics Office', view: populationView },
  '#/economy': { title: 'Economy — Velmarra National Statistics Office', view: economyView },
  '#/health': { title: 'Health — Velmarra National Statistics Office', view: healthView },
  '#/education': { title: 'Education — Velmarra National Statistics Office', view: educationView },
  '#/regions': { title: 'Regions — Velmarra National Statistics Office', view: regionsView },
  '#/methodology': { title: 'Methodology & sources — Velmarra National Statistics Office', view: methodologyView },
  '#/not-found': { title: 'No such page — Velmarra National Statistics Office', view: () => notFoundView(window.location.hash) },
};

// Unknown hashes land on the not-found page instead of a blank screen.
export function routeFromHash(hash) {
  const path = String(hash || '').split('?')[0];
  return Object.prototype.hasOwnProperty.call(ROUTES, path) ? path : '#/not-found';
}

export function render() {
  const route = routeFromHash(window.location.hash);
  const entry = ROUTES[route];
  window.__shotReady = false;
  document.title = entry.title;
  document.querySelectorAll('#site-nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === route);
    if (a.getAttribute('href') === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.querySelector('#app').innerHTML = entry.view();
  wireControls(route);
  window.__shotReady = true;
}

if (typeof window !== 'undefined') {
  window.__shotReady = false;
  window.__pageErrors = [];
  window.addEventListener('error', (event) => {
    window.__pageErrors.push(String((event && event.message) || 'unknown error'));
  });
  window.addEventListener('hashchange', render);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
}
