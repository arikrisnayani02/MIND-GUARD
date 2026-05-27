// ── NAVIGATION ──
const navMap = {
  home: 'home', mood: 'mood', chat: 'chat',
  todo: 'todo', phq: 'phq', pro: 'pro'
};
let navHistory = ['home'];
let currentChat = null;

function goTo(name) {
  const cur = navHistory[navHistory.length - 1];
  
  // If already on this tab, do nothing
  const targetScreen = document.getElementById('screen-' + name);
  if (cur === name && targetScreen && targetScreen.classList.contains('active')) return;

  // Hide all screens
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  if (targetScreen) targetScreen.classList.add('active');

  if (cur !== name) {
    navHistory.push(name);
  }

  // Update navigation active states
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const sn = document.getElementById('snav-' + name);
  if (sn) sn.classList.add('active');
  
  document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('active'));
  const mn = document.getElementById('mnav-' + (navMap[name] || name));
  if (mn) mn.classList.add('active');

  // If navigating to Care-Bot, ensure a chat session exists and render UI
  if (name === 'chat') {
    if (typeof currentChat === 'undefined' || !currentChat) startNewChat();
    else loadChatSession(currentChat);
    renderSidebar();
  }

  // Scroll to top on mobile
  window.scrollTo({ top: 0, behavior: 'smooth' });
}


function toggleChatSidebar() {
  const sidebar  = document.getElementById('chat-sidebar');
  const icon     = document.getElementById('sidebar-toggle-icon');
  const backdrop = document.getElementById('chat-sidebar-backdrop');
  if (!sidebar || !icon) return;
  const isOpen = sidebar.classList.toggle('open');
  if (backdrop) backdrop.classList.toggle('show', isOpen);
  icon.setAttribute('data-lucide', isOpen ? 'arrow-left' : 'arrow-right');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}




function goBack() {
  if (navHistory.length <= 1) return;
  const cur = navHistory.pop();
  const prev = navHistory[navHistory.length - 1];
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const targetScreen = document.getElementById('screen-' + prev);
  if (targetScreen) {
    targetScreen.classList.add('active');
  }
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const sn = document.getElementById('snav-' + prev);
  if (sn) sn.classList.add('active');
  document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('active'));
  const mn = document.getElementById('mnav-' + (navMap[prev] || prev));
  if (mn) mn.classList.add('active');
}
// ── MOOD ──
let selectedEmoji = { label: 'Sedih', icon: 'frown', colorClass: 'sad' };
function selectEmoji(el, label, icon, colorClass) {
  document.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('sel'));
  el.classList.add('sel');
  selectedEmoji = { label, icon, colorClass };
}
function saveMood() {
  document.getElementById('mood-entry').style.display = 'none';
  document.getElementById('mood-saved').style.display = 'block';
  const savedWrap = document.getElementById('saved-emoji-wrap');
  if (savedWrap) {
    savedWrap.innerHTML = `<i data-lucide="${selectedEmoji.icon}" class="mood-icon ${selectedEmoji.colorClass}" style="width:56px; height:56px;"></i>`;
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  }

  // Save to localStorage
  const moodNoteEl = document.querySelector('.mood-textarea');
  const moodNote = moodNoteEl ? moodNoteEl.value.trim() : '';
  const history = JSON.parse(localStorage.getItem('moodHistory') || '[]');
  const now = new Date();
  const dateStr = now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  const newEntry = {
    label: selectedEmoji.label,
    icon: selectedEmoji.icon,
    colorClass: selectedEmoji.colorClass,
    note: moodNote,
    date: dateStr,
    time: timeStr
  };

  const existingIndex = history.findIndex(item => item.date === dateStr);
  if (existingIndex !== -1) {
    history[existingIndex] = newEntry;
  } else {
    history.unshift(newEntry);
  }
  localStorage.setItem('moodHistory', JSON.stringify(history));
  renderMoodHistory();
  if (moodNoteEl) moodNoteEl.value = '';

  // Force restart chat session to dynamically reflect the newly saved mood
  startNewChat();
}

