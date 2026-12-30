const $ = selector => document.querySelector(selector);

const API_URL = 'https://super-lab-d2df.en-a-babaie.workers.dev/chat';

const form = $('#chatForm');
const input = $('#messageInput');
const messagesEl = $('#messages');
const welcome = $('#welcome');
const sendBtn = $('#sendBtn');
const chatArea = $('#chatArea');

let chats = [];
let activeChatId = null;
let isSending = false;

try {
  chats = JSON.parse(localStorage.getItem('hoshino_chats') || '[]');
  if (!Array.isArray(chats)) chats = [];
} catch (error) {
  chats = [];
}

function save() {
  try {
    localStorage.setItem('hoshino_chats', JSON.stringify(chats));
  } catch (error) {
    console.error('Storage error:', error);
  }
  renderHistory();
}

// نمایش متن با قالب‌بندی امن
function formatMessage(element, text) {
  const parts = String(text).split(
    /(\*\*[^*]+\*\*|`[^`]+`|\n)/g
  );

  parts.forEach(part => {
    if (!part) return;

    if (part === '\n') {
      element.appendChild(document.createElement('br'));
    } else if (
      part.startsWith('**') &&
      part.endsWith('**')
    ) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      element.appendChild(strong);
    } else if (
      part.startsWith('`') &&
      part.endsWith('`')
    ) {
      const code = document.createElement('code');
      code.textContent = part.slice(1, -1);
      element.appendChild(code);
    } else {
      element.appendChild(
        document.createTextNode(part)
      );
    }
  });
}

function renderHistory() {
  const box = $('#history');
  if (!box) return;

  box.innerHTML = '';

  chats.slice().reverse().forEach(chat => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history-item';
    button.textContent = chat.title || 'گفت‌وگو';

    button.addEventListener('click', () => {
      loadChat(chat.id);
    });

    box.appendChild(button);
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
}

function loadChat(id) {
  const chat = chats.find(item => item.id === id);
  if (!chat) return;

  activeChatId = id;

  if (messagesEl) messagesEl.innerHTML = '';
  if (welcome) welcome.hidden = chat.messages.length > 0;

  chat.messages.forEach(message => {
    addMessage(message.role, message.text, false);
  });

  showChat();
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

  formatMessage(bubble, text);

  row.appendChild(avatar);
  row.appendChild(bubble);

  messagesEl.appendChild(row);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  if (store) {
    const chat = chats.find(item => item.id === activeChatId);

    if (chat) {
      chat.messages.push({
        role: role,
        text: String(text)
      });

      if (chat.messages.length === 1) {
        chat.title = String(text).slice(0, 35);
      }

      save();
    }
  }

  return row;
}

function showChat() {
  const dashboard = $('#dashboard');
  const composer = $('#composerWrap');

  if (dashboard) dashboard.hidden = true;
  if (chatArea) chatArea.classList.add('chat-mode');
  if (composer) composer.classList.add('chat-mode');
}

function showDashboard() {
  const dashboard = $('#dashboard');
  const composer = $('#composerWrap');

  if (dashboard) dashboard.hidden = false;
  if (chatArea) chatArea.classList.remove('chat-mode');
  if (composer) composer.classList.remove('chat-mode');
}

async function send(text) {
  text = String(text || '').trim();

  if (!text || isSending) return;

  if (!activeChatId) startChat();

  const chat = chats.find(item => item.id === activeChatId);
  if (!chat) return;

  isSending = true;
  showChat();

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
    const history = chat.messages
      .slice(0, -1)
      .slice(-10)
      .map(item => ({
        role: item.role,
        content: item.text
      }));

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 60000);

    let response;

    try {
      response = await fetch(API_URL, {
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

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch (error) {
      throw new Error('پاسخ سرور قابل خواندن نیست.');
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        'خطای سرور: ' + response.status
      );
    }

    const answer =
      data.response ||
      data.reply ||
      data.output_text ||
      data.choices?.[0]?.message?.content ||
      data.result?.response ||
      data.result?.choices?.[0]?.message?.content;

    if (
      typeof answer !== 'string' ||
      !answer.trim()
    ) {
      throw new Error('پاسخ هوش مصنوعی دریافت نشد.');
    }

    if (loading) loading.remove();

    addMessage('assistant', answer);

  } catch (error) {
    if (loading) loading.remove();

    const message = error.name === 'AbortError'
      ? 'زمان پاسخ‌گویی سرور تمام شد.'
      : error.message;

    addMessage(
      'assistant',
      'در اتصال به موتور هوشینو مشکلی پیش آمد.\n' + message
    );

    console.error('HOSHINO ERROR:', error);

  } finally {
    isSending = false;

    if (sendBtn) sendBtn.disabled = false;
    if (input) input.focus();
  }
}

if (form) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    send(input ? input.value : '');
  });
}

if (input) {
  input.addEventListener('input', () => {
    input.style.height = 'auto';

    input.style.height =
      Math.min(input.scrollHeight, 140) + 'px';
  });
}

document.querySelectorAll('[data-prompt]').forEach(button => {
  button.addEventListener('click', () => {
    send(button.dataset.prompt);
  });
});

const newChatButton = $('#newChat');

if (newChatButton) {
  newChatButton.addEventListener('click', () => {
    startChat();
    showChat();
    closeSidebar();
  });
}

function closeSidebar() {
  const sidebar = $('#sidebar');
  const backdrop = $('#backdrop');

  if (sidebar) sidebar.classList.remove('open');
  if (backdrop) backdrop.classList.remove('show');
}

const menuButton = $('#menuBtn');

if (menuButton) {
  menuButton.addEventListener('click', () => {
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

const brand = document.querySelector('.mobile-brand');

if (brand) {
  brand.addEventListener('click', showDashboard);
}

renderHistory();
