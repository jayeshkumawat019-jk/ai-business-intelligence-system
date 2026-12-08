// netlify/functions/conversations.js
// User-Scoped AI Conversation Persistence (List, Search, Create, Rename, Delete, Load Messages)

const { requireAuth } = require('./_lib/auth');
const { success, error, parseJsonBody } = require('./_lib/respond');
const { validateString, sanitizeText } = require('./_lib/validate');
const db = require('./_lib/db');

exports.handler = requireAuth(async function (event) {
  const userId = event.user.userId || event.user.sub || 'business-admin';
  const method = event.httpMethod;
  const qs = event.queryStringParameters || {};

  if (method === 'GET') {
    if (qs.id) {
      const conv = await db.getById('ai_conversations', qs.id);
      if (!conv || conv.user_id !== userId) {
        return error('Conversation not found.', 404);
      }
      const msgs = await db.getAll('ai_messages', {
        filter: { conversation_id: conv.id },
        orderBy: { column: 'created_at', ascending: true }
      });
      return success({ conversation: conv, messages: msgs });
    }

    let list = await db.getAll('ai_conversations', {
      filter: { user_id: userId },
      orderBy: { column: 'updated_at', ascending: false }
    });

    if (qs.q && String(qs.q).trim() !== '') {
      const term = String(qs.q).trim().toLowerCase();
      list = list.filter(c => c.title && c.title.toLowerCase().includes(term));
    }

    return success({ conversations: list });
  }

  if (method === 'POST') {
    const body = parseJsonBody(event);
    const title = sanitizeText(validateString(body.title || 'New Intelligence Chat', 'title', { minLength: 1, maxLength: 160 }));
    const created = await db.insert('ai_conversations', {
      user_id: userId,
      title,
      model: body.model || 'gemini-2.5-flash',
      updated_at: new Date().toISOString()
    });
    return success({ conversation: created }, 201);
  }

  if (method === 'PUT') {
    const body = parseJsonBody(event);
    const id = body.id || qs.id;
    if (!id) return error('Conversation id is required.', 400);
    const existing = await db.getById('ai_conversations', id);
    if (!existing || existing.user_id !== userId) {
      return error('Conversation not found.', 404);
    }
    const title = sanitizeText(validateString(body.title, 'title', { minLength: 1, maxLength: 160 }));
    const updated = await db.update('ai_conversations', id, { title });
    return success({ conversation: updated });
  }

  if (method === 'DELETE') {
    const id = qs.id;
    if (!id) return error('Conversation id is required.', 400);
    const existing = await db.getById('ai_conversations', id);
    if (!existing || existing.user_id !== userId) {
      return error('Conversation not found.', 404);
    }
    const msgs = await db.getAll('ai_messages', { filter: { conversation_id: id } });
    for (const m of msgs) {
      await db.delete('ai_messages', m.id);
    }
    await db.delete('ai_conversations', id);
    return success({ deletedId: id });
  }

  return error(`Method ${method} not allowed`, 405);
});