function renderMoodHistory() {
  const mhList = document.getElementById('mh-list');
  if (!mhList) return;
  const history = JSON.parse(localStorage.getItem('moodHistory') || '[]');
  if (history.length === 0) {
    mhList.innerHTML = `<div style="text-align:center; color:var(--text3); font-size:13px; padding:24px 0;">Belum ada riwayat mood yang dicatat.</div>`;
    return;
  }
  mhList.innerHTML = '';
  history.slice(0, 7).forEach(item => { // Show last 7
    const div = document.createElement('div');
    div.className = 'mh-item';
    div.innerHTML = `
      <div class="mh-em" style="display:flex; align-items:center; justify-content:center; width:48px; height:48px;"><i data-lucide="${item.icon}" class="mood-icon ${item.colorClass}" style="width:32px; height:32px; margin-bottom:0;"></i></div>
      <div class="mh-body">
        <div class="mh-dt">${item.date} • ${item.time}</div>
        <div class="mh-mood-lbl">${item.label}</div>
        ${item.note ? `<div class="mh-note">"${item.note}"</div>` : ''}
      </div>
    `;
    mhList.appendChild(div);
  });
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

function resetMood() {
  document.getElementById('mood-entry').style.display = 'block';
  document.getElementById('mood-saved').style.display = 'none';
}
// ── TO-DO ──
function toggleTodo(index) {
  const todos = JSON.parse(localStorage.getItem('todoHistory') || '[]');
  if (todos[index]) {
    todos[index].done = !todos[index].done;
    localStorage.setItem('todoHistory', JSON.stringify(todos));
    renderTodos();
  }
}

function updateTodoStats(total, done) {
  const left = total - done;
  const pct  = total ? Math.round(done / total * 100) : 0;
  const doneEl = document.getElementById('td-done');
  if (doneEl) doneEl.textContent = done;
  const leftEl = document.getElementById('td-left');
  if (leftEl) leftEl.textContent = left;
  const pctEl = document.getElementById('td-pct');
  if (pctEl) pctEl.textContent  = pct + '%';
}

function toggleTodoForm() {
  const panel = document.getElementById('todo-form-panel');
  const btn   = document.getElementById('todo-add-toggle-btn');
  if (!panel) return;
  const isOpen = panel.style.display === 'none' || panel.style.display === '';
  panel.style.display = isOpen ? 'block' : 'none';
  if (btn) btn.innerHTML = isOpen
    ? '<i data-lucide="x" style="width:18px;height:18px;"></i> Tutup'
    : '<i data-lucide="plus" style="width:18px;height:18px;"></i> Tambah Kegiatan';
  if (typeof lucide !== 'undefined') lucide.createIcons();
  if (isOpen) {
    const inp = document.getElementById('todo-input');
    if (inp) inp.focus();
    // Wire up custom category toggle
    const catSel = document.getElementById('todo-category');
    const customInp = document.getElementById('todo-custom-category');
    if (catSel && customInp) {
      catSel.onchange = function() {
        customInp.style.display = this.value === '__custom__' ? 'block' : 'none';
        if (this.value === '__custom__') customInp.focus();
      };
    }
  }
}

function addTodo() {
  const inp = document.getElementById('todo-input');
  const catSel = document.getElementById('todo-category');
  const customInp = document.getElementById('todo-custom-category');
  const val = inp.value.trim();
  if (!val) return;

  let category = catSel ? catSel.value : 'Lainnya';
  // Jika user pilih "Tambah Kategori..." gunakan input kustom
  if (category === '__custom__') {
    const customVal = customInp ? customInp.value.trim() : '';
    category = customVal || 'Lainnya';
    // Tambahkan opsi baru ke select agar bisa dipilih lagi
    if (customVal && catSel) {
      const opt = document.createElement('option');
      opt.value = customVal;
      opt.textContent = '🏷️ ' + customVal;
      catSel.insertBefore(opt, catSel.lastElementChild);
      catSel.value = customVal;
    }
    if (customInp) { customInp.value = ''; customInp.style.display = 'none'; }
  }

  const todos = JSON.parse(localStorage.getItem('todoHistory') || '[]');
  todos.unshift({ text: val, category: category, done: false, id: Date.now() });
  localStorage.setItem('todoHistory', JSON.stringify(todos));

  inp.value = '';
  renderTodos();
  // Tutup form setelah menyimpan
  toggleTodoForm();
}


function renderTodos() {
  const list = document.getElementById('todo-list');
  if (!list) return;
  const todos = JSON.parse(localStorage.getItem('todoHistory') || '[]');
  
  if (todos.length === 0) {
    list.innerHTML = `<div style="text-align:center; color:var(--text3); font-size:13px; padding:24px 0;">Belum ada kegiatan. Tambahkan di atas!</div>`;
    updateTodoStats(0, 0);
    return;
  }
  
  list.innerHTML = '';
  let doneCount = 0;
  todos.forEach((todo, index) => {
    if (todo.done) doneCount++;
    const item = document.createElement('div');
    item.className = 'todo-item' + (todo.done ? ' done' : '');
    item.onclick = function() { toggleTodo(index); };
    item.innerHTML = `
      <div class="todo-check"><i data-lucide="check" style="width:12px; height:12px; stroke:#fff; stroke-width:3px; display:${todo.done ? 'block' : 'none'};"></i></div>
      <span class="ti-text">${todo.text}</span>
      <span class="ti-time" style="background:var(--surface2); padding: 2px 8px; border-radius: 12px; font-size:10px; margin-left: auto;">${todo.category}</span>
    `;
    list.appendChild(item);
  });
  
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
  updateTodoStats(todos.length, doneCount);
  updateDashboardStats();
}
// ----- Session Utilities -----
function loadSessions() {
  return JSON.parse(localStorage.getItem('chatSessions') || '[]');
}

function renderSidebar() {
  const listEl = document.getElementById('chat-history-list');
  if (!listEl) return;
  const sessions = loadSessions();
  listEl.innerHTML = '';
  sessions.forEach(sess => {
    const item = document.createElement('div');
    item.className = 'chat-hist-item' + (currentChat && sess.id === currentChat.id ? ' active' : '');
    // Show first user message preview or timestamp
    const firstUser = sess.messages.find(m => m.role === 'user');
    let preview = firstUser ? firstUser.text : new Date(sess.id).toLocaleString();
    if (preview.length > 30) preview = preview.slice(0, 27) + '...';
    item.textContent = preview;
    item.onclick = () => {
      currentChat = sess;
      loadChatSession(sess);
      renderSidebar();
    };
    listEl.appendChild(item);
  });
}

function loadChatSession(sess) {
  const chatMsgs = document.getElementById('chat-msgs');
  if (!chatMsgs) return;
  chatMsgs.innerHTML = '';
  sess.messages.forEach(m => {
    appendMsgHTML(m.text, m.role, m.time);
  });
}

const botReplies = [
  "Aku denger kamu. Boleh cerita lebih? Aku di sini untuk mendengarkan semua perasaanmu, tidak ada yang terlalu besar atau kecil untuk dibagikan. Ceritakan apa saja yang mengganjal, dan kita bisa mencari cara untuk meringankannya bersama. 🌱",
  "Makasih udah mau berbagi. Rasanya pasti berat banget ya. Gimana perasaanmu sekarang? Apakah ada hal kecil yang bisa membuat harimu sedikit lebih ringan? Aku siap membantu dengan saran praktis atau sekadar mendengarkan. 🤍",
  "Kamu nggak sendirian. Aku di sini selalu siap mendengar. Langkah kecil apa yang ingin kamu coba hari ini untuk meringankan beban? Bisa mulai dari menulis perasaan, mengambil napas dalam, atau sekadar istirahat sejenak. Aku ada untuk mendukungmu. 🌼",
  "Wah, aku salut kamu mau cerita. Itu butuh keberanian. Ada nggak hal sederhana yang bisa meningkatkan suasana hati, seperti mendengarkan musik favorit atau berjalan sebentar? Aku bisa beri rekomendasi atau sekadar menemani kamu. 🌟",
  "Ingat ya, perasaanmu valid. Kalau kamu merasa butuh bantuan profesional, aku bisa bantu cari psikolog terdekat atau memberi info tentang layanan kesehatan mental. Jangan ragu untuk mencari dukungan lebih lanjut. 🙏"
];
let replyIdx = 0;
function saveCurrentSession() {
  if (!currentChat) return;
  // Hanya simpan jika ada pesan dari user
  const hasUserMsg = currentChat.messages.some(m => m.role === 'user');
  if (!hasUserMsg) return;

  const sessions = loadSessions();
  const idx = sessions.findIndex(s => s.id === currentChat.id);
  if (idx !== -1) {
    sessions[idx] = currentChat;
  } else {
    sessions.push(currentChat);
  }
  localStorage.setItem('chatSessions', JSON.stringify(sessions));
}

// Care-Bot Logic
function startNewChat() {
  if (currentChat && currentChat.messages && currentChat.messages.length) {
    saveCurrentSession();
  }
  const newId = Date.now();
  currentChat = { id: newId, messages: [] };
  
  renderSidebar();
  
  const chatMsgs = document.getElementById('chat-msgs');
  if (chatMsgs) chatMsgs.innerHTML = '';
  
  // Cek riwayat perasaan (mood) terakhir
  const history = JSON.parse(localStorage.getItem('moodHistory') || '[]');
  let greetingMsg = 'Halo! Ada yang mau kamu ceritain hari ini? Aku siap mendengarkan. 💙';
  
  if (history.length > 0) {
    const latestMood = history[0].label.toLowerCase(); // 'sedih', 'stres', 'marah', 'senang', 'netral'
    if (latestMood === 'sedih') {
      greetingMsg = 'Halo! Aku lihat kamu lagi ngerasa sedih hari ini. Mau cerita apa yang lagi terjadi? Nggak ada yang dihakimi di sini. 💙';
    } else if (latestMood === 'stres') {
      greetingMsg = 'Halo! Aku lihat kamu lagi ngerasa stres banget hari ini. Mau cerita apa yang membebanimu? Aku di sini untuk bantu ringankan bebanmu. 💙';
    } else if (latestMood === 'marah') {
      greetingMsg = 'Halo! Aku perhatikan kamu lagi merasa marah atau kesal. Tarik napas pelan-pelan ya... Mau ceritain apa yang bikin kamu semarah ini? Aku siap dengerin. 💙';
    } else if (latestMood === 'senang') {
      greetingMsg = 'Wah, seneng banget lihat kamu ngerasa bahagia hari ini! 🎉 Ada kejadian seru apa nih yang bikin kamu senang?';
    } else if (latestMood === 'netral') {
      greetingMsg = 'Halo! Aku lihat suasana hatimu lagi biasa aja hari ini (Netral). Ada kejadian menarik yang pengen kamu obrolin? 💙';
    }
  }

  appendMsg(greetingMsg, 'bot', 'Sekarang');
}

function loadChatHistory() {
  const chatMsgs = document.getElementById('chat-msgs');
  if (!chatMsgs) return;
  const history = JSON.parse(localStorage.getItem('chatHistory') || '[]');
  if (history.length === 0) {
    const moodHist = JSON.parse(localStorage.getItem('moodHistory') || '[]');
    let greetingMsg = 'Hei Budi! 👋 Aku Care-Bot, teman curhatmu. Ada yang mau diceritain hari ini?';
    if (moodHist.length > 0) {
      const latestMood = moodHist[0].label.toLowerCase();
      if (latestMood === 'sedih') greetingMsg = 'Hei Budi! 👋 Aku Care-Bot, teman curhatmu. Aku lihat kamu lagi ngerasa sedih hari ini. Mau cerita apa yang lagi terjadi? Nggak ada yang dihakimi di sini. 💙';
      else if (latestMood === 'stres') greetingMsg = 'Hei Budi! 👋 Aku Care-Bot. Aku lihat kamu lagi ngerasa stres banget hari ini. Mau cerita apa yang membebanimu? 💙';
      else if (latestMood === 'marah') greetingMsg = 'Hei Budi! 👋 Aku Care-Bot. Tarik napas pelan-pelan ya... Mau ceritain apa yang bikin kamu marah hari ini? 💙';
      else if (latestMood === 'senang') greetingMsg = 'Hei Budi! 👋 Wah, seneng banget lihat kamu ngerasa bahagia hari ini! 🎉 Ada cerita seru apa nih?';
      else if (latestMood === 'netral') greetingMsg = 'Hei Budi! 👋 Aku Care-Bot. Aku perhatiin suasana hatimu lagi biasa aja hari ini. Ada hal seru yang pengen kamu bahas? 💙';
    }
    appendMsg(greetingMsg, 'bot');
  } else {
    chatMsgs.innerHTML = '';
    history.forEach(item => {
      appendMsgHTML(item.text, item.role, item.time);
    });
  }
}

function appendMsgHTML(text, role, time) {
  const msgs = document.getElementById('chat-msgs');
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.innerHTML = `<div class="bubble">${text}</div><span class="msg-time">${time}</span>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function sendMsg() {
  const inp = document.getElementById('chat-in');
  const msg = inp.value.trim();
  if (!msg) return;
  inp.value = '';
  appendMsg(msg, 'user');
  setTimeout(() => {
    const r = botReplies[replyIdx % botReplies.length];
    replyIdx++;
    appendMsg(r, 'bot');
  }, 900);
}
function sendSug(el) {
  appendMsg(el.textContent, 'user');
  setTimeout(() => {
    const r = botReplies[replyIdx % botReplies.length];
    replyIdx++;
    appendMsg(r, 'bot');
  }, 900);
}
function appendMsg(text, role, providedTime = null) {
  const now = new Date();
  const time = providedTime || (now.getHours() + ':' + String(now.getMinutes()).padStart(2,'0'));
  appendMsgHTML(text, role, time);
  
  if (!currentChat) currentChat = { id: Date.now(), messages: [] };
  currentChat.messages.push({ text, role, time });
  
  const hasUserMsg = currentChat.messages.some(m => m.role === 'user');
  if (hasUserMsg) {
    const sessions = loadSessions();
    const idx = sessions.findIndex(s => s.id === currentChat.id);
    if (idx !== -1) sessions[idx] = currentChat;
    else sessions.push(currentChat);
    localStorage.setItem('chatSessions', JSON.stringify(sessions));
    renderSidebar(); // Update sidebar to show this session if it was new
    updateDashboardStats(); // keep Chat Hari Ini in sync
  }
}
// ── PHQ-9 ──
const phqQs = [
  "Kurang tertarik atau tidak bisa menikmati hal-hal yang biasanya kamu suka",
  "Merasa sedih, murung, atau putus asa",
  "Sulit tidur, sering terbangun, atau tidur terlalu banyak",
  "Merasa kelelahan atau tidak punya energi",
  "Nafsu makan menurun atau justru makan berlebihan",
  "Merasa buruk tentang dirimu sendiri, merasa gagal atau mengecewakan orang-orang",
  "Sulit berkonsentrasi saat melakukan sesuatu",
  "Bergerak atau berbicara sangat lambat, atau sebaliknya gelisah berlebihan",
  "Punya pikiran bahwa lebih baik mati, atau pikiran menyakiti diri sendiri"
];
const phqOpts = [
  { label: 'Tidak pernah', val: 0 },
  { label: 'Beberapa hari', val: 1 },
  { label: 'Lebih dari separuh hari', val: 2 },
  { label: 'Hampir setiap hari', val: 3 }
];
let phqStep = 0, phqAnswers = [];
function renderPhq() {
  document.getElementById('phq-q').textContent = phqQs[phqStep];
  document.getElementById('phq-bar').style.width = ((phqStep + 1) / 9 * 100) + '%';
  document.getElementById('phq-step-label').textContent = `Pertanyaan ${phqStep + 1} dari 9`;
  document.getElementById('phq-back-btn').style.visibility = phqStep > 0 ? 'visible' : 'hidden';
  const opts = document.getElementById('phq-opts');
  opts.innerHTML = '';
  phqOpts.forEach((o, i) => {
    const el = document.createElement('div');
    el.className = 'phq-opt' + (phqAnswers[phqStep] === i ? ' sel' : '');
    el.innerHTML = `<span class="po-text">${o.label}</span><span class="po-badge">${o.val}</span>`;
    el.onclick = () => {
      phqAnswers[phqStep] = i;
      opts.querySelectorAll('.phq-opt').forEach(e => e.classList.remove('sel'));
      el.classList.add('sel');
    };
    opts.appendChild(el);
  });
}
function phqNext() {
  if (phqAnswers[phqStep] === undefined) phqAnswers[phqStep] = 0;
  if (phqStep < 8) { phqStep++; renderPhq(); }
  else { showPhqResult(); }
}
function phqBack() {
  if (phqStep > 0) { phqStep--; renderPhq(); }
}
function showPhqResult() {
  const total = phqAnswers.reduce((a, b) => a + (phqOpts[b] ? phqOpts[b].val : 0), 0);
  const ms = Math.round(total / 27 * 100);
  let label, desc;
  if (ms <= 14) {
    label = 'Mental Stable';
    desc = 'Kondisimu terlihat cukup baik. MIND-GUARD akan terus memantau dan memberikan dukungan ringan setiap hari.';
  } else if (ms <= 52) {
    label = 'Mental At-Risk';
    desc = 'Kamu mungkin sedang merasakan beban yang cukup berat. Sistem akan memantaumu lebih intensif dan Care-Bot siap menemanimu.';
  } else {
    label = 'High Distress';
    desc = 'Kamu sedang menanggung beban yang berat. MIND-GUARD sangat menyarankan kamu untuk berbicara dengan psikolog profesional terdekat.';
  }
  document.getElementById('res-score').textContent = ms;
  document.getElementById('res-label').textContent = label;
  document.getElementById('res-desc').textContent = desc;
  document.getElementById('phq-questions').style.display = 'none';
  document.getElementById('phq-result-screen').style.display = 'block';
  
  // Save to localStorage so it's only done once
  localStorage.setItem('phq9Completed', 'true');
  localStorage.setItem('phq9Score', ms); // store percentage score
  localStorage.setItem('phq9Result', label);

  // Update dashboard with new result
  updateDashboardMentalHealth();
}
function updateDashboardStats() {
  // ── Streak ──
  const streak = parseInt(localStorage.getItem('streak') || '0');
  const streakEl = document.getElementById('stat-streak');
  if (streakEl) streakEl.textContent = streak;

  // ── Tugas Selesai ──
  const todos = JSON.parse(localStorage.getItem('todoHistory') || '[]');
  const total = todos.length;
  const done  = todos.filter(t => t.done).length;
  const tasksEl = document.getElementById('stat-tasks');
  if (tasksEl) tasksEl.textContent = done + '/' + total;

  // ── Chat Hari Ini ──
  // Count sessions whose id (timestamp) falls on today
  const sessions = loadSessions();
  const todayStart = new Date(); todayStart.setHours(0,0,0,0);
  const chatToday = sessions.filter(s => s.id >= todayStart.getTime()).length;
  const chatEl = document.getElementById('stat-chat');
  if (chatEl) chatEl.textContent = chatToday;

  // ── Sidebar user role text ──
  const userRoleEl = document.querySelector('.user-role');
  if (userRoleEl) {
    const result = localStorage.getItem('phq9Result') || 'Mental Stable';
    userRoleEl.textContent = result + ' ✦ Streak ' + streak + ' hari';
  }
}

function updateDateTime() {
  const now = new Date();
  
  // Date format
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const dayName = days[now.getDay()];
  const date = now.getDate();
  const monthName = months[now.getMonth()];
  const year = now.getFullYear();
  
  const dateStr = `${dayName}, ${date} ${monthName} ${year}`;
  const dateEl = document.getElementById('dashboard-date');
  if (dateEl) dateEl.textContent = dateStr;
  
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const shortMonthName = shortMonths[now.getMonth()];
  
  const moodDateEl = document.getElementById('mood-date-display');
  if (moodDateEl) moodDateEl.textContent = `Hari ini · ${dayName}, ${date} ${shortMonthName}`;
  
  const todoDateEl = document.getElementById('todo-date-display');
  if (todoDateEl) todoDateEl.textContent = `${dayName}, ${date} ${shortMonthName} ${year}`;
  
  // Greeting format based on hour
  const hour = now.getHours();
  let greeting = "Selamat pagi,";
  if (hour >= 11 && hour < 15) greeting = "Selamat siang,";
  else if (hour >= 15 && hour < 18) greeting = "Selamat sore,";
  else if (hour >= 18 || hour < 4) greeting = "Selamat malam,";
  
  const greetingEl = document.getElementById('dashboard-greeting');
  if (greetingEl) greetingEl.textContent = greeting;
}

  // Init
  function initApp() {
    updateDateTime();
    
    // Always start a new chat on fresh load, like ChatGPT
    startNewChat();

    // Initialize stats if not present
    if (!localStorage.getItem('streak')) localStorage.setItem('streak', '0');
    if (!localStorage.getItem('todoCompleted')) localStorage.setItem('todoCompleted', '0');
    if (!localStorage.getItem('chatCount')) localStorage.setItem('chatCount', '0');

    renderPhq();
    renderTodos();
    renderMoodHistory();
    updateDashboardStats();
    
    // Auto-login logic
    const storedName = localStorage.getItem('userName');
  if (storedName) {
    document.body.classList.remove('is-auth');
    document.getElementById('screen-auth').classList.remove('active');
    
    updateUIWithUsername(storedName);
    updateDashboardMentalHealth();
    updateDashboardStats();
    
    document.body.classList.remove('is-auth');
    goTo('home');
  } else { 
    // No user stored, ensure icons are created
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  }
}

initApp();

// -- AUTHENTICATION --
function toggleAuthMode(mode) {
  if(mode === 'login') {
    document.getElementById('form-register').style.display = 'none';
    document.getElementById('form-login').style.display = 'block';
  } else {
    document.getElementById('form-login').style.display = 'none';
    document.getElementById('form-register').style.display = 'block';
  }
}

function updateUIWithUsername(name) {
  if (!name) name = "Budi Santoso";
  
  // Update sidebar name
  const sidebarNames = document.querySelectorAll('.user-name');
  sidebarNames.forEach(el => el.textContent = name);
  
  // Update hero greeting name
  const heroNames = document.querySelectorAll('.hero-name-val');
  heroNames.forEach(el => el.textContent = name);
  
  // Update Care-Bot greeting
  const firstMsgBubble = document.getElementById('chat-first-msg-bubble');
  if (firstMsgBubble) {
    const firstName = name.split(' ')[0];
    firstMsgBubble.innerHTML = `Hei ${firstName}! <i data-lucide="smile" style="width:14px; height:14px; stroke: var(--teal); fill: var(--teal-light); display:inline-block; vertical-align:middle;"></i> Aku Care-Bot, teman curhatmu. Aku lihat kamu lagi ngerasa sedih hari ini. Mau cerita apa yang lagi terjadi? Nggak ada yang dihakimi di sini. <i data-lucide="heart" style="width:14px; height:14px; stroke: var(--teal); fill: var(--teal); display:inline-block; vertical-align:middle;"></i>`;
    if (window.lucide) window.lucide.createIcons();
  }
}

function updateDashboardMentalHealth() {
  const score = localStorage.getItem('phq9Score'); // percentage (0-100)
  const result = localStorage.getItem('phq9Result');
  
  if (score && result) {
    const ringScoreEl = document.querySelector('.ring-score');
    if (ringScoreEl) ringScoreEl.textContent = score;
    
    const statusBadgeEl = document.querySelector('.status-badge');
    if (statusBadgeEl) {
      statusBadgeEl.innerHTML = `<span class="status-dot"></span>${result}`;
    }
    
    const heroDescEl = document.querySelector('.hero-desc');
    if (heroDescEl) {
      let desc = "Catat mood pertamamu hari ini! <i data-lucide='heart' style='width:14px; height:14px; stroke: #fff; fill: #fff; vertical-align: middle;'></i>";
      
      if (result === 'Mental Stable') {
        desc = "Kondisimu hari ini terlihat baik. Terus jaga rutinitas positifmu! <i data-lucide='heart' style='width:14px; height:14px; stroke: #fff; fill: #fff; vertical-align: middle;'></i>";
      } else if (result === 'Mental At-Risk') {
        desc = "MIND-GUARD akan memantau kondisimu setiap hari. Jangan ragu untuk bercerita ke Care-Bot! <i data-lucide='shield' style='width:14px; height:14px; stroke: #fff; fill: #fff; vertical-align: middle;'></i>";
      } else if (result === 'High Distress') {
        desc = "Jangan ragu untuk berbicara dengan psikolog profesional terdekat. Kami di sini untukmu. <i data-lucide='heart-handshake' style='width:14px; height:14px; stroke: #fff; fill: #fff; vertical-align: middle;'></i>";
      }
      
      heroDescEl.innerHTML = desc;
    }
    if (window.lucide) window.lucide.createIcons();
  }
}

function login(isRegister = false) {
  const regForm = document.getElementById('form-register');
  let name = "";

  if (isRegister) {
    // Register Mode
    const regNameInp = document.getElementById('reg-name');
    if (regNameInp && regNameInp.value.trim()) {
      name = regNameInp.value.trim();
    }
  } else {
    // Login Mode
    const loginUserInp = document.getElementById('login-username');
    if (loginUserInp && loginUserInp.value.trim()) {
      const val = loginUserInp.value.trim();
      if (val.includes('@')) {
        const parts = val.split('@')[0];
        name = parts.charAt(0).toUpperCase() + parts.slice(1);
      } else {
        name = val;
      }
    }
  }

  if (!name) {
    name = "Budi Santoso";
  }

  // Reset atau isi data sesuai mode
  if (isRegister) {
    // Registrasi baru → semua data kosong
    localStorage.removeItem('phq9Completed');
    localStorage.removeItem('phq9Score');
    localStorage.removeItem('phq9Result');
    localStorage.removeItem('moodHistory');
    localStorage.removeItem('todoHistory');
    localStorage.removeItem('chatSessions');
    localStorage.removeItem('streak');
    
    // Segera render UI ke state kosong
    renderTodos();
    renderMoodHistory();
    updateDashboardStats();
  } else {
    // Login → selalu isi ulang data demo agar penuh seperti sedia kala (streak, chat, dll)
    const demoTodos = [
      { text: 'Olahraga pagi 30 menit', category: 'Olahraga', done: true,  id: Date.now() - 5000 },
      { text: 'Baca buku 20 halaman',   category: 'Belajar',   done: false, id: Date.now() - 4000 },
      { text: 'Minum air 8 gelas',      category: 'Kesehatan', done: true,  id: Date.now() - 3000 },
      { text: 'Meditasi 10 menit',      category: 'Self Care', done: false, id: Date.now() - 2000 },
    ];
    localStorage.setItem('todoHistory', JSON.stringify(demoTodos));
    
    const demoMood = [
      { label: 'Senang', icon: 'laugh',  colorClass: 'happy',   note: 'Hari yang menyenangkan!', date: 'Selasa, 27 Mei 2026', time: '09:00' },
      { label: 'Netral', icon: 'meh',    colorClass: 'neutral', note: '',                         date: 'Senin, 26 Mei 2026',   time: '08:30' },
    ];
    localStorage.setItem('moodHistory', JSON.stringify(demoMood));
    
    localStorage.setItem('streak', '3');
    
    localStorage.setItem('phq9Completed', 'true');
    localStorage.setItem('phq9Score', '20');
    localStorage.setItem('phq9Result', 'Mental Stable');
    
    const now = Date.now();
    const demoChatSessions = [
      {
        id: now - 86400000,
        messages: [
          { role: 'bot',  text: 'Halo! Ada yang mau kamu ceritain hari ini? Aku siap mendengarkan. 💙', time: '08:00' },
          { role: 'user', text: 'Aku lagi ngerasa stres banget sama tugas kuliah',                       time: '08:02' },
          { role: 'bot',  text: 'Aku denger kamu. Boleh cerita lebih? Aku di sini untuk mendengarkan semua perasaanmu, tidak ada yang terlalu besar atau kecil untuk dibagikan. 🌱', time: '08:02' },
          { role: 'user', text: 'Deadlinenya numpuk semua, aku gabisa tidur',                            time: '08:04' },
          { role: 'bot',  text: 'Makasih udah mau berbagi. Rasanya pasti berat banget ya. Gimana perasaanmu sekarang? 🤍', time: '08:04' },
        ]
      },
      {
        id: now - 172800000,
        messages: [
          { role: 'bot',  text: 'Halo! Ada yang mau kamu ceritain hari ini? Aku siap mendengarkan. 💙', time: '20:15' },
          { role: 'user', text: 'Hari ini aku merasa lebih baik dari kemarin',                           time: '20:16' },
          { role: 'bot',  text: 'Wah, aku seneng denger itu! Kamu nggak sendirian. Aku di sini selalu siap mendengar. 🌼', time: '20:16' },
        ]
      }
    ];
    localStorage.setItem('chatSessions', JSON.stringify(demoChatSessions));
  }

  // Save name to localStorage
  localStorage.setItem('userName', name);

  // Update UI elements
  updateUIWithUsername(name);
  updateDashboardMentalHealth();

  if (isRegister) {
    // Hanya untuk registrasi baru → tampilkan PHQ-9
    document.body.classList.add('is-auth');
    phqStep = 0;
    phqAnswers = [];
    renderPhq();
    document.getElementById('phq-result-screen').style.display = 'none';
    document.getElementById('phq-questions').style.display = 'block';
    goTo('phq');
  } else {
    // Login biasa → langsung ke dashboard
    document.body.classList.remove('is-auth');
    renderTodos();
    renderMoodHistory();
    updateDashboardStats();
    goTo('home');
  }
}

function finishPhq() {
  document.body.classList.remove('is-auth');
  updateDashboardMentalHealth();
  renderTodos();
  renderMoodHistory();
  updateDashboardStats();
  goTo('home');
}

function logout() {
  const confirmLogout = confirm("Apakah Anda yakin ingin keluar dari MindGuard?");
  if (!confirmLogout) {
    return; // Cancel logout
  }

  localStorage.removeItem('userName');
  localStorage.removeItem('phq9Completed');
  localStorage.removeItem('phq9Score');
  localStorage.removeItem('phq9Result');
  localStorage.removeItem('moodHistory');
  localStorage.removeItem('todoHistory');
  localStorage.removeItem('chatSessions');
  localStorage.removeItem('chatHistory');
  localStorage.removeItem('streak');
  
  phqStep = 0;
  phqAnswers = [];
  currentChat = null;
  
  const chatMsgs = document.getElementById('chat-msgs');
  if (chatMsgs) chatMsgs.innerHTML = '';
  
  // Clear inputs
  const inputs = document.querySelectorAll('.auth-input');
  inputs.forEach(i => i.value = '');
  
  document.body.classList.add('is-auth');
  document.getElementById('screen-auth').classList.add('active');
  
  // Hide other screens
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-auth').classList.add('active');
}
