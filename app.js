const $ = s => document.querySelector(s);

const form = $('#chatForm');
const input = $('#messageInput');
const messagesEl = $('#messages');
const welcome = $('#welcome');

const API_URL = 'https://super-lab-d2df.en-a-babaie.workers.dev/chat';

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
  input.focus();
}

function loadChat(id) {
  const chat = chats.find(c => c.id === id);
  if (!chat) return;

  activeChatId = id;
  messagesEl.innerHTML = '';
  welcome.style.display = chat.messages.length ? 'none' : '';

  chat.messages.forEach(m => addMessage(m.role, m.text, false));

  renderHistory();
  closeSidebar();
}

function addMessage(role, text, store = true) {
  welcome.style.display = 'none';

  const row = document.createElement('div');
  row.className = 'message ' + role;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? 'م' : '✦';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;

  row.append(avatar, bubble);
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  if (store) {
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat) return;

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

  const chat = chats.find(c => c.id === activeChatId);

  addMessage('user', text);

  input.value = '';
  input.style.height = 'auto';
  $('#sendBtn').disabled = true;

  const loading = document.createElement('div');
  loading.className = 'message assistant';
  loading.innerHTML =
    '<div class="message-avatar">✦</div><div class="bubble">هوشینو در حال فکر کردنه... ✨</div>';

  messagesEl.appendChild(loading);

  try {
    const history = chat.messages
      .slice(-12)
      .map(m => ({
        role: m.role,
        content: m.text
      }));

    history.pop();

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: text,
        messages: history
      })
    });

    const raw = await response.text();

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error('پاسخ سرور قابل خواندن نیست: ' + raw.slice(0, 200));
    }

    if (!response.ok) {
      throw new Error(data.error || 'خطای سرور: ' + response.status);
    }

    const answer =
      data.response ||
      data.choices?.[0]?.message?.content;

    if (!answer) {
      throw new Error('پاسخ هوش مصنوعی خالی است.');
    }

    loading.remove();
    addMessage('assistant', answer);

  } catch (error) {
    loading.remove();

    addMessage(
      'assistant',
      'در ارتباط با موتور هوش مصنوعی مشکلی پیش آمد:\n' +
      error.message
    );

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
  input.style.height =
    Math.min(input.scrollHeight, 140) + 'px';
});

document.querySelectorAll('.suggestion').forEach(button => {
  button.addEventListener('click', () => {
    send(button.dataset.prompt);
  });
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

renderHistory();
