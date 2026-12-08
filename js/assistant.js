// js/assistant.js - PRAVAH AI Conversational Intelligence Workspace
// Persistent Multi-Turn Conversations, Search/Rename/Delete, File Attachments, Streaming, Stop/Regenerate/Edit & Tool Confirmation

import { api } from './api.js';
import { ui } from './ui.js';

let conversations = [];
let activeConversationId = null;
let messages = [];
let pendingAttachments = [];
let activeAbortController = null;
let isAssistantThinking = false;

function renderMarkdownSafe(raw) {
  const text = String(raw || '');
  const codeBlocks = [];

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

  const flushList = () => { if (inList) { html.push('</ul>'); inList = false; } };
  const flushTable = () => {
    if (!inTable || tableRows.length === 0) { inTable = false; tableRows = []; return; }
    const cleanRows = tableRows.filter(r => !/^\s*\|?[\s:-]+\|[\s|:-]*$/.test(r));
    if (cleanRows.length > 0) {
      const parseCells = (rowStr) => rowStr.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const headCells = parseCells(cleanRows[0]);
      html.push('<div class="ai-markdown-table-wrap"><table class="ai-markdown-table"><thead><tr>');
      headCells.forEach(h => html.push(`<th>${formatInline(h)}</th>`));
      html.push('</tr></thead><tbody>');
      cleanRows.slice(1).forEach(r => {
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
      flushList(); flushTable();
      const idx = parseInt(line.replace('@@CODEBLOCK_', '').replace('@@', ''), 10);
      html.push(codeBlocks[idx] || '');
      continue;
    }
    if (line.startsWith('|') && line.includes('|')) {
      flushList(); inTable = true; tableRows.push(line); continue;
    } else if (inTable) { flushTable(); }
    if (!line) { flushList(); continue; }
    if (line.startsWith('### ')) { flushList(); html.push(`<h3>${formatInline(line.slice(4))}</h3>`); }
    else if (line.startsWith('## ')) { flushList(); html.push(`<h2>${formatInline(line.slice(3))}</h2>`); }
    else if (line.startsWith('# ')) { flushList(); html.push(`<h1>${formatInline(line.slice(2))}</h1>`); }
    else if (line.startsWith('> ')) { flushList(); html.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`); }
    else if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      if (!inList) { html.push('<ul>'); inList = true; }
      html.push(`<li>${formatInline(line.replace(/^([-*]|\d+\.)\s+/, ''))}</li>`);
    } else {
      flushList(); html.push(`<p>${formatInline(line)}</p>`);
    }
  }
  flushList(); flushTable();
  return `<div class="ai-markdown-body">${html.join('')}</div>`;
}

export async function mountAssistant(container) {
  container.innerHTML = `
    <div class="section-header-row">
      <div class="section-title-wrap">
        <h1>PRAVAH AI Assistant</h1>
        <p>Conversational analytics &bull; Grounded in live business ledgers &amp; attached files</p>
      </div>
      <div class="filter-actions-row">
        <span class="chip chip-info" id="assistant-engine-badge">Checking AI Engine...</span>
        <button type="button" class="btn btn-primary btn-sm" id="btn-ai-new-chat">+ New Chat</button>
      </div>
    </div>

    <!-- Split Workspace: Left Conversation Sidebar + Right Chat Stream -->
    <div style="display:grid; grid-template-columns:250px 1fr; gap:1rem; min-height:580px; height:calc(100vh - 210px);" id="assistant-workspace-grid">
      <!-- Left Conversation History Panel -->
      <aside class="card" style="display:flex; flex-direction:column; overflow:hidden;">
        <div style="padding:0.75rem; border-bottom:1px solid var(--border-subtle);">
          <input type="text" id="ai-conv-search" class="form-input form-control-sm" placeholder="Search conversations..." autocomplete="off">
        </div>
        <div id="ai-conv-list" style="flex:1; overflow-y:auto; padding:0.45rem; display:flex; flex-direction:column; gap:0.25rem;">
          <div style="padding:1rem; font-size:0.78rem; color:var(--text-muted);">Loading history...</div>
        </div>
      </aside>

      <!-- Main Chat Card -->
      <section class="card" style="display:flex; flex-direction:column; overflow:hidden; min-width:0;">
        <!-- Quick Prompts Bar -->
        <div style="padding:0.65rem 1rem; border-bottom:1px solid var(--border-subtle); background:var(--bg-surface-alt); display:flex; gap:0.45rem; overflow-x:auto; white-space:nowrap;">
          <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="How is our net profit and margin this financial year?">Profit &amp; Margin</button>
          <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="Which inventory products are running low and need reorder?">Low Stock Items</button>
          <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="What are our biggest operational expenses?">Cost Centers</button>
          <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="Summarize pending customer payments and overdue invoices.">Pending Collections</button>
          <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="What is our GST tax summary for the current period?">GST Tax Summary</button>
          <button type="button" class="btn btn-secondary btn-sm chip-q" data-q="Show 4-month revenue forecast based on historical sales.">4-Month Forecast</button>
        </div>

        <!-- Messages Stream -->
        <div id="assistant-messages-container" style="flex:1; padding:1.25rem; overflow-y:auto; display:flex; flex-direction:column; gap:1rem; background:var(--bg-surface);"></div>

        <!-- Thinking / Streaming Status + Stop Button -->
        <div id="assistant-thinking-indicator" style="display:none; padding:0.45rem 1.25rem;">
          <div style="display:inline-flex; align-items:center; gap:0.65rem; background:var(--accent-subtle); border:1px solid var(--accent-border); padding:0.38rem 0.85rem; border-radius:var(--radius-sm); font-size:0.76rem; color:var(--accent-primary); font-weight:600;">
            <span>PRAVAH AI analyzing ledgers</span>
            <div class="typing-dots"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-ai-stop" style="padding:0.15rem 0.5rem; font-size:0.7rem;">Stop</button>
          </div>
        </div>

        <!-- Attachments Bar -->
        <div id="ai-attachments-bar" style="display:none; padding:0.45rem 1rem; border-top:1px solid var(--border-subtle); background:var(--bg-app); gap:0.5rem; flex-wrap:wrap;"></div>

        <!-- Input Bar -->
        <div style="padding:0.85rem 1rem; border-top:1px solid var(--border-subtle); background:var(--bg-app);">
          <form id="assistant-input-form" style="display:flex; gap:0.5rem; align-items:center;">
            <input type="file" id="ai-file-input" accept=".txt,.csv,.json,.md,.xlsx,.xls" style="display:none;">
            <button type="button" id="btn-ai-attach" class="btn btn-secondary btn-sm" title="Attach TXT, CSV, JSON, or Excel file">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
            </button>
            <input type="text" id="assistant-input-text" class="form-input" placeholder="Ask about sales, inventory, GST, forecasts, or attached spreadsheets..." required autocomplete="off" style="flex:1; background:var(--bg-surface);">
            <button type="submit" id="assistant-btn-send" class="btn btn-primary">Send</button>
          </form>
        </div>
      </section>
    </div>

    <style>
      @media (max-width: 900px) {
        #assistant-workspace-grid { grid-template-columns: 1fr !important; height: auto !important; }
        #assistant-workspace-grid aside { max-height: 200px; }
      }
    </style>
  `;

  checkAssistantStatus();
  await loadConversations(container);

  container.querySelector('#btn-ai-new-chat').addEventListener('click', () => startNewChat(container));
  container.querySelector('#ai-conv-search').addEventListener('input', (e) => renderConversationList(container, e.target.value));
  container.querySelectorAll('.chip-q').forEach(chip => chip.addEventListener('click', () => sendMessage(container, chip.dataset.q)));

  container.querySelector('#btn-ai-stop').addEventListener('click', () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
  });

  // File Attachment Parsing (TXT, CSV, JSON, XLSX)
  const fileInput = container.querySelector('#ai-file-input');
  container.querySelector('#btn-ai-attach').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      ui.toast('Attachment exceeds 2 MB limit.', 'error');
      return;
    }
    try {
      let extractedText = '';
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'xlsx' || ext === 'xls') {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        extractedText = window.XLSX.utils.sheet_to_csv(sheet);
      } else {
        extractedText = await file.text();
      }
      pendingAttachments = [{ name: file.name, mimeType: file.type || ext, extractedText: extractedText.slice(0, 12000) }];
      renderAttachmentsBar(container);
      ui.toast(`Attached ${file.name} (${extractedText.length} chars extracted)`, 'success');
    } catch (err) {
      ui.toast(`Failed reading attachment: ${err.message}`, 'error');
    } finally {
      fileInput.value = '';
    }
  });

  container.querySelector('#assistant-input-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#assistant-input-text');
    const q = input.value.trim();
    if (q) {
      input.value = '';
      sendMessage(container, q);
    }
  });
}

function renderAttachmentsBar(container) {
  const bar = container.querySelector('#ai-attachments-bar');
  if (!bar) return;
  if (pendingAttachments.length === 0) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }
  bar.style.display = 'flex';
  bar.innerHTML = pendingAttachments.map((a, idx) => `
    <span class="chip chip-info">
      ${ui.escapeHtml(a.name)}
      <button type="button" data-idx="${idx}" class="btn-rm-att" style="background:none;border:none;cursor:pointer;font-weight:800;margin-left:4px;">&times;</button>
    </span>
  `).join('');
  bar.querySelectorAll('.btn-rm-att').forEach(b => b.addEventListener('click', () => {
    pendingAttachments.splice(Number(b.dataset.idx), 1);
    renderAttachmentsBar(container);
  }));
}

async function checkAssistantStatus() {
  const badge = document.getElementById('assistant-engine-badge');
  try {
    const status = await api.get('/api/assistant');
    if (badge) {
      badge.textContent = status.geminiConfigured
        ? `Gemini Active (${status.model || '2.5 Flash'})`
        : 'Local DB Tool Engine Active';
      badge.className = status.geminiConfigured ? 'chip chip-success' : 'chip chip-info';
    }
  } catch {
    if (badge) badge.textContent = 'Offline Fallback Ready';
  }
}

async function loadConversations(container) {
  try {
    const res = await api.get('/api/conversations');
    conversations = res.conversations || [];
    if (!activeConversationId && conversations.length > 0) {
      await openConversation(container, conversations[0].id);
    } else {
      renderConversationList(container);
      renderMessages(container);
    }
  } catch {
    renderConversationList(container);
    renderMessages(container);
  }
}

function startNewChat(container) {
  activeConversationId = null;
  messages = [];
  renderConversationList(container);
  renderMessages(container);
}

async function openConversation(container, convId) {
  try {
    const res = await api.get('/api/conversations', { id: convId });
    activeConversationId = convId;
    messages = (res.messages || []).map(m => ({
      role: m.role,
      content: m.content,
      toolCallsUsed: m.tool_calls || []
    }));
    renderConversationList(container);
    renderMessages(container);
  } catch (err) {
    ui.toast(err.message, 'error');
  }
}

function renderConversationList(container, filter = '') {
  const listEl = container.querySelector('#ai-conv-list');
  if (!listEl) return;
  const term = filter.trim().toLowerCase();
  const visible = term ? conversations.filter(c => c.title.toLowerCase().includes(term)) : conversations;

  if (visible.length === 0) {
    listEl.innerHTML = `<div style="padding:1rem; font-size:0.78rem; color:var(--text-muted); text-align:center;">No saved chats yet. Start a prompt!</div>`;
    return;
  }

  listEl.innerHTML = visible.map(c => {
    const isActive = c.id === activeConversationId;
    return `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:0.35rem; padding:0.48rem 0.6rem; border-radius:var(--radius-sm); background:${isActive ? 'var(--accent-subtle)' : 'transparent'}; border-left:3px solid ${isActive ? 'var(--accent-primary)' : 'transparent'}; cursor:pointer;" class="conv-row" data-id="${c.id}">
        <span style="font-size:0.79rem; font-weight:${isActive ? '600' : '500'}; color:${isActive ? 'var(--accent-primary)' : 'var(--text-primary)'}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">
          ${ui.escapeHtml(c.title)}
        </span>
        <button type="button" class="btn-ghost btn-rename-conv" data-id="${c.id}" title="Rename" style="padding:2px;font-size:0.7rem;">✎</button>
        <button type="button" class="btn-ghost btn-del-conv" data-id="${c.id}" title="Delete" style="padding:2px;font-size:0.7rem;color:var(--status-danger-text);">&times;</button>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('.conv-row').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      openConversation(container, row.dataset.id);
    });
  });

  listEl.querySelectorAll('.btn-rename-conv').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const cur = conversations.find(c => c.id === id);
      const next = prompt('Rename conversation:', cur?.title || '');
      if (next && next.trim()) {
        await api.put('/api/conversations', { id, title: next.trim() });
        loadConversations(container);
      }
    });
  });

  listEl.querySelectorAll('.btn-del-conv').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      if (confirm('Delete this conversation?')) {
        await api.delete('/api/conversations', { id });
        if (activeConversationId === id) startNewChat(container);
        loadConversations(container);
      }
    });
  });
}

