// netlify/functions/_lib/aiTools.js
// Structured Business Tool-Calling Engine for the AI Assistant.
// Connects Gemini (and local fallback) to all 25 modules via real DB queries,
// financial calculations, and confirmation-gated write operations.

const db = require('./db');
const { round, formatINR } = require('./money');
const { validateRequired, validateNumber, validateDate, validateEnum, sanitizeText } = require('./validate');

// Gemini Function Declarations (OpenAPI-compatible schema)
const TOOL_DECLARATIONS = [
  {
    name: 'get_business_overview',
    description: 'Get real-time executive KPIs: total sales, expenses, net profit, margin %, pending receivables, low-stock count, customers, suppliers, employees, and goals.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'query_sales_and_revenue',
    description: 'Query sales transactions, revenue totals, units sold, and top-selling products. Optionally filter by month (YYYY-MM) or payment mode.',
    parameters: {
      type: 'OBJECT',
      properties: {
        month: { type: 'STRING', description: 'Optional month filter in YYYY-MM format, e.g. 2026-10' },
        payment_mode: { type: 'STRING', description: 'Optional payment mode: Cash, UPI, Bank Transfer, Cheque, Credit Card' }
      }
    }
  },
  {
    name: 'query_expenses_and_budgets',
    description: 'Analyze operational expenses by category and compare actual monthly spending against budget caps.',
    parameters: {
      type: 'OBJECT',
      properties: {
        category: { type: 'STRING', description: 'Optional category: Rent, Salaries, Utilities, Raw Material, Transport, Marketing, Other' },
        month: { type: 'STRING', description: 'Optional month in YYYY-MM format' }
      }
    }
  },
  {
    name: 'get_inventory_status',
    description: 'Inspect product catalog, stock levels, reorder alerts, and total inventory valuation. Can filter to low-stock items only or search by keyword.',
    parameters: {
      type: 'OBJECT',
      properties: {
        only_low_stock: { type: 'BOOLEAN', description: 'Set true to return only products at or below reorder level' },
        search: { type: 'STRING', description: 'Optional product name, SKU, or category keyword' }
      }
    }
  },
  {
    name: 'get_customers_and_suppliers',
    description: 'Retrieve customer accounts (with total spent) and supplier accounts (with amounts owed).',
    parameters: {
      type: 'OBJECT',
      properties: {
        search: { type: 'STRING', description: 'Optional customer or supplier name filter' }
      }
    }
  },
  {
    name: 'get_invoices_and_payments',
    description: 'Inspect invoices (Paid, Pending, Overdue) and payment tracking records.',
    parameters: {
      type: 'OBJECT',
      properties: {
        status: { type: 'STRING', description: 'Optional status filter: Paid, Pending, Overdue, Received' }
      }
    }
  },
  {
    name: 'calculate_profit_loss_and_cashflow',
    description: 'Calculate Profit & Loss (Gross Revenue, COGS, Operating Expenses, Net Profit, Margin %) and monthly Cash Flow (Inflow, Outflow, Net Cash) for an optional date range.',
    parameters: {
      type: 'OBJECT',
      properties: {
        startDate: { type: 'STRING', description: 'Start date YYYY-MM-DD (default 2025-12-01)' },
        endDate: { type: 'STRING', description: 'End date YYYY-MM-DD (default 2026-11-30)' }
      }
    }
  },
  {
    name: 'calculate_gst_tax',
    description: 'Calculate Output GST on sales, Input Tax Credit (ITC) on purchases, and Net GST Payable for a given month (YYYY-MM).',
    parameters: {
      type: 'OBJECT',
      properties: {
        period: { type: 'STRING', description: 'Month in YYYY-MM format, e.g. 2026-10' }
      }
    }
  },
  {
    name: 'get_forecast_and_comparison',
    description: 'Run OLS linear regression forecast for future monthly sales & profit, or compare two months side-by-side.',
    parameters: {
      type: 'OBJECT',
      properties: {
        forecast_months: { type: 'NUMBER', description: 'Number of months to forecast (3 to 6)' },
        compare_period_a: { type: 'STRING', description: 'First month YYYY-MM for comparison' },
        compare_period_b: { type: 'STRING', description: 'Second month YYYY-MM for comparison' }
      }
    }
  },
  {
    name: 'get_workforce_goals_reminders',
    description: 'Get summary of employees & payroll, active business goals, upcoming/overdue reminders, and stored documents.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'create_reminder',
    description: 'Propose creating a new business reminder (requires user confirmation before saving).',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Reminder title' },
        due_date: { type: 'STRING', description: 'Due date in YYYY-MM-DD format' },
        category: { type: 'STRING', description: 'Category: Payment, Tax, Inventory, Compliance, General' },
        priority: { type: 'STRING', description: 'Priority: High, Medium, Low' }
      },
      required: ['title', 'due_date']
    }
  },
  {
    name: 'create_expense_entry',
    description: 'Propose recording a new operational expense (requires user confirmation before saving).',
    parameters: {
      type: 'OBJECT',
      properties: {
        expense_date: { type: 'STRING', description: 'Date YYYY-MM-DD' },
        category: { type: 'STRING', description: 'Rent, Salaries, Utilities, Raw Material, Transport, Marketing, or Other' },
        amount: { type: 'NUMBER', description: 'Expense amount in INR (> 0)' },
        description: { type: 'STRING', description: 'Short expense description' },
        payment_mode: { type: 'STRING', description: 'Cash, UPI, Bank Transfer, Cheque, or Credit Card' }
      },
      required: ['expense_date', 'category', 'amount', 'description']
    }
  }
];

