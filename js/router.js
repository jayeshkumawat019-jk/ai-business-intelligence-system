// js/router.js - Hash-Based SPA Router for PRAVAH Public 3D World, Auth & 25 Business Modules

import { api } from './api.js';
import { charts } from './charts.js';
import { ui } from './ui.js';
import { portWorld } from './port/portWorld.js';

const routes = new Map();
let currentRouteCleanups = [];

const PUBLIC_ROUTES = new Set(['#/', '#/home', '#/login']);

export const router = {
  register(path, moduleHandler, meta = {}) {
    routes.set(path, { handler: moduleHandler, meta });
  },

  onCleanup(fn) {
    if (typeof fn === 'function') {
      currentRouteCleanups.push(fn);
    }
  },

  async navigate(hash) {
    let cleanHash = (hash || window.location.hash || '').split('?')[0];
    if (!cleanHash || cleanHash === '#' || cleanHash === '#/') {
      cleanHash = api.isAuthenticated() ? '#/dashboard' : '#/home';
    }

    const isAuth = api.isAuthenticated();
    if (!isAuth && !PUBLIC_ROUTES.has(cleanHash)) {
      window.location.hash = '#/login';
      return;
    }
    if (isAuth && cleanHash === '#/login') {
      window.location.hash = '#/dashboard';
      return;
    }

    const routeEntry = routes.get(cleanHash) || routes.get(isAuth ? '#/dashboard' : '#/home');
    if (!routeEntry) {
      console.warn(`Route ${cleanHash} not found.`);
      return;
    }

    while (currentRouteCleanups.length > 0) {
      const cleanup = currentRouteCleanups.pop();
      try { cleanup(); } catch (e) {}
    }
    charts.destroyAll();

    const publicContainer = document.getElementById('public-screen');
    const loginContainer = document.getElementById('login-screen');
    const appContainer = document.getElementById('app-container');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (cleanHash === '#/home' || cleanHash === '#/') {
      try { portWorld.setSuspended(true); } catch (e) {}
      document.body.classList.remove('immersive-3d-active', 'port-cinema-mode');
      if (appContainer) appContainer.style.display = 'none';
      if (loginContainer) loginContainer.style.display = 'none';
      if (publicContainer) {
        publicContainer.style.display = 'block';
        try {
          await routeEntry.handler(publicContainer);
          window.scrollTo(0, 0);
        } catch (err) {
          console.error('Error rendering public route:', err);
          ui.renderErrorCard(
            publicContainer,
            'Public Experience Notice',
            err.message || 'Unable to load the public view right now.',
            () => this.navigate(cleanHash)
          );
        }
      }
      return;
    }

    if (cleanHash === '#/login') {
      try { portWorld.setSuspended(true); } catch (e) {}
      document.body.classList.remove('immersive-3d-active', 'port-cinema-mode', 'pravah-public-active');
      if (publicContainer) {
        publicContainer.style.display = 'none';
        publicContainer.innerHTML = '';
      }
      if (appContainer) appContainer.style.display = 'none';
      if (loginContainer) {
        loginContainer.style.display = 'flex';
        try {
          await routeEntry.handler(loginContainer);
          window.scrollTo(0, 0);
        } catch (err) {
          console.error('Error rendering login route:', err);
          ui.renderErrorCard(
            loginContainer,
            'Authentication View Notice',
            err.message || 'Unable to load sign-in view right now.',
            () => this.navigate(cleanHash)
          );
        }
      }
      return;
    }

    // Authenticated Private Intelligence Workspace
    document.body.classList.remove('pravah-public-active');
    if (publicContainer) {
      publicContainer.style.display = 'none';
      publicContainer.innerHTML = '';
    }
    if (loginContainer) loginContainer.style.display = 'none';
    if (appContainer) appContainer.style.display = 'flex';
    try { portWorld.focusModule(cleanHash); } catch (e) {}

    document.querySelectorAll('.nav-item').forEach(item => {
      const href = item.getAttribute('href');
      item.classList.toggle('active', href === cleanHash);
    });

    if (sidebar && sidebar.classList.contains('open')) {
      sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    }

    const breadcrumb = document.getElementById('page-breadcrumb');
    if (breadcrumb && routeEntry.meta.title) {
      breadcrumb.textContent = routeEntry.meta.title;
    }

    const routerView = document.getElementById('router-view');
    if (routerView) {
      routerView.classList.remove('route-entering');
      void routerView.offsetWidth;
      routerView.classList.add('route-entering');
      routerView.innerHTML = ui.renderLoadingState('Loading module data...');

      try {
        await routeEntry.handler(routerView);
        ui.initScrollAnimations();
        window.scrollTo(0, 0);
      } catch (err) {
        console.error(`Error rendering route ${cleanHash}:`, err);
        ui.renderErrorCard(
          routerView,
          'Module Render Notice',
          err.message || 'Unable to load this view right now.',
          () => this.navigate(cleanHash)
        );
      }
    }
  },

  init() {
    window.addEventListener('hashchange', () => {
      this.navigate(window.location.hash);
    });

    const initialHash = window.location.hash || (api.isAuthenticated() ? '#/dashboard' : '#/home');
    this.navigate(initialHash);
  }
};

export default router;