function renderMessages(container) {
  const wrap = container.querySelector('#assistant-messages-container');
  if (!wrap) return;
  wrap.innerHTML = '';

  appendBubble(container, wrap, {
    role: 'assistant',
    content: 'Hello! I am **PRAVAH AI**, connected to your company ledgers and 12 live database tools. Ask a financial question, attach a CSV/XLSX sheet, or request a reminder.',
    skipActions: true
  });

  messages.forEach((msg, idx) => {
    appendBubble(container, wrap, { ...msg, index: idx });
  });
}

async function sendMessage(container, question, { regenerate = false } = {}) {
  if (isAssistantThinking) return;
  const wrap = container.querySelector('#assistant-messages-container');
  const thinking = container.querySelector('#assistant-thinking-indicator');
  const sendBtn = container.querySelector('#assistant-btn-send');

  if (!regenerate) {
    messages.push({ role: 'user', content: question });
    renderMessages(container);
  }

  isAssistantThinking = true;
  if (sendBtn) sendBtn.disabled = true;
  if (thinking) thinking.style.display = 'block';
  activeAbortController = new AbortController();

  const attachmentsToSend = [...pendingAttachments];
  pendingAttachments = [];
  renderAttachmentsBar(container);

  try {
    const res = await fetch('/api/assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${api.getToken()}`
      },
      body: JSON.stringify({
        question,
        history: messages.slice(-12).map(m => ({ role: m.role, content: m.content })),
        attachments: attachmentsToSend,
        conversationId: activeConversationId,
        persist: true,
        stream: true
      }),
      signal: activeAbortController.signal
    });

    const ctype = res.headers.get('content-type') || '';

    if (ctype.includes('text/event-stream') && res.body) {
      // Real SSE incremental stream rendering
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let streamedText = '';
      const msgObj = { role: 'assistant', content: '', toolCallsUsed: [] };
      messages.push(msgObj);
      const bubble = appendBubble(container, wrap, { ...msgObj, index: messages.length - 1 });
      const slot = bubble?.querySelector('.msg-body-slot');

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          try {
            const ev = JSON.parse(line.slice(5).trim());
            if (ev.type === 'delta') {
              streamedText += ev.text;
              msgObj.content = streamedText;
              if (slot) slot.innerHTML = renderMarkdownSafe(streamedText);
              wrap.scrollTop = wrap.scrollHeight;
            } else if (ev.type === 'done') {
              if (ev.conversationId) activeConversationId = ev.conversationId;
              msgObj.toolCallsUsed = ev.toolCallsUsed || [];
            }
          } catch {}
        }
      }
      renderMessages(container);
      loadConversations(container);
    } else {
      const json = await res.json();
      if (!res.ok || json.ok === false) throw new Error(json.error || `HTTP ${res.status}`);
      const data = json.data || json;
      if (data.conversationId) activeConversationId = data.conversationId;

      const msgObj = {
        role: 'assistant',
        content: data.answer || 'No response returned.',
        toolCallsUsed: data.toolCallsUsed || [],
        pendingConfirmation: data.pendingConfirmation || null
      };
      messages.push(msgObj);
      renderMessages(container);
      loadConversations(container);
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      messages.push({ role: 'assistant', content: '_Generation stopped by user._' });
      renderMessages(container);
    } else {
      messages.push({ role: 'assistant', content: `**Notice:** ${err.message}` });
      renderMessages(container);
    }
  } finally {
    isAssistantThinking = false;
    activeAbortController = null;
    if (sendBtn) sendBtn.disabled = false;
    if (thinking) thinking.style.display = 'none';
  }
}

