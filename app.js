const $ = s => document.querySelector(s);

const API_URL = 'https://super-lab-d2df.en-a-babaie.workers.dev/chat';

const form = $('#chatForm');
const input = $('#messageInput');
const messagesEl = $('#messages');
const welcome = $('#welcome');
const sendBtn = $('#sendBtn');
const chatArea = $('#chatArea');

let chats = [];

try {
  chats = JSON.parse(localStorage.getItem('hoshino_chats') || '[]');
} catch {
  chats = [];
}

let activeChatId = null;

function save() {
  localStorage.setItem('hoshino_chats', JSON.stringify(chats));
  renderHistory();
}

function renderHistory() {
  const box = $('#history');
  if (!box) return;

  box.innerHTML = '';

  if (!chats.length) {
    box.innerHTML = '<div class="tool small">هنوز گفت‌وگویی نداری</div>';
    return;
  }

  chats.slice().reverse().forEach(c => {
    const b = document.createElement('button');
    b.className = 'history-item';
    b.textContent = c.title || 'گفت‌وگو';
    b.onclick = () => loadChat(c.id);
    box.appendChild(b);
  });
}

function startChat() {
  activeChatId = Date.now().toString();

  chats.push({
    id: activeChatId,
    title: 'گفت‌وگوی جدید',
    messages: []
  });

  if (messagesEl) messagesEl.innerHTML = '';
  if (welcome) welcome.hidden = false;

  save();

  if (input) input.focus();
}

function loadChat(id) {
  const c = chats.find(x => x.id === id);
  if (!c) return;

  activeChatId = id;

  if (messagesEl) messagesEl.innerHTML = '';
  if (welcome) welcome.hidden = !!c.messages.length;

  c.messages.forEach(m => {
    addMessage(m.role, m.text, false);
  });

  closeSidebar();
}

function addMessage(role, text, store = true) {
  if (!messagesEl) return null;

  if (welcome) welcome.hidden = true;

  const row = document.createElement('div');
  row.className = 'message ' + role;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? 'م' : '✦';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = String(text);

  row.append(avatar, bubble);
  messagesEl.appendChild(row);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  if (store) {
    const c = chats.find(x => x.id === activeChatId);

    if (c) {
      c.messages.push({
        role,
        text: String(text)
      });

      if (c.messages.length === 1) {
        c.title = String(text).slice(0, 32);
      }

      save();
    }
  }

  return row;
}

async function send(text) {
  text = (text || '').trim();

  if (!text) return;

  if (!activeChatId) startChat();

  const c = chats.find(x => x.id === activeChatId);

  addMessage('user', text);

  if (input) {
    input.value = '';
    input.style.height = 'auto';
  }

  if (sendBtn) sendBtn.disabled = true;

  const loading = addMessage(
    'assistant',
    'هوشینو در حال فکر کردنه... ✨',
    false
  );

  try {
    const history = c.messages
      .slice(0, -1)
      .slice(-10)
      .map(m => ({
        role: m.role,
        content: m.text
      }));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    let r;

    try {
      r = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text,
          messages: history
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    const raw = await r.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      if (r.ok && raw.trim()) {
        data = { response: raw };
      } else {
        throw new Error('پاسخ سرور قابل خواندن نیست.');
      }
    }

    if (!r.ok) {
      throw new Error(
        data.error ||
        data.message ||
        ('خطای سرور: ' + r.status)
      );
    }

    const answer =
      data.response ||
      data.reply ||
      data.output_text ||
      data.choices?.[0]?.message?.content ||
      data.result?.response ||
      data.result?.choices?.[0]?.message?.content;

    if (typeof answer !== 'string' || !answer.trim()) {
      throw new Error('پاسخ هوش مصنوعی خالی است.');
    }

    if (loading) loading.remove();

    addMessage('assistant', answer);

  } catch (e) {
    if (loading) loading.remove();

    let errorText = e.name === 'AbortError'
      ? 'زمان پاسخ‌گویی سرور تمام شد. دوباره تلاش کن.'
      : e.message;

    addMessage(
      'assistant',
      'در اتصال به موتور هوش مصنوعی مشکلی پیش آمد.\n' + errorText
    );

  } finally {
    if (sendBtn) sendBtn.disabled = false;
    if (input) input.focus();
  }
}

if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    send(input ? input.value : '');
  });
}

if (input) {
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 140) + 'px';
  });
}

document.querySelectorAll('[data-prompt]').forEach(b => {
  b.addEventListener('click', () => {
    send(b.dataset.prompt);
  });
});

const newChat = $('#newChat');

if (newChat) {
  newChat.addEventListener('click', () => {
    startChat();
    closeSidebar();
  });
}

function closeSidebar() {
  const sidebar = $('#sidebar');
  const backdrop = $('#backdrop');

  if (sidebar) sidebar.classList.remove('open');
  if (backdrop) backdrop.classList.remove('show');
}

const menuBtn = $('#menuBtn');

if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    const sidebar = $('#sidebar');
    const backdrop = $('#backdrop');

    if (sidebar) sidebar.classList.add('open');
    if (backdrop) backdrop.classList.add('show');
  });
}

const backdrop = $('#backdrop');

if (backdrop) {
  backdrop.addEventListener('click', closeSidebar);
}

renderHistory();
