// js/charts.js - Enterprise Chart.js Wrapper with Corporate Blue Palette & Resilient Fallback

const chartInstances = new Map();

export const CHART_COLORS = {
  blue: '#0B3B91',
  cobalt: '#2563EB',
  sky: '#0284C7',
  green: '#059669',
  amber: '#D97706',
  red: '#DC2626',
  slate: '#475569',
  gray: '#64748B',
  palette: [
    '#0B3B91', '#2563EB', '#0284C7', '#059669', '#D97706', '#DC2626', '#475569', '#0F766E', '#1D4ED8', '#64748B'
  ],
  paletteBg: [
    'rgba(11, 59, 145, 0.12)', 'rgba(37, 99, 235, 0.12)', 'rgba(2, 132, 199, 0.12)',
    'rgba(5, 150, 105, 0.12)', 'rgba(217, 119, 6, 0.12)', 'rgba(220, 38, 38, 0.12)'
  ]
};

function getOrCreateCanvas(containerId) {
  if (window.Chart) {
    window.Chart.defaults.color = '#475569';
    window.Chart.defaults.borderColor = '#E2E8F0';
    window.Chart.defaults.font.family = 'Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  }

  const container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
  if (!container) return null;

  // Clean up existing instance
  if (chartInstances.has(container.id)) {
    try {
      chartInstances.get(container.id).destroy();
    } catch (e) {}
    chartInstances.delete(container.id);
  }

  // Fallback if Chart.js CDN failed to load
  if (!window.Chart) {
    container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">Chart visualization library unavailable offline. Tabular ledgers remain active.</p></div>';
    return null;
  }

  let canvas;
  if (container.tagName.toLowerCase() === 'canvas') {
    canvas = container;
  } else {
    container.innerHTML = '<canvas style="max-height: 100%; width: 100%;"></canvas>';
    canvas = container.querySelector('canvas');
  }

  return { container, canvas };
}

export const charts = {
  destroy(containerId) {
    if (chartInstances.has(containerId)) {
      try {
        chartInstances.get(containerId).destroy();
      } catch (e) {}
      chartInstances.delete(containerId);
    }
  },

  destroyAll() {
    chartInstances.forEach(instance => {
      try { instance.destroy(); } catch (e) {}
    });
    chartInstances.clear();
  },

  // 1. LINE CHART
  line(containerId, { labels, datasets, title = '', isCurrency = true, stepped = false }) {
    const target = getOrCreateCanvas(containerId);
    if (!target) return null;

    if (!labels || labels.length === 0) {
      target.container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">No data available for this chart</p></div>';
      return null;
    }

    try {
      const ctx = target.canvas.getContext('2d');
      const chart = new window.Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: datasets.map((ds, idx) => ({
            label: ds.label,
            data: ds.data,
            borderColor: ds.color || CHART_COLORS.palette[idx % CHART_COLORS.palette.length],
            backgroundColor: ds.backgroundColor || (ds.fill ? CHART_COLORS.paletteBg[idx % CHART_COLORS.paletteBg.length] : 'transparent'),
            fill: Boolean(ds.fill),
            tension: ds.tension !== undefined ? ds.tension : 0.28,
            borderDash: ds.borderDash || [],
            pointRadius: ds.pointRadius !== undefined ? ds.pointRadius : 3,
            pointHoverRadius: 5,
            borderWidth: ds.borderWidth || 2.25
          }))
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              display: datasets.length > 1,
              position: 'top',
              align: 'end',
              labels: { font: { family: 'Inter', size: 12, weight: 600 }, boxWidth: 12, usePointStyle: true }
            },
            tooltip: {
              backgroundColor: '#071D49',
              titleColor: '#FFFFFF',
              bodyColor: '#E2E8F0',
              padding: 10,
              cornerRadius: 6,
              callbacks: {
                label(context) {
                  const val = context.parsed.y;
                  return ` ${context.dataset.label}: ${isCurrency ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val) : val}`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Inter', size: 11 }, color: '#64748B' }
            },
            y: {
              grid: { color: '#EEF2F7' },
              ticks: {
                font: { family: 'JetBrains Mono', size: 11 },
                color: '#64748B',
                callback(value) {
                  if (!isCurrency) return value;
                  if (Math.abs(value) >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
                  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
                  return `₹${value}`;
                }
              }
            }
          }
        }
      });

      chartInstances.set(target.container.id || containerId, chart);
      return chart;
    } catch (err) {
      target.container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">Unable to render chart visualization.</p></div>';
      return null;
    }
  },

  // 2. BAR CHART
  bar(containerId, { labels, datasets, horizontal = false, stacked = false, isCurrency = true }) {
    const target = getOrCreateCanvas(containerId);
    if (!target) return null;

    if (!labels || labels.length === 0) {
      target.container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">No data available for this chart</p></div>';
      return null;
    }

    try {
      const ctx = target.canvas.getContext('2d');
      const chart = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: datasets.map((ds, idx) => ({
            label: ds.label,
            data: ds.data,
            backgroundColor: ds.backgroundColor || CHART_COLORS.palette[idx % CHART_COLORS.palette.length],
            borderColor: ds.borderColor || 'transparent',
            borderRadius: 4,
            maxBarThickness: 42
          }))
        },
        options: {
          indexAxis: horizontal ? 'y' : 'x',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: datasets.length > 1,
              position: 'top',
              align: 'end',
              labels: { font: { family: 'Inter', size: 12, weight: 600 }, boxWidth: 12 }
            },
            tooltip: {
              backgroundColor: '#071D49',
              titleColor: '#FFFFFF',
              bodyColor: '#E2E8F0',
              padding: 10,
              cornerRadius: 6,
              callbacks: {
                label(context) {
                  const val = horizontal ? context.parsed.x : context.parsed.y;
                  return ` ${context.dataset.label}: ${isCurrency ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val) : val}`;
                }
              }
            }
          },
          scales: {
            x: {
              stacked,
              grid: { display: horizontal, color: '#EEF2F7' },
              ticks: {
                font: { family: horizontal ? 'JetBrains Mono' : 'Inter', size: 11 },
                color: '#64748B',
                callback(value) {
                  if (!horizontal || !isCurrency) return value;
                  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                  return `₹${value}`;
                }
              }
            },
            y: {
              stacked,
              grid: { color: horizontal ? 'transparent' : '#EEF2F7' },
              ticks: {
                font: { family: horizontal ? 'Inter' : 'JetBrains Mono', size: 11 },
                color: '#64748B',
                callback(value) {
                  if (horizontal || !isCurrency) return value;
                  if (Math.abs(value) >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
                  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
                  return `₹${value}`;
                }
              }
            }
          }
        }
      });

      chartInstances.set(target.container.id || containerId, chart);
      return chart;
    } catch (err) {
      target.container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">Unable to render chart visualization.</p></div>';
      return null;
    }
  },

  // 3. DOUGHNUT / PIE CHART
  doughnut(containerId, { labels, data, colors = [], isCurrency = true, cutout = '66%' }) {
    const target = getOrCreateCanvas(containerId);
    if (!target) return null;

    if (!labels || labels.length === 0 || !data || data.length === 0) {
      target.container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">No data available</p></div>';
      return null;
    }

    try {
      const ctx = target.canvas.getContext('2d');
      const chart = new window.Chart(ctx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data,
            backgroundColor: colors.length > 0 ? colors : CHART_COLORS.palette.slice(0, data.length),
            borderWidth: 2,
            borderColor: '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout,
          plugins: {
            legend: {
              position: 'right',
              labels: { font: { family: 'Inter', size: 12 }, boxWidth: 12, padding: 14, color: '#475569' }
            },
            tooltip: {
              backgroundColor: '#071D49',
              titleColor: '#FFFFFF',
              bodyColor: '#E2E8F0',
              padding: 10,
              cornerRadius: 6,
              callbacks: {
                label(context) {
                  const val = context.parsed;
                  return ` ${context.label}: ${isCurrency ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val) : val}`;
                }
              }
            }
          }
        }
      });

      chartInstances.set(target.container.id || containerId, chart);
      return chart;
    } catch (err) {
      target.container.innerHTML = '<div class="empty-state" style="padding:2rem;"><p class="empty-desc">Unable to render chart visualization.</p></div>';
      return null;
    }
  }
};

export default charts;
