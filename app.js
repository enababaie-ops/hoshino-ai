const $=s=>document.querySelector(s);
const API_URL='https://super-lab-d2df.en-a-babaie.workers.dev/chat';
let chats=JSON.parse(localStorage.getItem('hoshino_chats')||'[]'),activeChatId=null;
function save(){localStorage.setItem('hoshino_chats',JSON.stringify(chats));}
function showView(name){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$('#view-'+name)?.classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));closeSidebar();}
function openView(name){if(['image','audio','video','docs','slides','sheets'].includes(name)){showView(name);return;}showView(name);}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openView(b.dataset.open)));
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>openView(b.dataset.view)));
function startChat(){activeChatId=Date.now().toString();chats.push({id:activeChatId,title:'گفت‌وگوی جدید',messages:[]});$('#messages').innerHTML='';$('#welcome').style.display='';save();}
function addMessage(role,text,store=true){$('#welcome').style.display='none';const row=document.createElement('div');row.className='message '+role;const avatar=document.createElement('div');avatar.className='message-avatar';avatar.textContent=role==='user'?'م':'✦';const bubble=document.createElement('div');bubble.className='bubble';bubble.textContent=text;row.append(avatar,bubble);$('#messages').append(row);$('#chatArea').scrollTop=$('#chatArea').scrollHeight;if(store){const c=chats.find(x=>x.id===activeChatId);if(c){c.messages.push({role,text});if(c.messages.length===1)c.title=text.slice(0,30);save();}}}
async function send(text){text=(text||'').trim();if(!text)return;if(!activeChatId)startChat();const chat=chats.find(c=>c.id===activeChatId);addMessage('user',text);const input=$('#messageInput');input.value='';input.style.height='auto';$('#sendBtn').disabled=true;const wait=document.createElement('div');wait.className='message assistant';wait.innerHTML='<div class="message-avatar">✦</div><div class="bubble">هوشینو در حال فکر کردنه... ✨</div>';$('#messages').append(wait);try{const history=chat.messages.slice(-12).map(m=>({role:m.role,content:m.text}));history.pop();const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,messages:history})});const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{throw new Error('پاسخ سرور قابل خواندن نیست.')}if(!r.ok)throw new Error(data.error||'خطای سرور '+r.status);const answer=data.response||data.choices?.[0]?.message?.content;if(!answer)throw new Error('پاسخ خالی است.');wait.remove();addMessage('assistant',answer);}catch(e){wait.remove();addMessage('assistant','در ارتباط با موتور هوش مصنوعی مشکلی پیش آمد:\n'+e.message);}finally{$('#sendBtn').disabled=false;input.focus();}}
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();send($('#messageInput').value)});
$('#messageInput').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,140)+'px'});
document.querySelectorAll('.suggestion').forEach(b=>b.addEventListener('click',()=>send(b.dataset.prompt)));
$('#newChat').addEventListener('click',()=>{startChat();showView('chat')});
function closeSidebar(){$('#sidebar').classList.remove('open');$('#backdrop').classList.remove('show');}
$('#menuBtn').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('#backdrop').classList.add('show')});
$('#backdrop').addEventListener('click',closeSidebar);
