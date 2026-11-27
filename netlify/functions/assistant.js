// netlify/functions/assistant.js
// Full ChatGPT-Style AI Backend with Google Gemini Function/Tool Calling,
// Multi-Turn Context, Confirmation-Gated Writes & Real Database Integration.

require('dotenv').config();
const { requireAuth } = require('./_lib/auth');
const { success, error, parseJsonBody } = require('./_lib/respond');
const { validateRequired, validateString } = require('./_lib/validate');
const {
  TOOL_DECLARATIONS,
  WRITE_TOOLS,
  executeReadTool,
  validateAndPrepareWriteTool,
  executeConfirmedWriteTool
} = require('./_lib/aiTools');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const TIMEOUT_MS = 18000;

// In-memory rate limiter: max 30 requests per 60 seconds per user
const rateLimitMap = new Map();
function checkRateLimit(userId = 'default') {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const rec = rateLimitMap.get(userId) || { count: 0, resetTime: now + windowMs };
  if (now > rec.resetTime) {
    rec.count = 1;
    rec.resetTime = now + windowMs;
  } else {
    rec.count++;
  }
  rateLimitMap.set(userId, rec);
  return rec.count <= 30;
}

function isGeminiConfigured() {
  return Boolean(GEMINI_API_KEY && GEMINI_API_KEY.trim() !== '' && !GEMINI_API_KEY.includes('your-gemini'));
}

