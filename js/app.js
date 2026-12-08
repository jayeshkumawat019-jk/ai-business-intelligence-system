// js/app.js - Main Client Application Entrypoint
// Registers Public 3D World, Login Portal, Account Profile & All 25 Business Intelligence Modules

import { router } from './router.js';
import { api } from './api.js';
import { ui } from './ui.js';

import { mountPravahPublic } from './pravahPublic.js';
import { mountLogin } from './auth.js';
import { mountProfile } from './profile.js';
import { mountPortExperience } from './port/portExperience.js';
import { mountDashboard } from './dashboard.js';
import { mountAssistant } from './assistant.js';
import { mountPrediction } from './prediction.js';
import { mountComparison } from './comparison.js';
import { mountSuggestions } from './suggestions.js';
import { mountReports } from './reports.js';
import { mountSales } from './sales.js';
import { mountExpenses } from './expenses.js';
import { mountProfitLoss } from './profitLoss.js';
import { mountInvoices } from './invoices.js';
import { mountPayments } from './payments.js';
import { mountBudgets } from './budgets.js';
import { mountCashflow } from './cashflow.js';
import { mountTax } from './tax.js';
import { mountInventory } from './inventory.js';
import { mountLowStock } from './lowStock.js';
import { mountCustomers } from './customers.js';
import { mountSuppliers } from './suppliers.js';
import { mountEmployees } from './employees.js';
import { mountPricing } from './pricing.js';
import { mountImportExport } from './importExport.js';
import { mountReminders } from './reminders.js';
import { mountGoals } from './goals.js';
import { mountDocuments } from './documents.js';
import { mount as mountDataImportExport } from './dataImportExport.js';

const MODULE_DIRECTORY = [
  { path: '#/home', title: 'PRAVAH Global 3D World', keywords: ['public', 'world', 'aircraft', 'ship', 'hero'] },
  { path: '#/dashboard', title: 'Executive Dashboard', keywords: ['kpi', 'summary', 'overview', 'home', 'revenue'] },
  { path: '#/assistant', title: 'PRAVAH AI Assistant', keywords: ['ai', 'chat', 'gemini', 'bot', 'help', 'ask'] },
  { path: '#/prediction', title: 'Sales & Profit Prediction', keywords: ['forecast', 'predict', 'regression', 'trend'] },
  { path: '#/comparison', title: 'Period Comparison', keywords: ['compare', 'delta', 'growth', 'quarter', 'month'] },
  { path: '#/suggestions', title: 'AI Growth Suggestions', keywords: ['tips', 'advice', 'optimize', 'cost cutting'] },
  { path: '#/reports', title: 'Automatic Business Reports', keywords: ['statement', 'pdf', 'excel', 'csv', 'audit'] },
  { path: '#/port', title: '3D Global Trade Port', keywords: ['3d', 'port', 'ship', 'crane', 'warehouse', 'truck'] },
  { path: '#/sales', title: 'Sales Management', keywords: ['revenue', 'orders', 'clients', 'transactions'] },
  { path: '#/expenses', title: 'Expense Management', keywords: ['bills', 'spending', 'costs', 'vouchers'] },
  { path: '#/profit-loss', title: 'Profit & Loss Statement', keywords: ['p&l', 'margins', 'cogs', 'net profit'] },
  { path: '#/invoices', title: 'Invoice Generator', keywords: ['bill', 'tax invoice', 'gst', 'pdf', 'client'] },
  { path: '#/payments', title: 'Payment Tracking', keywords: ['receivable', 'overdue', 'cheque', 'upi', 'neft'] },
  { path: '#/budgets', title: 'Budget Management', keywords: ['caps', 'spending limits', 'variance', 'warning'] },
  { path: '#/cashflow', title: 'Cash Flow Management', keywords: ['inflow', 'outflow', 'liquidity', 'balance'] },
  { path: '#/tax', title: 'Tax (GST) Compliance', keywords: ['gst', 'cgst', 'sgst', 'igst', 'itc', 'returns'] },
  { path: '#/inventory', title: 'Inventory Management', keywords: ['stock', 'sku', 'warehouse', 'items', 'materials'] },
  { path: '#/low-stock', title: 'Low Stock Alerts', keywords: ['reorder', 'critical', 'shortage', 'replenish'] },
  { path: '#/customers', title: 'Customer Management', keywords: ['clients', 'buyers', 'contacts', 'accounts'] },
  { path: '#/suppliers', title: 'Supplier Management', keywords: ['vendors', 'procurement', 'payables'] },
  { path: '#/employees', title: 'Workforce & Payroll', keywords: ['staff', 'attendance', 'salaries', 'salary slip'] },
  { path: '#/pricing', title: 'Product Pricing Calculator', keywords: ['markup', 'margins', 'break even', 'formula'] },
  { path: '#/import-export', title: 'PRAVAH Exim Landed Cost', keywords: ['customs', 'duty', 'frankfurter', 'weather', 'port'] },
  { path: '#/reminders', title: 'Business Reminders', keywords: ['deadlines', 'alerts', 'holidays', 'nager'] },
  { path: '#/goals', title: 'Goal Tracker', keywords: ['milestones', 'targets', 'quarterly', 'progress'] },
  { path: '#/documents', title: 'Document Vault', keywords: ['storage', 'upload', 'receipts', 'contracts', 'files'] },
  { path: '#/data', title: 'Bulk Data Import & Export', keywords: ['csv', 'excel', 'xlsx', 'ingest', 'backup'] },
  { path: '#/profile', title: 'Account Profile & Security', keywords: ['profile', 'password', 'sessions', 'account'] }
];

