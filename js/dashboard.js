// js/dashboard.js - Enterprise Business Dashboard UI with Real Database KPIs, Charts & Activity Feed

import { api } from './api.js';
import { ui } from './ui.js';
import { charts, CHART_COLORS } from './charts.js';

export async function mountDashboard(container) {
  container.innerHTML = `
    <div class="section-header-row">
      <div class="section-title-wrap">
        <h1>Executive Overview</h1>
        <p>Live financial performance, operating margins, inventory health &amp; receivables ledger</p>
      </div>
      <div class="filter-actions-row">
        <button type="button" class="btn btn-secondary" id="btn-dash-refresh" title="Refresh live metrics">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
        <a href="#/assistant" class="btn btn-secondary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Ask AI Assistant
        </a>
        <a href="#/reports" class="btn btn-secondary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Reports
        </a>
        <a href="#/invoices" class="btn btn-primary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New Invoice
        </a>
      </div>
    </div>

    <!-- Executive Operational Strip -->
    <div class="corp-hero-strip">
      <div style="display:flex; align-items:center; gap:0.85rem;">
        <div style="width:38px; height:38px; border-radius:var(--radius-sm); background:var(--accent-subtle); color:var(--accent-primary); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <div>
          <div style="font-size:0.86rem; font-weight:700; color:var(--brand-navy);">Live Database Command Summary</div>
          <div style="font-size:0.78rem; color:var(--text-secondary);" id="dash-summary-banner">Synchronizing real-time sales, expenditure &amp; SKU registers...</div>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <a href="#/port" class="btn btn-outline btn-sm">Open 3D Trade Port &rarr;</a>
        <a href="#/prediction" class="btn btn-outline btn-sm">View Forecast &rarr;</a>
      </div>
    </div>

    <!-- 5 KPI Cards Grid -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-header">
          <span class="kpi-label">Gross Revenue</span>
          <div class="kpi-icon-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
          </div>
        </div>
        <div class="kpi-value" id="dash-kpi-sales">-</div>
        <div class="kpi-footer">Cumulative sales turnover</div>
      </div>

      <div class="kpi-card" style="border-top-color: #DC2626;">
        <div class="kpi-header">
          <span class="kpi-label">Total Outlays</span>
          <div class="kpi-icon-pill" style="color:var(--status-danger-text); background-color:var(--status-danger-bg);">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          </div>
        </div>
        <div class="kpi-value" id="dash-kpi-expenses">-</div>
        <div class="kpi-footer">Operating + raw material costs</div>
      </div>

      <div class="kpi-card" style="border-top-color: #059669;">
        <div class="kpi-header">
          <span class="kpi-label">Net Profit</span>
          <div class="kpi-icon-pill" style="color:var(--status-success-text); background-color:var(--status-success-bg);">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          </div>
        </div>
        <div class="kpi-value" style="color:var(--status-success-text);" id="dash-kpi-profit">-</div>
        <div class="kpi-footer" id="dash-kpi-margin">Revenue &minus; Expenditure</div>
      </div>

      <div class="kpi-card" style="border-top-color: #D97706;">
        <div class="kpi-header">
          <span class="kpi-label">Pending Receivables</span>
          <div class="kpi-icon-pill" style="color:var(--status-warning-text); background-color:var(--status-warning-bg);">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
          </div>
        </div>
        <div class="kpi-value" style="color:var(--status-warning-text);" id="dash-kpi-pending">-</div>
        <div class="kpi-footer" id="dash-kpi-pending-count">-</div>
      </div>

      <div class="kpi-card" style="border-top-color: #475569;">
        <div class="kpi-header">
          <span class="kpi-label">Low Stock SKUs</span>
          <div class="kpi-icon-pill" style="color:var(--status-danger-text); background-color:var(--status-danger-bg);">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
          </div>
        </div>
        <div class="kpi-value" id="dash-kpi-lowstock">-</div>
        <div class="kpi-footer" id="dash-kpi-skus">Requiring purchase reorders</div>
      </div>
    </div>

    <!-- Charts Row 1: Line Chart Monthly Sales vs Expenses -->
    <div class="card" style="margin-bottom: 1.5rem;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Monthly Revenue vs. Operational Expenditure</h2>
          <span class="card-subtitle">Last 12 months financial performance trajectory</span>
        </div>
        <a href="#/profit-loss" class="btn btn-secondary btn-sm">Open P&amp;L Statement</a>
      </div>
      <div class="card-body">
        <div id="dash-sales-expenses-chart" style="height: 300px; position: relative;"></div>
      </div>
    </div>

    <!-- Charts Row 2: Expense Categories Doughnut & Top 5 Products Bar Chart -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem; margin-bottom: 1.5rem;">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Cost Center Breakdown</h2>
            <span class="card-subtitle">Expenses categorized by department</span>
          </div>
          <a href="#/expenses" class="btn btn-ghost btn-sm">Details &rarr;</a>
        </div>
        <div class="card-body">
          <div id="dash-expense-doughnut-chart" style="height: 250px; position: relative;"></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Top 5 Products by Revenue</h2>
            <span class="card-subtitle">Best performing catalog merchandise</span>
          </div>
          <a href="#/inventory" class="btn btn-ghost btn-sm">Catalog &rarr;</a>
        </div>
        <div class="card-body">
          <div id="dash-top-products-chart" style="height: 250px; position: relative;"></div>
        </div>
      </div>
    </div>

    <!-- Recent Activity Feed Card -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Recent Ledger Activity</h2>
          <span class="card-subtitle">Real-time transactions verified from Supabase</span>
        </div>
        <div style="display:flex; gap:0.5rem;">
          <a href="#/sales" class="btn btn-secondary btn-sm">All Sales</a>
          <a href="#/expenses" class="btn btn-secondary btn-sm">All Expenses</a>
        </div>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-responsive" id="dash-activity-list">
          <div style="padding: 2.5rem; text-align: center;"><span class="spinner"></span></div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-dash-refresh').addEventListener('click', () => loadDashboard(container));
  await loadDashboard(container);
}

async function loadDashboard(container) {
  try {
    const data = await api.get('/api/dashboard');
    const { kpis, monthlyComparison, expenseCategories, topProducts, recentActivity } = data;

    // Populate KPIs
    document.getElementById('dash-kpi-sales').textContent = ui.formatINR(kpis.totalSales);
    document.getElementById('dash-kpi-expenses').textContent = ui.formatINR(kpis.totalExpenses);
    document.getElementById('dash-kpi-profit').textContent = ui.formatINR(kpis.netProfit);

    const marginPct = kpis.totalSales > 0 ? ((kpis.netProfit / kpis.totalSales) * 100).toFixed(1) : '0';
    document.getElementById('dash-kpi-margin').textContent = `Net Profit Margin: ${marginPct}%`;

    document.getElementById('dash-kpi-pending').textContent = ui.formatINR(kpis.pendingPaymentsSum);
    document.getElementById('dash-kpi-pending-count').textContent = `${kpis.pendingPaymentsCount} pending invoice(s)`;

    document.getElementById('dash-kpi-lowstock').textContent = `${kpis.lowStockCount} items`;
    const skusEl = document.getElementById('dash-kpi-skus');
    if (skusEl) skusEl.textContent = `${kpis.totalSKUs || 0} total active catalog SKUs`;

    const summaryEl = document.getElementById('dash-summary-banner');
    if (summaryEl) {
      summaryEl.textContent = `Tracking ${kpis.totalSKUs || 0} active SKUs • Net Operating Margin ${marginPct}% • ${kpis.pendingPaymentsCount} pending client settlement(s)`;
    }

    // Render Line Chart: Monthly Sales vs Expenses
    charts.line('dash-sales-expenses-chart', {
      labels: monthlyComparison.months,
      datasets: [
        {
          label: 'Sales Revenue (₹)',
          data: monthlyComparison.sales,
          color: '#0B3B91',
          fill: true
        },
        {
          label: 'Total Expenses (₹)',
          data: monthlyComparison.expenses,
          color: '#DC2626',
          fill: false
        }
      ]
    });

    // Render Doughnut Chart: Expense Categories
    charts.doughnut('dash-expense-doughnut-chart', {
      labels: expenseCategories.labels,
      data: expenseCategories.data,
      colors: CHART_COLORS.palette
    });

    // Render Bar Chart: Top 5 Products
    charts.bar('dash-top-products-chart', {
      labels: topProducts.map(p => p.sku || p.name.slice(0, 12)),
      datasets: [{
        label: 'Gross Sales (₹)',
        data: topProducts.map(p => p.revenue),
        backgroundColor: '#0B3B91'
      }]
    });

    // Render Activity Feed
    const activityWrap = document.getElementById('dash-activity-list');
    if (activityWrap) {
      if (!recentActivity || recentActivity.length === 0) {
        activityWrap.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">No recent activity recorded.</p></div>';
      } else {
        activityWrap.innerHTML = `
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 44px;">Type</th>
                <th>Transaction Description</th>
                <th>Classification</th>
                <th class="table-col-num">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${recentActivity.map(act => `
                <tr>
                  <td>
                    <div style="width:28px; height:28px; border-radius:var(--radius-sm); background-color:${act.type === 'sale' ? 'var(--status-success-bg)' : 'var(--status-danger-bg)'}; display:flex; align-items:center; justify-content:center; color:${act.type === 'sale' ? 'var(--status-success-text)' : 'var(--status-danger-text)'};">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                        ${act.type === 'sale' ? '<polyline points="20 6 9 17 4 12"/>' : '<line x1="12" y1="5" x2="12" y2="19"/>'}
                      </svg>
                    </div>
                  </td>
                  <td>
                    <strong>${ui.escapeHtml(act.title)}</strong>
                    <div style="font-size:0.74rem; color:var(--text-muted);">${ui.formatDate(act.date)}</div>
                  </td>
                  <td><span class="chip ${act.type === 'sale' ? 'chip-success' : 'chip-warning'}">${ui.escapeHtml(act.badge)}</span></td>
                  <td class="table-col-num" style="font-weight:700; ${act.type === 'sale' ? 'color:var(--status-success-text);' : 'color:var(--status-danger-text);'}">
                    ${act.type === 'sale' ? '+' : '-'}${ui.formatINR(act.amount)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }
    }
  } catch (err) {
    ui.toast(`Dashboard error: ${err.message}`, 'error');
    const summaryEl = document.getElementById('dash-summary-banner');
    if (summaryEl) summaryEl.textContent = 'Unable to sync dashboard ledger right now. Retry when connection restores.';
    const activityWrap = document.getElementById('dash-activity-list');
    if (activityWrap) {
      ui.renderErrorCard(activityWrap, 'Dashboard Feed Unavailable', err.message, () => loadDashboard(container));
    }
  }
}
