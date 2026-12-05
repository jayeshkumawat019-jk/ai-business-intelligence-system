// js/router.js - Hash-Based SPA Router for All 25 Business Intelligence Modules + 3D Trade Port

import { api } from './api.js';
import { charts } from './charts.js';
import { ui } from './ui.js';
import { portWorld } from './port/portWorld.js';

const routes = new Map();
let currentRouteCleanups = [];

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
    const cleanHash = (hash || window.location.hash || '#/dashboard').split('?')[0];

    // Auth Guard
    const isAuth = api.isAuthenticated();
    if (!isAuth && cleanHash !== '#/login') {
      window.location.hash = '#/login';
      return;
    }
    if (isAuth && cleanHash === '#/login') {
      window.location.hash = '#/dashboard';
      return;
    }

    const routeEntry = routes.get(cleanHash) || routes.get('#/dashboard');
    if (!routeEntry) {
      console.warn(`Route ${cleanHash} not found.`);
      return;
    }

    // Run cleanups from previous page
    while (currentRouteCleanups.length > 0) {
      const cleanup = currentRouteCleanups.pop();
      try { cleanup(); } catch (e) {}
    }
    charts.destroyAll();

    // Toggle app layout vs login screen
    const appContainer = document.getElementById('app-container');
    const loginContainer = document.getElementById('login-screen');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (cleanHash === '#/login') {
      try { portWorld.setSuspended(true); } catch (e) {}
      document.body.classList.remove('immersive-3d-active', 'port-cinema-mode');
      if (appContainer) appContainer.style.display = 'none';
      if (loginContainer) loginContainer.style.display = 'flex';
      await routeEntry.handler(loginContainer);
      return;
    } else {
      if (loginContainer) loginContainer.style.display = 'none';
      if (appContainer) appContainer.style.display = 'flex';
      try { portWorld.focusModule(cleanHash); } catch (e) {}
    }

    // Update Sidebar active state
    document.querySelectorAll('.nav-item').forEach(item => {
      const href = item.getAttribute('href');
      if (href === cleanHash) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Close mobile sidebar if open
    if (sidebar && sidebar.classList.contains('open')) {
      sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('active');
    }

    // Update Topbar Title Breadcrumb
    const breadcrumb = document.getElementById('page-breadcrumb');
    if (breadcrumb && routeEntry.meta.title) {
      breadcrumb.textContent = routeEntry.meta.title;
    }

    // Mount View safely with isolated error boundary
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

    // Initial load
    const initialHash = window.location.hash || (api.isAuthenticated() ? '#/dashboard' : '#/login');
    this.navigate(initialHash);
  }
};

export default router;
