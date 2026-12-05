// js/assistant.js - Enterprise AI Business Intelligence Assistant
// Supports Google Gemini Tool Calling, Local DB Tool Fallback, Safe Markdown & Write-Action Confirmation

import { api } from './api.js';
import { ui } from './ui.js';

const STORAGE_KEY = 'ai_bi_assistant_history_v1';
let chatHistory = [];
let pendingAction = null;
let isAssistantThinking = false;

try {
  const saved = sessionStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) chatHistory = parsed.slice(-30);
  }
} catch (e) {}

function saveHistory() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory.slice(-30)));
  } catch (e) {}
}

// XSS-Safe Lightweight Markdown Renderer (Headings, Bold, Code, Lists, Blockquotes, Tables)
function renderMarkdownSafe(raw) {
  const text = String(raw || '');
  const codeBlocks = [];

  // Extract fenced code blocks safely first
  let processed = text.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code>${ui.escapeHtml(code.trim())}</code></pre>`);
    return `\n@@CODEBLOCK_${idx}@@\n`;
  });

  const lines = processed.split(/\r?\n/);
  const html = [];
  let inList = false;
  let inTable = false;
  let tableRows = [];

  const formatInline = (line) => {
    let s = ui.escapeHtml(line);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s;
  };

  const flushList = () => {
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
  };

  const flushTable = () => {
    if (!inTable || tableRows.length === 0) {
      inTable = false;
      tableRows = [];
      return;
    }
    const cleanRows = tableRows.filter(r => !/^\s*\|?[\s:-]+\|[\s|:-]*$/.test(r));
    if (cleanRows.length > 0) {
      const parseCells = (rowStr) => rowStr.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const headCells = parseCells(cleanRows[0]);
      const bodyRows = cleanRows.slice(1);
      html.push('<div class="ai-markdown-table-wrap"><table class="ai-markdown-table"><thead><tr>');
      headCells.forEach(h => html.push(`<th>${formatInline(h)}</th>`));
      html.push('</tr></thead><tbody>');
      bodyRows.forEach(r => {
        const cells = parseCells(r);
        html.push('<tr>');
        headCells.forEach((_, idx) => html.push(`<td>${formatInline(cells[idx] || '')}</td>`));
        html.push('</tr>');
      });
      html.push('</tbody></table></div>');
    }
    inTable = false;
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith('@@CODEBLOCK_') && line.endsWith('@@')) {
      flushList();
      flushTable();
      const idx = parseInt(line.replace('@@CODEBLOCK_', '').replace('@@', ''), 10);
      html.push(codeBlocks[idx] || '');
      continue;
    }

    if (line.startsWith('|') && line.includes('|')) {
      flushList();
      inTable = true;
      tableRows.push(line);
      continue;
    } else if (inTable) {
      flushTable();
    }

    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith('### ')) {
      flushList();
      html.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      flushList();
      html.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      flushList();
      html.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith('> ')) {
      flushList();
      html.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`);
    } else if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${formatInline(line.replace(/^([-*]|\d+\.)\s+/, ''))}</li>`);
    } else {
      flushList();
      html.push(`<p>${formatInline(line)}</p>`);
    }
  }

  flushList();
  flushTable();
  return `<div class="ai-markdown-body">${html.join('')}</div>`;
}

export async function mountAssistant(container) {
  container.innerHTML = `
    <div class="section-header-row">
      <div class="section-title-wrap">
        <h1>AI Business Intelligence Assistant</h1>
        <p>Connected directly to your company ledgers &bull; Ask financial, inventory, tax, or operational questions</p>
      </div>
      <div class="filter-actions-row">
        <span class="chip chip-info" id="assistant-engine-badge">Checking AI Engine...</span>
        <button type="button" class="btn btn-secondary btn-sm" id="assistant-btn-clear">
          Clear Conversation
        </button>
      </div>
    </div>

    <!-- Subtle Crane Hoist Operational Status Card -->
    <div class="card" style="margin-bottom: 1.25rem;">
      <div class="card-body" style="padding: 0.75rem 1.25rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.85rem;">
          <div style="width: 38px; height: 38px; border-radius: var(--radius-sm); background: var(--accent-subtle); color: var(--accent-primary); display: flex; align-items: center; justify-content: center; font-weight: 800; font-family: var(--font-display);">AI</div>
          <div>
            <div style="font-size: 0.86rem; font-weight: 700; color: var(--brand-navy);" id="assistant-scene-status">Assistant ready. Ask any business operational question.</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);" id="assistant-tools-subtitle">Grounded in Sales, Expenses, P&amp;L, GST, Inventory, Customers &amp; Forecasting</div>
          </div>
        </div>
        <div class="dockyard-scene" style="max-width: 240px; height: 62px; margin: 0;">
          <img src="assets/svg/assistant-scene.svg" id="assistant-svg-scene" class="dockyard-svg" alt="Crane Hoist Assistant">
        </div>
      </div>
    </div>

    <!-- Main Chat Window Card -->
    <div class="card" style="display:flex; flex-direction:column; min-height:540px; height:calc(100vh - 290px); max-height: 700px;">
      <!-- Suggested Question Chips Bar -->
      <div style="padding:0.75rem 1rem; border-bottom:1px solid var(--border-subtle); background:var(--bg-surface-alt); display:flex; gap:0.5rem; overflow-x:auto; white-space:nowrap;" id="assistant-chips-bar">
        <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="How is our net profit and margin this financial year?">
          Profit &amp; Margin
        </button>
        <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="Which inventory products are running low and need reorder?">
          Low Stock Items
        </button>
        <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="What are our biggest operational expenses?">
          Cost Centers
        </button>
        <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="Summarize pending customer payments and overdue invoices.">
          Pending Collections
        </button>
        <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="What is our GST tax summary for the current period?">
          GST Tax Summary
        </button>
        <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="Show 4-month revenue forecast based on historical sales.">
          4-Month Forecast
        </button>
      </div>

      <!-- Messages Stream Area -->
      <div id="assistant-messages-container" style="flex:1; padding:1.25rem; overflow-y:auto; display:flex; flex-direction:column; gap:1rem; background:var(--bg-surface);">
      </div>

      <!-- Thinking Indicator Widget -->
      <div id="assistant-thinking-indicator" style="display:none; padding:0.5rem 1.25rem 0.75rem;">
        <div style="display:inline-flex; align-items:center; gap:0.5rem; background:var(--accent-subtle); border:1px solid var(--accent-border); padding:0.4rem 0.85rem; border-radius:var(--radius-sm); font-size:0.76rem; color:var(--accent-primary); font-weight:600;">
          <span>Querying business ledgers &amp; analyzing</span>
          <div class="typing-dots">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>

      <!-- Input Bar -->
      <div style="padding:1rem; border-top:1px solid var(--border-subtle); background:var(--bg-app);">
        <form id="assistant-input-form" style="display:flex; gap:0.55rem;">
          <input type="text" id="assistant-input-text" class="form-input" placeholder="Ask about revenue, low inventory, GST liability, or create a reminder..." required autocomplete="off" style="flex:1; background:var(--bg-surface);">
          <button type="submit" id="assistant-btn-send" class="btn btn-primary">
            <span>Send</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </div>
    </div>
  `;

  // Render initial welcome + saved history
  renderInitialMessages();

  // Check Gemini backend status (safe, non-blocking)
  checkAssistantStatus();

  // Bind Suggested Question Chips
  container.querySelectorAll('.chip-q').forEach(chip => {
    chip.addEventListener('click', () => {
      const q = chip.dataset.q;
      sendMessage(q);
    });
  });

  // Bind Clear Chat
  container.querySelector('#assistant-btn-clear').addEventListener('click', () => {
    chatHistory = [];
    pendingAction = null;
    saveHistory();
    renderInitialMessages();
    ui.toast('Conversation cleared.', 'info');
  });

  // Bind Form Submit
  const form = container.querySelector('#assistant-input-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#assistant-input-text');
    const q = input.value.trim();
    if (q) {
      input.value = '';
      sendMessage(q);
    }
  });
}

function renderInitialMessages() {
  const wrap = document.getElementById('assistant-messages-container');
  if (!wrap) return;
  wrap.innerHTML = '';

  appendMessage(
    'assistant',
    'Hello! I am your **AI Business Intelligence Assistant** connected to your live sales, inventory, GST, and financial databases. Ask a question or pick a quick topic above.',
    { skipHistoryRender: true }
  );

  chatHistory.forEach(msg => {
    appendMessage(msg.role, msg.content, { toolCallsUsed: msg.toolCallsUsed });
  });
}

async function checkAssistantStatus() {
  const badge = document.getElementById('assistant-engine-badge');
  const subtitle = document.getElementById('assistant-tools-subtitle');
  try {
    const status = await api.get('/api/assistant');
    if (badge) {
      badge.textContent = status.geminiConfigured
        ? `Gemini Active (${status.model || '2.5 Flash'})`
        : 'Local DB Tool Engine Active';
      badge.className = status.geminiConfigured ? 'chip chip-success' : 'chip chip-info';
    }
    if (subtitle && status.toolsCount) {
      subtitle.textContent = `${status.toolsCount} live enterprise tools available across all 25 business modules`;
    }
  } catch (err) {
    if (badge) {
      badge.textContent = 'Offline Fallback Ready';
      badge.className = 'chip chip-neutral';
    }
  }
}

async function sendMessage(question) {
  if (isAssistantThinking) return;
  const messagesWrap = document.getElementById('assistant-messages-container');
  const thinkingWidget = document.getElementById('assistant-thinking-indicator');
  const sceneStatus = document.getElementById('assistant-scene-status');
  const hoistScene = document.getElementById('assistant-svg-scene');
  const sendBtn = document.getElementById('assistant-btn-send');

  appendMessage('user', question);
  chatHistory.push({ role: 'user', content: question });
  saveHistory();

  isAssistantThinking = true;
  if (sendBtn) sendBtn.disabled = true;
  if (thinkingWidget) thinkingWidget.style.display = 'block';
  if (sceneStatus) sceneStatus.textContent = 'Querying business ledgers and consulting AI...';

  if (hoistScene) {
    const group = hoistScene.querySelector('#assistant-hoist-group');
    if (group) {
      group.classList.remove('landed');
      group.classList.add('thinking');
    }
  }

  if (messagesWrap) messagesWrap.scrollTop = messagesWrap.scrollHeight;

  try {
    const res = await api.post('/api/assistant', {
      question,
      history: chatHistory.slice(-10)
    });

    const answer = res.answer || 'No response returned.';
    const toolCallsUsed = Array.isArray(res.toolCallsUsed) ? res.toolCallsUsed : [];
    chatHistory.push({ role: 'assistant', content: answer, toolCallsUsed });
    saveHistory();

    if (hoistScene) {
      const group = hoistScene.querySelector('#assistant-hoist-group');
      if (group) {
        group.classList.remove('thinking');
        group.classList.add('landed');
      }
    }
    if (sceneStatus) sceneStatus.textContent = 'Data block verified from business database.';
    if (thinkingWidget) thinkingWidget.style.display = 'none';

    const row = appendMessage('assistant', answer, { toolCallsUsed });

    // If backend proposed a write action requiring confirmation, render interactive Confirm & Save card
    if (res.pendingConfirmation && row) {
      pendingAction = res.pendingConfirmation;
      renderPendingConfirmation(row, pendingAction);
    }
  } catch (err) {
    if (thinkingWidget) thinkingWidget.style.display = 'none';
    if (sceneStatus) sceneStatus.textContent = 'Request completed with notice.';
    appendMessage('assistant', `**Request Notice:** ${err.message || 'Could not complete assistant request.'}`);
  } finally {
    isAssistantThinking = false;
    if (sendBtn) sendBtn.disabled = false;
  }
}

function appendMessage(role, text, options = {}) {
  const wrap = document.getElementById('assistant-messages-container');
  if (!wrap) return null;

  const isUser = role === 'user';
  const row = document.createElement('div');
  row.className = `chat-msg chat-${role}`;
  row.style.cssText = `display:flex; gap:0.75rem; max-width:86%; ${isUser ? 'margin-left:auto; flex-direction:row-reverse;' : ''}`;

  const tools = Array.isArray(options.toolCallsUsed) && options.toolCallsUsed.length > 0
    ? `<div style="display:flex; gap:0.35rem; flex-wrap:wrap; margin-top:0.55rem; padding-top:0.45rem; border-top:1px solid var(--border-subtle);">
        ${options.toolCallsUsed.map(t => `<span class="chip chip-neutral" style="font-size:0.66rem; font-family:var(--font-mono);">${ui.escapeHtml(t)}</span>`).join('')}
       </div>`
    : '';

  const copyBtnHtml = !isUser && !options.skipHistoryRender
    ? `<button type="button" class="btn-ghost btn-sm btn-copy-ai" style="padding:0.18rem 0.45rem; font-size:0.7rem; margin-top:0.35rem; color:var(--text-muted);" title="Copy response">Copy</button>`
    : '';

  row.innerHTML = `
    <div class="user-avatar" style="background:${isUser ? 'var(--brand-navy)' : 'var(--accent-primary)'}; color:#FFFFFF; width:32px; height:32px; flex-shrink:0; border:none;">
      ${isUser ? 'You' : 'AI'}
    </div>
    <div style="background:${isUser ? 'var(--accent-primary)' : 'var(--bg-app)'}; color:${isUser ? '#FFFFFF' : 'var(--text-primary)'}; border:1px solid ${isUser ? 'var(--accent-primary)' : 'var(--border-subtle)'}; padding:0.85rem 1.05rem; border-radius:var(--radius-md); font-size:0.85rem; line-height:1.55; min-width:0;">
      <div class="msg-body-slot">
        ${isUser ? `<div style="white-space:pre-wrap;">${ui.escapeHtml(text)}</div>` : renderMarkdownSafe(text)}
      </div>
      ${tools}
      ${copyBtnHtml}
    </div>
  `;

  const copyBtn = row.querySelector('.btn-copy-ai');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        ui.toast('Response copied to clipboard.', 'success', 2000);
      } catch {
        ui.toast('Clipboard unavailable.', 'warning');
      }
    });
  }

  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
  return row;
}

function renderPendingConfirmation(row, pending) {
  const slot = row.querySelector('.msg-body-slot');
  if (!slot) return;

  const box = document.createElement('div');
  box.style.cssText = 'margin-top:0.85rem; padding:0.85rem; background:var(--bg-surface); border:1px solid var(--accent-border); border-left:3px solid var(--accent-primary); border-radius:var(--radius-sm);';
  box.innerHTML = `
    <div style="font-size:0.75rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--accent-primary); margin-bottom:0.35rem;">
      Action Approval Required
    </div>
    <div style="font-size:0.82rem; color:var(--text-primary); margin-bottom:0.75rem;">
      ${ui.escapeHtml(pending.summary || pending.toolName)}
    </div>
    <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
      <button type="button" class="btn btn-primary btn-sm btn-confirm-write">Confirm &amp; Save</button>
      <button type="button" class="btn btn-secondary btn-sm btn-cancel-write">Cancel</button>
    </div>
  `;

  const confirmBtn = box.querySelector('.btn-confirm-write');
  const cancelBtn = box.querySelector('.btn-cancel-write');

  confirmBtn.addEventListener('click', async () => {
    ui.setButtonLoading(confirmBtn, true, 'Saving...');
    cancelBtn.disabled = true;
    try {
      const res = await api.post('/api/assistant', {
        confirmAction: {
          toolName: pending.toolName,
          payload: pending.payload
        }
      });
      pendingAction = null;
      box.innerHTML = `<span class="chip chip-success">Saved to Database</span>`;
      const confirmMsg = res.answer || 'Action confirmed and saved.';
      chatHistory.push({ role: 'assistant', content: confirmMsg, toolCallsUsed: res.toolCallsUsed || [] });
      saveHistory();
      appendMessage('assistant', confirmMsg, { toolCallsUsed: res.toolCallsUsed });
      ui.toast('Database record created.', 'success');
    } catch (err) {
      ui.setButtonLoading(confirmBtn, false);
      cancelBtn.disabled = false;
      ui.toast(`Failed to confirm action: ${err.message}`, 'error');
    }
  });

  cancelBtn.addEventListener('click', () => {
    pendingAction = null;
    box.innerHTML = `<span class="chip chip-neutral">Action Cancelled</span>`;
  });

  slot.appendChild(box);
  const wrap = document.getElementById('assistant-messages-container');
  if (wrap) wrap.scrollTop = wrap.scrollHeight;
}