function syncSidebarUser() {
  const u = api.getUser();
  const nameEl = document.getElementById('sidebar-user-name');
  const roleEl = document.getElementById('sidebar-user-role');
  const avatarEl = document.getElementById('sidebar-user-avatar');
  if (!u) return;
  const fullName = u.fullName || u.name || 'Authenticated User';
  const roleLabel = (u.role || 'analyst').replace(/_/g, ' ');
  const initials = fullName.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'PR';
  if (nameEl) nameEl.textContent = fullName;
  if (roleEl) roleEl.textContent = roleLabel;
  if (avatarEl) avatarEl.textContent = initials;
}

document.addEventListener('DOMContentLoaded', () => {
  // 1. Register All Routes
  router.register('#/', mountPravahPublic, { title: 'PRAVAH Global' });
  router.register('#/home', mountPravahPublic, { title: 'PRAVAH Global' });
  router.register('#/login', mountLogin, { title: 'Sign In' });
  router.register('#/profile', mountProfile, { title: 'Profile & Security' });
  router.register('#/port', mountPortExperience, { title: '3D Global Trade Engine' });
  router.register('#/dashboard', mountDashboard, { title: 'Executive Dashboard' });
  router.register('#/assistant', mountAssistant, { title: 'PRAVAH AI Assistant' });
  router.register('#/prediction', mountPrediction, { title: 'Sales & Profit Forecast' });
  router.register('#/comparison', mountComparison, { title: 'Period-over-Period Comparison' });
  router.register('#/suggestions', mountSuggestions, { title: 'AI Strategic Suggestions' });
  router.register('#/reports', mountReports, { title: 'Executive Reports & Statements' });
  router.register('#/sales', mountSales, { title: 'Commercial Sales Management' });
  router.register('#/expenses', mountExpenses, { title: 'Operational Expense Management' });
  router.register('#/profit-loss', mountProfitLoss, { title: 'Profit & Loss Statement' });
  router.register('#/invoices', mountInvoices, { title: 'Invoice Generator' });
  router.register('#/payments', mountPayments, { title: 'Payment Tracking & Receivables' });
  router.register('#/budgets', mountBudgets, { title: 'Budget Management' });
  router.register('#/cashflow', mountCashflow, { title: 'Cash Flow Management' });
  router.register('#/tax', mountTax, { title: 'Tax (GST) Calculator' });
  router.register('#/inventory', mountInventory, { title: 'Inventory & Stock Management' });
  router.register('#/low-stock', mountLowStock, { title: 'Low Stock Alert Center' });
  router.register('#/customers', mountCustomers, { title: 'Customer Directory & Accounts' });
  router.register('#/suppliers', mountSuppliers, { title: 'Supplier & Vendor Accounts' });
  router.register('#/employees', mountEmployees, { title: 'Workforce & Payroll Management' });
  router.register('#/pricing', mountPricing, { title: 'Product Pricing & Margin Calculator' });
  router.register('#/import-export', mountImportExport, { title: 'PRAVAH Exim Landed Cost' });
  router.register('#/reminders', mountReminders, { title: 'Business Reminders & Compliance' });
  router.register('#/goals', mountGoals, { title: 'Business Goal Tracker' });
  router.register('#/documents', mountDocuments, { title: 'Document Vault & File Storage' });
  router.register('#/data', mountDataImportExport, { title: 'Bulk Data Import & Export Hub' });

  // 2. Mobile Sidebar & Navigation UI Events
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  if (mobileToggle && sidebar && overlay) {
    mobileToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('active');
    });

    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  }

  // 3. Stateful User Sign Out
  const logoutBtn = document.getElementById('btn-sidebar-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await api.logout();
      ui.toast('Signed out securely.', 'info');
    });
  }

  // 4. Global Search Dropdown + Keyboard Shortcut
  const searchInput = document.getElementById('global-search-input');
  const searchDropdown = document.getElementById('global-search-dropdown');

  if (searchInput && searchDropdown) {
    const closeDropdown = () => {
      searchDropdown.classList.remove('open');
      searchDropdown.innerHTML = '';
    };

    const renderMatches = (query) => {
      const q = query.trim().toLowerCase();
      if (!q) { closeDropdown(); return []; }

      const matches = MODULE_DIRECTORY.filter(m =>
        m.title.toLowerCase().includes(q) ||
        m.path.toLowerCase().includes(q) ||
        m.keywords.some(k => k.includes(q) || q.includes(k))
      ).slice(0, 7);

      if (matches.length === 0) {
        searchDropdown.innerHTML = `<div class="global-search-item" style="cursor:default; color:var(--text-muted);">No matching modules found</div>`;
      } else {
        searchDropdown.innerHTML = matches.map((m, idx) => `
          <div class="global-search-item ${idx === 0 ? 'active' : ''}" data-path="${m.path}" role="option">
            <span>${ui.escapeHtml(m.title)}</span>
            <span class="global-search-route">${ui.escapeHtml(m.path)}</span>
          </div>
        `).join('');

        searchDropdown.querySelectorAll('.global-search-item[data-path]').forEach(item => {
          item.addEventListener('mousedown', (e) => {
            e.preventDefault();
            window.location.hash = item.dataset.path;
            searchInput.value = '';
            searchInput.blur();
            closeDropdown();
          });
        });
      }

      searchDropdown.classList.add('open');
      return matches;
    };

    window.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInput) {
        closeDropdown();
        searchInput.blur();
      }
    });

    searchInput.addEventListener('input', () => renderMatches(searchInput.value));
    searchInput.addEventListener('blur', () => setTimeout(closeDropdown, 140));
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = searchInput.value.trim().toLowerCase();
        if (!query) return;
        const matches = renderMatches(query);
        if (matches.length > 0) {
          window.location.hash = matches[0].path;
          searchInput.value = '';
          searchInput.blur();
          closeDropdown();
        } else {
          ui.toast(`No matching module found for "${query}"`, 'info');
        }
      }
    });
  }

  // 5. Sync User Snippet & Alert Badges
  syncSidebarUser();
  window.addEventListener('pravah-auth-changed', syncSidebarUser);
  updateGlobalAlertBadges();
  window.addEventListener('hashchange', () => {
    if (api.isAuthenticated()) updateGlobalAlertBadges();
  });

  // 6. Launch Router
  router.init();
});

