const $ = (s) => document.querySelector(s);
const form = $('#chatForm'), input = $('#messageInput'), messagesEl = $('#messages'), welcome = $('#welcome');
let chats = JSON.parse(localStorage.getItem('hoshino_chats') || '[]');
let activeChatId = null;

function save(){ localStorage.setItem('hoshino_chats', JSON.stringify(chats)); renderHistory(); }
function renderHistory(){
  const box=$('#history'); box.innerHTML='';
  if(!chats.length){box.innerHTML='<div class="empty-history">هنوز گفت‌وگویی نداری</div>';return;}
  chats.slice().reverse().forEach(chat=>{const b=document.createElement('button');b.className='history-item'+(chat.id===activeChatId?' active':'');b.textContent=chat.title;b.onclick=()=>loadChat(chat.id);box.appendChild(b);});
}
function startChat(){activeChatId=Date.now().toString();chats.push({id:activeChatId,title:'گفت‌وگوی جدید',messages:[]});messagesEl.innerHTML='';welcome.style.display='';save();input.focus();}
function loadChat(id){const chat=chats.find(c=>c.id===id);if(!chat)return;activeChatId=id;welcome.style.display=chat.messages.length?'none':'';messagesEl.innerHTML='';chat.messages.forEach(m=>addMessage(m.role,m.text,false));renderHistory();closeSidebar();}
function addMessage(role,text,store=true){
  welcome.style.display='none';const row=document.createElement('div');row.className='message '+(role==='user'?'user':'assistant');
  const av=document.createElement('div');av.className='message-avatar';av.textContent=role==='user'?'م':'✦';
  const bubble=document.createElement('div');bubble.className='bubble';bubble.textContent=text;row.append(av,bubble);messagesEl.appendChild(row);messagesEl.scrollTop=messagesEl.scrollHeight;
  if(store){let chat=chats.find(c=>c.id===activeChatId);if(!chat){startChat();chat=chats.find(c=>c.id===activeChatId);}chat.messages.push({role,text});if(chat.messages.length===1)chat.title=text.slice(0,30)+(text.length>30?'…':'');save();}
}
function demoReply(prompt){
  const p=prompt.toLowerCase();
  if(/سلام|درود|hello/.test(p)) return 'سلام! 🌟 خوش اومدی به هوشینو. من اینجام تا در یادگیری، ایده‌پردازی و انجام کارهات کمکت کنم. دوست داری از کجا شروع کنیم؟';
  if(/هوش مصنوعی چیست|ai چیست/.test(p)) return 'هوش مصنوعی به سیستم‌هایی گفته می‌شه که می‌تونن بعضی کارهایی رو انجام بدن که معمولاً به توانایی‌های انسانی مثل فهم زبان، تشخیص الگو، تحلیل و تولید محتوا نیاز دارن.\n\nمثلاً یک دستیار هوشمند می‌تونه سؤال‌ها رو بفهمه و بر اساس آموزش‌ها و اطلاعاتی که در اختیارش قرار گرفته پاسخ تولید کنه.\n\nنکته: این پاسخ در نسخه نمایشی تولید شده؛ برای پاسخ‌های دقیق‌تر باید موتور هوش مصنوعی واقعی به هوشینو متصل بشه.';
  if(/کسب.?و.?کار|درآمد|فروش/.test(p)) return 'برای شروع یک کسب‌وکار اینترنتی، بهتره این مسیر رو طی کنی:\n\n۱. یک مشکل واقعی از یک گروه مشخص از مردم پیدا کن.\n۲. قبل از ساخت محصول، با چند مشتری احتمالی صحبت کن.\n۳. یک نسخه خیلی ساده و کم‌هزینه بساز.\n۴. قیمت و روش درآمدت رو از ابتدا مشخص کن.\n۵. بازخورد بگیر و بر اساسش بهترش کن.\n\nاگر بگی به چه حوزه‌ای علاقه داری، می‌تونیم یک ایده مشخص رو با هم بررسی کنیم.';
  if(/برنامه.?ریزی|برنامه روزانه/.test(p)) return 'یک الگوی ساده برای روزت:\n\n☀️ صبح: مهم‌ترین کار روز و ۲۵ دقیقه تمرکز بدون حواس‌پرتی.\n📚 میانه روز: یادگیری یا انجام کارهای نیازمند انرژی.\n🌿 بعدازظهر: کارهای سبک‌تر، پیگیری و استراحت کوتاه.\n🌙 شب: مرور کارها و نوشتن ۳ اولویت فردا.\n\nبرنامه رو واقع‌بینانه نگه دار؛ بهتره سه کار مهم انجام بشه تا اینکه ده کار فقط نوشته بشه.';
  if(/متن تبلیغ|تبلیغاتی|محتوا/.test(p)) return 'برای نوشتن یک متن تبلیغاتی مؤثر، این سه بخش رو داشته باش:\n\n• یک تیتر روشن که مزیت اصلی رو بگه.\n• توضیح کوتاه درباره اینکه محصول چه مشکلی رو حل می‌کنه.\n• دعوت به اقدام مشخص، مثل «همین حالا ببین».\n\nبرای نوشتن متن نهایی، نام محصول، مخاطب و مزیت اصلیش رو مشخص کن.\n\nتوجه: در نسخه فعلی، این پاسخ‌ها نمونه‌های از پیش تعریف‌شده‌اند؛ تولید محتوای آزاد پس از اتصال مدل فعال می‌شه.';
  return 'ممنون از پیامت! ✨\n\nاین نسخه فعلاً پیش‌نمایش رابط کاربری هوشینو است و هنوز به موتور هوش مصنوعی آنلاین وصل نشده؛ بنابراین نمی‌تونم پاسخ واقعی و اختصاصی برای این سؤال تولید کنم.\n\nدر مرحله بعد باید یک سرویس مدل زبانی به سرور هوشینو متصل کنیم. کلید API هم باید فقط روی سرور نگهداری بشه، نه داخل اپلیکیشن یا مرورگر.';
}
function send(text){text=(text||'').trim();if(!text)return;if(!activeChatId)startChat();addMessage('user',text);input.value='';input.style.height='auto';$('#sendBtn').disabled=true;setTimeout(()=>{addMessage('assistant',demoReply(text));$('#sendBtn').disabled=false;input.focus();},450);}
form.addEventListener('submit',e=>{e.preventDefault();send(input.value);});
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,140)+'px';});
document.querySelectorAll('.suggestion').forEach(b=>b.addEventListener('click',()=>send(b.dataset.prompt)));
$('#newChat').addEventListener('click',()=>{startChat();closeSidebar();});
function closeSidebar(){$('#sidebar').classList.remove('open');$('#backdrop').classList.remove('show');}
$('#menuBtn').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('#backdrop').classList.add('show');});
$('#backdrop').addEventListener('click',closeSidebar);
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
renderHistory();