const WRITE_TOOLS = new Set(['create_reminder', 'create_expense_entry']);

async function executeReadTool(name, args = {}) {
  switch (name) {
    case 'get_business_overview': {
      const [sales, expenses, products, payments, customers, suppliers, employees, goals] = await Promise.all([
        db.getAll('sales'), db.getAll('expenses'), db.getAll('products'),
        db.getAll('payments'), db.getAll('customers'), db.getAll('suppliers'),
        db.getAll('employees'), db.getAll('goals')
      ]);

      const totalSales = round(sales.reduce((acc, s) => acc + Number(s.amount || 0), 0));
      const totalExpenses = round(expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0));
      const netProfit = round(totalSales - totalExpenses);
      const marginPct = totalSales > 0 ? round((netProfit / totalSales) * 100) : 0;

      const pendingReceivables = round(
        payments
          .filter(p => p.type === 'inflow' && (p.status === 'Pending' || p.status === 'Overdue'))
          .reduce((acc, p) => acc + Number(p.amount || p.total_due || 0), 0)
      );
      const lowStockItems = products.filter(p => Number(p.stock) <= Number(p.reorder_level));
      const inventoryValue = round(products.reduce((acc, p) => acc + Number(p.stock || 0) * Number(p.cost_price || 0), 0));

      return {
        totalSales,
        totalSalesFormatted: formatINR(totalSales),
        totalExpenses,
        totalExpensesFormatted: formatINR(totalExpenses),
        netProfit,
        netProfitFormatted: formatINR(netProfit),
        profitMarginPct: marginPct,
        pendingReceivables,
        pendingReceivablesFormatted: formatINR(pendingReceivables),
        totalProducts: products.length,
        lowStockCount: lowStockItems.length,
        lowStockNames: lowStockItems.slice(0, 6).map(p => `${p.name} (${p.stock}/${p.reorder_level})`),
        inventoryValuationFormatted: formatINR(inventoryValue),
        customersCount: customers.length,
        suppliersCount: suppliers.length,
        employeesCount: employees.length,
        activeGoalsCount: goals.length
      };
    }

    case 'query_sales_and_revenue': {
      const [sales, products, customers] = await Promise.all([
        db.getAll('sales'), db.getAll('products'), db.getAll('customers')
      ]);
      const prodMap = new Map(products.map(p => [p.id, p.name]));
      const custMap = new Map(customers.map(c => [c.id, c.name]));

      let filtered = sales;
      if (args.month) filtered = filtered.filter(s => String(s.sale_date || '').startsWith(args.month));
      if (args.payment_mode) filtered = filtered.filter(s => (s.payment_mode || '').toLowerCase() === args.payment_mode.toLowerCase());

      const totalRevenue = round(filtered.reduce((acc, s) => acc + Number(s.amount || 0), 0));
      const totalUnits = filtered.reduce((acc, s) => acc + Number(s.quantity || 0), 0);

      const byProd = new Map();
      filtered.forEach(s => {
        const pname = prodMap.get(s.product_id) || 'Product';
        byProd.set(pname, round((byProd.get(pname) || 0) + Number(s.amount || 0)));
      });
      const topProducts = Array.from(byProd.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([product, revenue]) => ({ product, revenueFormatted: formatINR(revenue) }));

      return {
        transactionsCount: filtered.length,
        totalUnits,
        totalRevenueFormatted: formatINR(totalRevenue),
        avgOrderValueFormatted: formatINR(filtered.length > 0 ? totalRevenue / filtered.length : 0),
        topProducts,
        recentTransactions: filtered.slice(0, 5).map(s => ({
          date: s.sale_date,
          product: prodMap.get(s.product_id) || 'Product',
          customer: custMap.get(s.customer_id) || 'Direct Client',
          qty: s.quantity,
          amount: formatINR(s.amount)
        }))
      };
    }

    case 'query_expenses_and_budgets': {
      const [expenses, budgets] = await Promise.all([db.getAll('expenses'), db.getAll('budgets')]);
      let filtered = expenses;
      if (args.month) filtered = filtered.filter(e => String(e.expense_date || '').startsWith(args.month));
      if (args.category) filtered = filtered.filter(e => (e.category || '').toLowerCase() === args.category.toLowerCase());

      const total = round(filtered.reduce((acc, e) => acc + Number(e.amount || 0), 0));
      const byCat = {};
      filtered.forEach(e => {
        byCat[e.category] = round((byCat[e.category] || 0) + Number(e.amount || 0));
      });

      const budgetStatus = budgets.map(b => {
        const spent = byCat[b.category] || 0;
        const limit = Number(b.monthly_limit || b.amount || 0);
        const pct = limit > 0 ? round((spent / limit) * 100) : 0;
        return { category: b.category, budget: formatINR(limit), spent: formatINR(spent), utilizationPct: pct };
      });

      return {
        entriesCount: filtered.length,
        totalExpensesFormatted: formatINR(total),
        categoryBreakdown: Object.entries(byCat)
          .sort((a, b) => b[1] - a[1])
          .map(([cat, amt]) => ({ category: cat, amountFormatted: formatINR(amt) })),
        budgetComparison: budgetStatus
      };
    }

    case 'get_inventory_status': {
      const products = await db.getAll('products');
      let list = products;
      if (args.only_low_stock) {
        list = list.filter(p => Number(p.stock) <= Number(p.reorder_level));
      }
      if (args.search) {
        const q = args.search.toLowerCase();
        list = list.filter(p =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
        );
      }

      const totalValuation = round(list.reduce((acc, p) => acc + Number(p.stock || 0) * Number(p.cost_price || 0), 0));
      return {
        matchedCount: list.length,
        totalValuationFormatted: formatINR(totalValuation),
        items: list.slice(0, 15).map(p => ({
          sku: p.sku,
          name: p.name,
          category: p.category,
          stock: p.stock,
          reorderLevel: p.reorder_level,
          costPrice: formatINR(p.cost_price),
          sellingPrice: formatINR(p.selling_price),
          status: Number(p.stock) <= Number(p.reorder_level) ? 'LOW STOCK' : 'HEALTHY'
        }))
      };
    }

    case 'get_customers_and_suppliers': {
      const [customers, suppliers, sales] = await Promise.all([
        db.getAll('customers'), db.getAll('suppliers'), db.getAll('sales')
      ]);
      const spentByCust = new Map();
      sales.forEach(s => {
        if (s.customer_id) spentByCust.set(s.customer_id, round((spentByCust.get(s.customer_id) || 0) + Number(s.amount || 0)));
      });

      const q = (args.search || '').toLowerCase();
      const custList = customers
        .filter(c => !q || (c.name || '').toLowerCase().includes(q))
        .map(c => ({ name: c.name, phone: c.phone, gst: c.gst_number, totalSpent: formatINR(spentByCust.get(c.id) || 0) }))
        .slice(0, 10);

      const supList = suppliers
        .filter(s => !q || (s.name || '').toLowerCase().includes(q))
        .map(s => ({ name: s.name, contact: s.phone || s.email, amountOwed: formatINR(s.amount_owed || 0) }))
        .slice(0, 10);

      return { customersCount: customers.length, suppliersCount: suppliers.length, customers: custList, suppliers: supList };
    }

    case 'get_invoices_and_payments': {
      const [invoices, payments] = await Promise.all([db.getAll('invoices'), db.getAll('payments')]);
      const stFilter = (args.status || '').toLowerCase();

      const invList = invoices
        .filter(i => !stFilter || (i.status || '').toLowerCase() === stFilter)
        .slice(0, 10)
        .map(i => ({ invoiceNo: i.invoice_number, date: i.invoice_date, total: formatINR(i.grand_total), status: i.status }));

      const payList = payments
        .filter(p => !stFilter || (p.status || '').toLowerCase() === stFilter)
        .slice(0, 10)
        .map(p => ({ type: p.type, dueDate: p.due_date, amount: formatINR(p.amount || p.total_due || 0), status: p.status }));

      return { totalInvoices: invoices.length, totalPayments: payments.length, invoices: invList, payments: payList };
    }

    case 'calculate_profit_loss_and_cashflow': {
      const startDate = args.startDate || '2025-12-01';
      const endDate = args.endDate || '2026-11-30';
      const [allSales, allExpenses] = await Promise.all([db.getAll('sales'), db.getAll('expenses')]);

      const sales = allSales.filter(s => s.sale_date >= startDate && s.sale_date <= endDate);
      const expenses = allExpenses.filter(e => e.expense_date >= startDate && e.expense_date <= endDate);

      const grossRevenue = round(sales.reduce((a, s) => a + Number(s.amount || 0), 0));
      let cogs = 0;
      let opEx = 0;
      expenses.forEach(e => {
        const amt = Number(e.amount || 0);
        if (e.category === 'Raw Material') cogs = round(cogs + amt);
        else opEx = round(opEx + amt);
      });
      const grossProfit = round(grossRevenue - cogs);
      const netProfit = round(grossRevenue - cogs - opEx);
      const marginPct = grossRevenue > 0 ? round((netProfit / grossRevenue) * 100) : 0;

      return {
        period: `${startDate} to ${endDate}`,
        grossRevenueFormatted: formatINR(grossRevenue),
        cogsFormatted: formatINR(cogs),
        grossProfitFormatted: formatINR(grossProfit),
        operatingExpensesFormatted: formatINR(opEx),
        netProfitFormatted: formatINR(netProfit),
        netMarginPct: marginPct
      };
    }

    case 'calculate_gst_tax': {
      const period = args.period || '2026-10';
      const [sales, expenses, taxRecords] = await Promise.all([
        db.getAll('sales'), db.getAll('expenses'), db.getAll('tax_records')
      ]);

      const monthSales = sales.filter(s => String(s.sale_date || '').startsWith(period));
      const monthExp = expenses.filter(e => String(e.expense_date || '').startsWith(period));
      const rev = round(monthSales.reduce((a, s) => a + Number(s.amount || 0), 0));
      const rawMat = round(monthExp.filter(e => e.category === 'Raw Material').reduce((a, e) => a + Number(e.amount || 0), 0));

      const existing = taxRecords.find(t => t.period === period);
      const outputGst = existing ? Number(existing.output_tax) : round(rev * 0.18);
      const inputCredit = existing ? Number(existing.input_tax) : round(rawMat * 0.18);
      const netPayable = round(outputGst - inputCredit);

      return {
        period,
        taxableSalesFormatted: formatINR(rev),
        outputGstFormatted: formatINR(outputGst),
        inputTaxCreditFormatted: formatINR(inputCredit),
        netGstPayableFormatted: formatINR(netPayable),
        note: 'Estimated at standard 18% industrial slab; verify against official GST portal rules.'
      };
    }

    case 'get_forecast_and_comparison': {
      const [sales, expenses] = await Promise.all([db.getAll('sales'), db.getAll('expenses')]);
      const byMonth = new Map();
      sales.forEach(s => {
        const m = String(s.sale_date || '').slice(0, 7);
        if (!m) return;
        const entry = byMonth.get(m) || { rev: 0, exp: 0 };
        entry.rev = round(entry.rev + Number(s.amount || 0));
        byMonth.set(m, entry);
      });
      expenses.forEach(e => {
        const m = String(e.expense_date || '').slice(0, 7);
        if (!m) return;
        const entry = byMonth.get(m) || { rev: 0, exp: 0 };
        entry.exp = round(entry.exp + Number(e.amount || 0));
        byMonth.set(m, entry);
      });

      const sortedMonths = Array.from(byMonth.keys()).sort();
      if (args.compare_period_a && args.compare_period_b) {
        const a = byMonth.get(args.compare_period_a) || { rev: 0, exp: 0 };
        const b = byMonth.get(args.compare_period_b) || { rev: 0, exp: 0 };
        const revDeltaPct = a.rev > 0 ? round(((b.rev - a.rev) / a.rev) * 100) : 0;
        return {
          comparison: {
            periodA: { month: args.compare_period_a, revenue: formatINR(a.rev), expenses: formatINR(a.exp), profit: formatINR(a.rev - a.exp) },
            periodB: { month: args.compare_period_b, revenue: formatINR(b.rev), expenses: formatINR(b.exp), profit: formatINR(b.rev - b.exp) },
            revenueChangePct: `${revDeltaPct >= 0 ? '+' : ''}${revDeltaPct}%`
          }
        };
      }

      // Simple OLS Linear Regression on monthly revenue
      const n = sortedMonths.length;
      if (n < 3) return { message: 'Need at least 3 months of sales history for regression forecast.' };
      const ys = sortedMonths.map(m => byMonth.get(m).rev);
      let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
      for (let i = 0; i < n; i++) {
        sumX += i; sumY += ys[i]; sumXY += i * ys[i]; sumXX += i * i;
      }
      const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1);
      const intercept = (sumY - slope * sumX) / n;
      const horizon = Math.min(6, Math.max(1, Number(args.forecast_months || 3)));
      const projections = [];
      for (let k = 1; k <= horizon; k++) {
        projections.push({
          step: `+${k} Month`,
          projectedRevenueFormatted: formatINR(Math.max(0, round(intercept + slope * (n - 1 + k))))
        });
      }
      return { historicalMonthsCount: n, monthlyTrendSlopeFormatted: formatINR(slope), projections };
    }

    case 'get_workforce_goals_reminders': {
      const [employees, goals, reminders, docs] = await Promise.all([
        db.getAll('employees'), db.getAll('goals'), db.getAll('reminders'), db.getAll('documents')
      ]);
      const monthlyPayroll = round(employees.reduce((a, e) => a + Number(e.base_salary || 0) + Number(e.allowances || 0), 0));
      return {
        employeesCount: employees.length,
        estimatedMonthlyPayrollFormatted: formatINR(monthlyPayroll),
        goals: goals.slice(0, 5).map(g => ({ title: g.title, target: formatINR(g.target_amount), current: formatINR(g.current_amount || 0), period: g.period })),
        pendingReminders: reminders.filter(r => !r.is_completed).slice(0, 6).map(r => ({ title: r.title, dueDate: r.due_date, priority: r.priority })),
        storedDocumentsCount: docs.length
      };
    }

    default:
      return { error: `Unknown read tool '${name}'` };
  }
}