async function updateGlobalAlertBadges() {
  if (!api.isAuthenticated()) return;

  try {
    const [lowStockData, reminderData] = await Promise.allSettled([
      api.get('/api/low-stock'),
      api.get('/api/reminders')
    ]);

    if (lowStockData.status === 'fulfilled' && lowStockData.value) {
      const items = lowStockData.value.lowStockItems || lowStockData.value.items || [];
      const count = items.length;
      const sidebarBadge = document.getElementById('sidebar-lowstock-badge');
      const topbarPill = document.getElementById('topbar-lowstock-pill');
      const topbarCount = document.getElementById('topbar-lowstock-count');

      if (count > 0) {
        if (sidebarBadge) { sidebarBadge.textContent = count; sidebarBadge.style.display = 'inline-block'; }
        if (topbarPill && topbarCount) { topbarCount.textContent = `${count} item${count > 1 ? 's' : ''} low`; topbarPill.style.display = 'inline-flex'; }
      } else {
        if (sidebarBadge) sidebarBadge.style.display = 'none';
        if (topbarPill) topbarPill.style.display = 'none';
      }
    }

    if (reminderData.status === 'fulfilled' && reminderData.value) {
      const reminders = reminderData.value.reminders || reminderData.value || [];
      const pendingCount = typeof reminderData.value.pendingCount === 'number'
        ? reminderData.value.pendingCount
        : (Array.isArray(reminders) ? reminders.filter(r => !r.is_done).length : 0);
      const topbarRemindersPill = document.getElementById('topbar-reminders-pill');
      const topbarRemindersCount = document.getElementById('topbar-reminders-count');

      if (pendingCount > 0 && topbarRemindersPill && topbarRemindersCount) {
        topbarRemindersCount.textContent = `${pendingCount} due`;
        topbarRemindersPill.style.display = 'inline-flex';
      } else if (topbarRemindersPill) {
        topbarRemindersPill.style.display = 'none';
      }
    }
  } catch (err) {
    console.debug('Badge update failed:', err);
  }
}