async function callGemini(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `Gemini HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function runToolPoweredLocalFallback(question) {
  const q = question.toLowerCase();
  const toolCallsUsed = [];

  // Check if user wants to create a reminder via natural language
  if ((q.includes('remind') || q.includes('reminder')) && (q.includes('create') || q.includes('add') || q.includes('set'))) {
    const dateMatch = question.match(/\d{4}-\d{2}-\d{2}/);
    const due_date = dateMatch ? dateMatch[0] : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const prepared = validateAndPrepareWriteTool('create_reminder', {
      title: question.replace(/create|add|set|a|reminder|for|on|\d{4}-\d{2}-\d{2}/gi, '').trim() || 'Follow-up Business Task',
      due_date,
      category: q.includes('tax') || q.includes('gst') ? 'Tax' : 'General',
      priority: 'High'
    });
    return {
      answer: `I have prepared the following reminder for your confirmation:\n\n- **Title:** ${prepared.payload.title}\n- **Due Date:** ${prepared.payload.due_date}\n- **Priority:** ${prepared.payload.priority}\n\nPlease click **Confirm & Save** below to write this to your database.`,
      pendingConfirmation: prepared,
      toolCallsUsed: ['create_reminder (awaiting confirmation)'],
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  // Otherwise route to real database read tools
  if (q.includes('stock') || q.includes('inventory') || q.includes('reorder') || q.includes('sku')) {
    const inv = await executeReadTool('get_inventory_status', { only_low_stock: q.includes('low') || q.includes('reorder') });
    toolCallsUsed.push('get_inventory_status');
    const rows = inv.items.slice(0, 6).map(i => `| ${i.sku} | ${i.name} | ${i.stock} | ${i.reorderLevel} | ${i.status} |`).join('\n');
    return {
      answer: `### Live Inventory Status\nMatched **${inv.matchedCount}** products (Valuation: **${inv.totalValuationFormatted}**).\n\n| SKU | Product | Stock | Reorder | Status |\n|---|---|---:|---:|---|\n${rows}`,
      toolCallsUsed,
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  if (q.includes('profit') || q.includes('p&l') || q.includes('loss') || q.includes('margin')) {
    const pl = await executeReadTool('calculate_profit_loss_and_cashflow', {});
    toolCallsUsed.push('calculate_profit_loss_and_cashflow');
    return {
      answer: `### Profit & Loss Summary (${pl.period})\n- **Gross Revenue:** ${pl.grossRevenueFormatted}\n- **Cost of Goods Sold (COGS):** ${pl.cogsFormatted}\n- **Gross Profit:** ${pl.grossProfitFormatted}\n- **Operating Expenses:** ${pl.operatingExpensesFormatted}\n- **Net Profit:** ${pl.netProfitFormatted} (**${pl.netMarginPct}%** margin)`,
      toolCallsUsed,
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  if (q.includes('expense') || q.includes('budget') || q.includes('spend') || q.includes('cost')) {
    const exp = await executeReadTool('query_expenses_and_budgets', {});
    toolCallsUsed.push('query_expenses_and_budgets');
    const list = exp.categoryBreakdown.slice(0, 6).map(c => `- **${c.category}:** ${c.amountFormatted}`).join('\n');
    return {
      answer: `### Operational Expenses Breakdown\nTotal recorded expenses: **${exp.totalExpensesFormatted}** across ${exp.entriesCount} entries.\n\n${list}`,
      toolCallsUsed,
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  if (q.includes('tax') || q.includes('gst')) {
    const tax = await executeReadTool('calculate_gst_tax', {});
    toolCallsUsed.push('calculate_gst_tax');
    return {
      answer: `### GST Summary (${tax.period})\n- **Taxable Sales:** ${tax.taxableSalesFormatted}\n- **Output GST:** ${tax.outputGstFormatted}\n- **Input Tax Credit (ITC):** ${tax.inputTaxCreditFormatted}\n- **Net Payable:** ${tax.netGstPayableFormatted}\n\n_${tax.note}_`,
      toolCallsUsed,
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  if (q.includes('forecast') || q.includes('predict') || q.includes('future')) {
    const fc = await executeReadTool('get_forecast_and_comparison', { forecast_months: 4 });
    toolCallsUsed.push('get_forecast_and_comparison');
    const lines = (fc.projections || []).map(p => `- **${p.step}:** ${p.projectedRevenueFormatted}`).join('\n');
    return {
      answer: `### Sales Trajectory Forecast (OLS Linear Regression)\nBased on **${fc.historicalMonthsCount}** months of historical data (monthly slope: ${fc.monthlyTrendSlopeFormatted}):\n\n${lines}`,
      toolCallsUsed,
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  if (q.includes('invoice') || q.includes('payment') || q.includes('overdue') || q.includes('pending')) {
    const ip = await executeReadTool('get_invoices_and_payments', {});
    toolCallsUsed.push('get_invoices_and_payments');
    const invRows = ip.invoices.slice(0, 5).map(i => `| ${i.invoiceNo} | ${i.date} | ${i.total} | ${i.status} |`).join('\n');
    return {
      answer: `### Invoices & Payments Overview\nTotal Invoices: **${ip.totalInvoices}** | Payment Records: **${ip.totalPayments}**\n\n| Invoice # | Date | Grand Total | Status |\n|---|---|---:|---|\n${invRows}`,
      toolCallsUsed,
      geminiConfigured: isGeminiConfigured(),
      model: 'local-tool-engine'
    };
  }

  const overview = await executeReadTool('get_business_overview', {});
  toolCallsUsed.push('get_business_overview');
  return {
    answer: `### Live Business Snapshot\n- **Total Sales:** ${overview.totalSalesFormatted}\n- **Total Expenses:** ${overview.totalExpensesFormatted}\n- **Net Profit:** ${overview.netProfitFormatted} (${overview.profitMarginPct}% margin)\n- **Pending Receivables:** ${overview.pendingReceivablesFormatted}\n- **Inventory Valuation:** ${overview.inventoryValuationFormatted} (${overview.lowStockCount} low-stock alerts)\n\n> **Note:** \`GEMINI_API_KEY\` is not configured in \`.env\` yet, so I answered using your live database tools directly. Add a free Google AI Studio \`GEMINI_API_KEY\` to unlock full ChatGPT-style general reasoning, coding, math, and natural tool orchestration.`,
    toolCallsUsed,
    geminiConfigured: false,
    model: 'local-tool-engine'
  };
}

exports.handler = requireAuth(async function (event) {
  const method = event.httpMethod;

  // GET /api/assistant -> return AI configuration & capabilities status
  if (method === 'GET') {
    return success({
      geminiConfigured: isGeminiConfigured(),
      model: GEMINI_MODEL,
      toolsCount: TOOL_DECLARATIONS.length,
      tools: TOOL_DECLARATIONS.map(t => t.name)
    });
  }

  if (method !== 'POST') {
    return error(`Method ${method} not allowed`, 405);
  }

  const userId = event.user?.sub || 'default-user';
  if (!checkRateLimit(userId)) {
    return error('Rate limit exceeded: max 30 AI requests per minute. Please wait briefly.', 429);
  }

  const body = parseJsonBody(event);

  // 1. Handle Explicit User Confirmation for Write Tools
  if (body.confirmAction) {
    const { toolName, payload } = body.confirmAction;
    if (!toolName || !payload) {
      return error('confirmAction requires toolName and payload', 400);
    }
    try {
      const result = await executeConfirmedWriteTool(toolName, payload);
      return success({
        answer: `✅ **Action Confirmed & Saved:** ${result.message}`,
        confirmedResult: result,
        toolCallsUsed: [`${toolName} (executed)`],
        geminiConfigured: isGeminiConfigured(),
        model: 'verified-tool-execution'
      });
    } catch (err) {
      return error(`Failed to execute confirmed action: ${err.message}`, 400);
    }
  }

  // 2. Standard Chat / Tool-Calling Request
  validateRequired(body, ['question']);
  const question = validateString(body.question, 'question', { minLength: 1, maxLength: 4000 });
  const rawHistory = Array.isArray(body.history) ? body.history.slice(-12) : [];

  // If Gemini API Key is configured, run full Gemini + Function Calling loop
  if (isGeminiConfigured()) {
    try {
      const systemInstruction = {
        parts: [{
          text: [
            'You are an intelligent, versatile AI Assistant integrated into the "AI Business Intelligence System".',
            'You can help with BOTH:',
            '1) General ChatGPT-style tasks: general knowledge, coding, debugging, math, economics, marketing, entrepreneurship, accounting concepts, document drafting, planning, and brainstorming.',
            '2) Live Business Intelligence & Operations: you have structured tools connected to the user\'s real database (sales, expenses, P&L, inventory, customers, suppliers, invoices, payments, budgets, cash flow, GST tax, forecasts, employees, goals, reminders).',
            'Whenever the user asks about their business numbers, inventory, sales, expenses, taxes, or records, ALWAYS call the appropriate tool(s) first and base your answer strictly on the returned tool data.',
            'Format responses cleanly using Markdown (headings, bullet lists, tables, and fenced code blocks with language tags). Use INR (₹) with Indian formatting when presenting company financials.',
            'For write actions (create_reminder, create_expense_entry), NEVER claim the record was saved—present the proposed details and inform the user to click Confirm & Save.'
          ].join(' ')
        }]
      };

      const contents = [];
      rawHistory.forEach(msg => {
        if (msg && msg.content) {
          contents.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(msg.content).slice(0, 4000) }]
          });
        }
      });
      contents.push({
        role: 'user',
        parts: [{ text: question }]
      });

      const toolCallsUsed = [];
      let pendingConfirmation = null;

      // Up to 4 multi-turn tool execution rounds
      for (let roundIdx = 0; roundIdx < 4; roundIdx++) {
        const geminiRes = await callGemini({
          systemInstruction,
          contents,
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }]
        });

        const candidate = geminiRes.candidates?.[0];
        const parts = candidate?.content?.parts || [];
        const fnCalls = parts.filter(p => p.functionCall);

        if (fnCalls.length === 0) {
          const finalText = parts.map(p => p.text || '').join('').trim();
          return success({
            answer: finalText || 'I processed your request, please let me know if you need more details.',
            toolCallsUsed,
            pendingConfirmation,
            geminiConfigured: true,
            model: GEMINI_MODEL,
            timestamp: new Date().toISOString()
          });
        }

        // Append model's functionCall turn
        contents.push({ role: 'model', parts });

        // Execute tools
        const responseParts = [];
        for (const fcPart of fnCalls) {
          const { name, args } = fcPart.functionCall;
          if (WRITE_TOOLS.has(name)) {
            const prepared = validateAndPrepareWriteTool(name, args || {});
            pendingConfirmation = prepared;
            toolCallsUsed.push(`${name} (awaiting confirmation)`);
            return success({
              answer: `I have prepared the following action for your approval:\n\n**${prepared.summary}**\n\nClick **Confirm & Save** below to record this in your database, or **Cancel** to discard it.`,
              toolCallsUsed,
              pendingConfirmation,
              geminiConfigured: true,
              model: GEMINI_MODEL,
              timestamp: new Date().toISOString()
            });
          } else {
            const toolResult = await executeReadTool(name, args || {});
            toolCallsUsed.push(name);
            responseParts.push({
              functionResponse: {
                name,
                response: { result: toolResult }
              }
            });
          }
        }

        contents.push({ role: 'user', parts: responseParts });
      }
    } catch (err) {
      console.warn('[Gemini API] Falling back to local tool engine:', err.message);
      const localRes = await runToolPoweredLocalFallback(question);
      localRes.warning = `Gemini API error (${err.message}); answered using local database tools.`;
      return success(localRes);
    }
  }

  // Fallback when GEMINI_API_KEY is not configured
  const fallback = await runToolPoweredLocalFallback(question);
  return success(fallback);
});