function validateAndPrepareWriteTool(name, args = {}) {
  if (name === 'create_reminder') {
    validateRequired(args, ['title', 'due_date']);
    const title = sanitizeText(args.title).slice(0, 200);
    const due_date = validateDate(args.due_date, 'due_date');
    const category = ['Payment', 'Tax', 'Inventory', 'Compliance', 'General'].includes(args.category) ? args.category : 'General';
    const priority = ['High', 'Medium', 'Low'].includes(args.priority) ? args.priority : 'Medium';
    return {
      toolName: 'create_reminder',
      summary: `Create Reminder: "${title}" due on ${due_date} (${priority} priority, ${category})`,
      payload: { title, due_date, category, priority, is_completed: false }
    };
  }

  if (name === 'create_expense_entry') {
    validateRequired(args, ['expense_date', 'category', 'amount', 'description']);
    const expense_date = validateDate(args.expense_date, 'expense_date');
    const category = validateEnum(args.category, ['Rent', 'Salaries', 'Utilities', 'Raw Material', 'Transport', 'Marketing', 'Other'], 'category');
    const amount = round(validateNumber(args.amount, 'amount', { min: 0.01 }));
    const description = sanitizeText(args.description).slice(0, 300);
    const payment_mode = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Credit Card'].includes(args.payment_mode) ? args.payment_mode : 'Bank Transfer';
    return {
      toolName: 'create_expense_entry',
      summary: `Record Expense: ${formatINR(amount)} for ${category} ("${description}") on ${expense_date}`,
      payload: { expense_date, category, amount, description, payment_mode }
    };
  }

  throw new Error(`Unsupported write tool '${name}'`);
}

async function executeConfirmedWriteTool(toolName, payload) {
  const prepared = validateAndPrepareWriteTool(toolName, payload);
  if (prepared.toolName === 'create_reminder') {
    const saved = await db.insert('reminders', prepared.payload);
    return {
      ok: true,
      message: `Reminder "${saved.title}" saved for ${saved.due_date}.`,
      record: saved
    };
  }
  if (prepared.toolName === 'create_expense_entry') {
    const saved = await db.insert('expenses', prepared.payload);
    return {
      ok: true,
      message: `Expense of ${formatINR(saved.amount)} (${saved.category}) recorded for ${saved.expense_date}.`,
      record: saved
    };
  }
  throw new Error(`Cannot execute unknown write tool '${toolName}'`);
}

module.exports = {
  TOOL_DECLARATIONS,
  WRITE_TOOLS,
  executeReadTool,
  validateAndPrepareWriteTool,
  executeConfirmedWriteTool
};
