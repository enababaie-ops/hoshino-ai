const $ = (s) => document.querySelector(s);
const form = $('#chatForm');
const input = $('#messageInput');
const messagesEl = $('#messages');
const welcome = $('#welcome');

const HOSHINO_API = 'https://super-lab-d2df.en-a-babaie.workers.dev/chat';

let chats = JSON.parse(localStorage.getItem('hoshino_chats') || '[]');
let activeChatId = null;

function save() {
  localStorage.setItem('hoshino_chats', JSON.stringify(chats));
  renderHistory();
}

function renderHistory() {
  const box = $('#history');
  box.innerHTML = '';

  if (!chats.length) {
    box.innerHTML = '<div class="empty-history">هنوز گفت‌وگویی نداری</div>';
    return;
  }

  chats.slice().reverse().forEach(chat => {
    const b = document.createElement('button');
    b.className = 'history-item';
    b.textContent = chat.title;
    b.onclick = () => loadChat(chat.id);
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
  messagesEl.innerHTML = '';
  welcome.style.display = '';
  save();
}

function loadChat(id) {
  const chat = chats.find(c => c.id === id);
  if (!chat) return;

  activeChatId = id;
  welcome.style.display = chat.messages.length ? 'none' : '';
  messagesEl.innerHTML = '';

  chat.messages.forEach(m => addMessage(m.role, m.text, false));
  renderHistory();
  closeSidebar();
}

function addMessage(role, text, store = true) {
  welcome.style.display = 'none';

  const row = document.createElement('div');
  row.className = 'message ' + (role === 'user' ? 'user' : 'assistant');

  const av = document.createElement('div');
  av.className = 'message-avatar';
  av.textContent = role === 'user' ? 'م' : '✦';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;

  row.append(av, bubble);
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  if (store) {
    let chat = chats.find(c => c.id === activeChatId);
    if (!chat) {
      startChat();
      chat = chats.find(c => c.id === activeChatId);
    }

    chat.messages.push({ role, text });

    if (chat.messages.length === 1) {
      chat.title = text.slice(0, 30);
    }

    save();
  }
}

async function send(text) {
  text = (text || '').trim();
  if (!text) return;

  if (!activeChatId) startChat();

  addMessage('user', text);
  input.value = '';
  input.style.height = 'auto';
  $('#sendBtn').disabled = true;

  addMessage('assistant', 'هوشینو در حال فکر کردن است…', false);

  try {
    const response = await fetch(HOSHINO_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'خطای سرور');
    }

    if (!data.reply) {
      throw new Error('پاسخی دریافت نشد');
    }

    messagesEl.removeChild(messagesEl.lastElementChild);
    addMessage('assistant', data.reply);

  } catch (error) {
    messagesEl.removeChild(messagesEl.lastElementChild);
    addMessage('assistant', 'خطا در اتصال به هوشینو: ' + error.message);

  } finally {
    $('#sendBtn').disabled = false;
    input.focus();
  }
}

form.addEventListener('submit', e => {
  e.preventDefault();
  send(input.value);
});

input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
});

document.querySelectorAll('.suggestion').forEach(b => {
  b.addEventListener('click', () => send(b.dataset.prompt));
});

$('#newChat').addEventListener('click', () => {
  startChat();
  closeSidebar();
});

function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#backdrop').classList.remove('show');
}

$('#menuBtn').addEventListener('click', () => {
  $('#sidebar').classList.add('open');
  $('#backdrop').classList.add('show');
});

$('#backdrop').addEventListener('click', closeSidebar);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

renderHistory();