function appendBubble(container, wrap, msg) {
  if (!wrap) return null;
  const isUser = msg.role === 'user';
  const row = document.createElement('div');
  row.style.cssText = `display:flex; gap:0.75rem; max-width:88%; ${isUser ? 'margin-left:auto; flex-direction:row-reverse;' : ''}`;

  const toolsHtml = Array.isArray(msg.toolCallsUsed) && msg.toolCallsUsed.length > 0
    ? `<div style="display:flex; gap:0.35rem; flex-wrap:wrap; margin-top:0.55rem; padding-top:0.45rem; border-top:1px solid var(--border-subtle);">
        ${msg.toolCallsUsed.map(t => `<span class="chip chip-neutral" style="font-size:0.66rem; font-family:var(--font-mono);">${ui.escapeHtml(t)}</span>`).join('')}
       </div>`
    : '';

  const actionBtns = !msg.skipHistoryRender ? `
    <div style="display:flex; gap:0.4rem; margin-top:0.4rem; opacity:0.85;">
      ${!isUser ? `<button type="button" class="btn-ghost btn-sm btn-ai-copy" style="padding:0.15rem 0.45rem; font-size:0.7rem;">Copy</button>` : ''}
      ${!isUser && msg.index === messages.length - 1 ? `<button type="button" class="btn-ghost btn-sm btn-ai-regen" style="padding:0.15rem 0.45rem; font-size:0.7rem;">Regenerate</button>` : ''}
      ${isUser ? `<button type="button" class="btn-ghost btn-sm btn-ai-edit" style="padding:0.15rem 0.45rem; font-size:0.7rem; color:#E2E8F0;">Edit &amp; Resend</button>` : ''}
    </div>
  ` : '';

  row.innerHTML = `
    <div class="user-avatar" style="background:${isUser ? 'var(--brand-navy)' : 'var(--accent-primary)'}; color:#FFFFFF; width:32px; height:32px; flex-shrink:0; border:none;">
      ${isUser ? 'You' : 'AI'}
    </div>
    <div style="background:${isUser ? 'var(--accent-primary)' : 'var(--bg-app)'}; color:${isUser ? '#FFFFFF' : 'var(--text-primary)'}; border:1px solid ${isUser ? 'var(--accent-primary)' : 'var(--border-subtle)'}; padding:0.85rem 1.05rem; border-radius:var(--radius-md); font-size:0.85rem; line-height:1.55; min-width:0;">
      <div class="msg-body-slot">
        ${isUser ? `<div style="white-space:pre-wrap;">${ui.escapeHtml(msg.content)}</div>` : renderMarkdownSafe(msg.content)}
      </div>
      ${toolsHtml}
      ${actionBtns}
    </div>
  `;

  row.querySelector('.btn-ai-copy')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(msg.content); ui.toast('Copied.', 'success', 1500); } catch {}
  });

  row.querySelector('.btn-ai-regen')?.addEventListener('click', () => {
    const prevUser = [...messages].reverse().find(m => m.role === 'user');
    if (prevUser) {
      messages.pop();
      sendMessage(container, prevUser.content, { regenerate: true });
    }
  });

  row.querySelector('.btn-ai-edit')?.addEventListener('click', () => {
    const input = container.querySelector('#assistant-input-text');
    if (input) {
      input.value = msg.content;
      input.focus();
    }
  });

  if (msg.pendingConfirmation) {
    const slot = row.querySelector('.msg-body-slot');
    const pending = msg.pendingConfirmation;
    const box = document.createElement('div');
    box.style.cssText = 'margin-top:0.8rem; padding:0.8rem; background:var(--bg-surface); border:1px solid var(--accent-border); border-left:3px solid var(--accent-primary); border-radius:var(--radius-sm);';
    box.innerHTML = `
      <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; color:var(--accent-primary); margin-bottom:0.3rem;">Action Approval Required</div>
      <div style="font-size:0.82rem; margin-bottom:0.65rem;">${ui.escapeHtml(pending.summary || pending.toolName)}</div>
      <div style="display:flex; gap:0.5rem;">
        <button type="button" class="btn btn-primary btn-sm btn-confirm-write">Confirm &amp; Save</button>
        <button type="button" class="btn btn-secondary btn-sm btn-cancel-write">Cancel</button>
      </div>
    `;
    box.querySelector('.btn-confirm-write').addEventListener('click', async () => {
      try {
        const res = await api.post('/api/assistant', { confirmAction: { toolName: pending.toolName, payload: pending.payload, conversationId: activeConversationId } });
        msg.pendingConfirmation = null;
        messages.push({ role: 'assistant', content: res.answer, toolCallsUsed: res.toolCallsUsed || [] });
        renderMessages(container);
        ui.toast('Action saved to database.', 'success');
      } catch (err) {
        ui.toast(err.message, 'error');
      }
    });
    box.querySelector('.btn-cancel-write').addEventListener('click', () => {
      msg.pendingConfirmation = null;
      renderMessages(container);
    });
    slot.appendChild(box);
  }

  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
  return row;
}
