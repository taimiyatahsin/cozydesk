'use strict';
const $ = (s) => document.querySelector(s);
const KEY = 'cozydesk.v1';
const def = { xp: 0, tasks: [], notes: [], pomos: 0, mode: { sleepy: false, focus: false, quiet: false, privacy: false } };
const safeId = (value, fallback) => /^[a-zA-Z0-9_-]{1,80}$/.test(String(value || '')) ? String(value) : fallback;
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const tasks = Array.isArray(raw.tasks) ? raw.tasks : [];
    const notes = Array.isArray(raw.notes) ? raw.notes : [];
    return {
      ...def, ...raw,
      xp: Number.isFinite(+raw.xp) ? Math.min(1000000000, Math.max(0, +raw.xp)) : 0,
      pomos: Number.isFinite(+raw.pomos) ? Math.min(10000000, Math.max(0, Math.floor(+raw.pomos))) : 0,
      tasks: (() => {
        const seen = new Set();
        return tasks.filter(t => t && typeof t.text === 'string').slice(0, 10000).map((t, i) => {
          let id = safeId(t.id, 'task-' + i);
          if (seen.has(id)) id = 'task-' + i;
          while (seen.has(id)) id += '-copy';
          seen.add(id);
          return {
            id, text: t.text.slice(0, 180),
            prio: ['high','med','low'].includes(t.prio) ? t.prio : 'med',
            due: typeof t.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.due) ? t.due : '',
            done: !!t.done
          };
        });
      })(),
      notes: (() => {
        const seen = new Set();
        return notes.filter(n => n && typeof n.text === 'string').slice(0, 10000).map((n, i) => {
          let id = safeId(n.id, 'note-' + i);
          if (seen.has(id)) id = 'note-' + i;
          while (seen.has(id)) id += '-copy';
          seen.add(id);
          return {
            id, text: n.text.slice(0, 3000), pin: !!n.pin,
            at: Number.isFinite(+n.at) ? Math.max(0, Math.min(Date.now() + 86400000, +n.at)) : Date.now()
          };
        });
      })(),
      mode: Object.fromEntries(Object.keys(def.mode).map(key => [key, !!(raw.mode && typeof raw.mode === 'object' && !Array.isArray(raw.mode) && raw.mode[key])]))
    };
  } catch (_) {
    return { ...def, tasks: [], notes: [], mode: { ...def.mode } };
  }
}
let S = loadState();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (err) { console.warn('CozyDesk could not save local data:', err); }
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Bunny ---------- */
const MOODS = {
  happy: ['M190 278 Q179 290 167 281 M190 278 Q201 290 213 281', 1],
  neutral: ['M178 283 Q190 286 202 283', 1],
  sleepy: ['M178 284 Q190 288 202 284', 0.38],
  excited: ['M176 280 Q190 304 204 280 Q190 310 176 280Z', 1.12, '#f49ab8'],
  sad: ['M176 288 Q190 276 204 288', 0.9],
  surprised: ['M183 280 Q190 276 197 280 Q197 296 190 296 Q183 296 183 280Z', 1.1, '#f49ab8'],
  bored: ['M178 284 L202 284', 0.72],
  playful: ['M177 281 Q190 300 203 281 Q190 306 177 281Z', 1, '#f49ab8'],
  focused: ['M180 284 L200 284', 0.82],
  curious: ['M178 286 Q190 279 202 286', 1.08],
  confused: ['M177 286 Q185 278 191 286 T204 283', 1]
};
function mood(m) {
  const map = { sleepy: 'sleep', sleep: 'sleep', focused: 'focus', focus: 'focus', shy: 'shy', surprised: 'surprised', excited: 'surprised', curious: 'surprised', happy: 'happy', playful: 'happy', neutral: 'happy', sad: 'shy', bored: 'focus', confused: 'surprised' };
  const state = map[m] || 'happy';
  const bunny = $('#bunnyStage');
  if (bunny) bunny.dataset.mood = state;
  document.body.dataset.bunnyMood = state;
  document.querySelectorAll('.home-mood-btn').forEach((btn) => {
    const active = btn.dataset.bunnyMood === state;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const status = $('#bunnyMoodStatus');
  if (status) status.textContent = ({ happy: 'Your bunny is happily cheering you on! ✨', focus: 'Locked in and focusing right beside you! 🎯', sleep: 'Shh… your bunny is taking a cozy nap. 💤', shy: 'Aww, you made your bunny blush! 🌸', surprised: 'Ooh! Something exciting just caught their eye! ✨' })[state];
}
document.querySelectorAll('.home-mood-btn').forEach((btn) => btn.addEventListener('click', () => mood(btn.dataset.bunnyMood)));
function bounce() {
  const b = $('#bunny'); b.classList.remove('bounce'); void b.getBoundingClientRect(); b.classList.add('bounce');
}

/* ---------- Speech (random + cooldown) ---------- */
const LINES = {
  idle: ['Hey… are you still there? 👀', "Let's get something done today. ✨", "I'm bored. Game?", 'Did somebody say snacks?', 'You have been busy. Water break? 💧'],
  poke: ['Hehe, that tickles!', 'Boop! 🌷', 'Hi hi hi!', 'Yes? I was napping… almost.'],
  task: ['YESSS! Another one done! 🎉', 'Task crushed! ✨', 'Look at you go!'],
  timer: ['We did it! Take a tiny break. 🌷', 'Focus session complete! 🌷'],
  note: ['Got it! I will keep that safe. 🤫', 'Saved, locally on your PC.'],
  sleep: ["I'm sleepy…", 'Five more minutes? 🥺', 'Good night… 😴'],
  ignored: ["Wow. I'm invisible now? 😭"]
};
let lastSay = 0, lastAct = Date.now(), hideT;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function say(kind, force) {
  const quiet = S.mode.quiet || S.mode.sleepy || S.mode.privacy || S.mode.focus;
  if (quiet || (!force && Date.now() - lastSay < 60000)) return;
  lastSay = Date.now();
  const b = $('#bubble'); b.textContent = pick(LINES[kind]); b.classList.add('show');
  clearTimeout(hideT); hideT = setTimeout(() => b.classList.remove('show'), 4500);
}
// One low-frequency check (every 45s) instead of constant polling.
setInterval(() => {
  if (document.hidden || S.mode.sleepy || $('#bunnyStage')?.dataset.mood === 'sleep') return;
  const idle = Date.now() - lastAct;
  if (idle > 600000) { mood('sad'); say('ignored'); }
  else if (Math.random() < 0.5) { mood(pick(['happy', 'curious', 'playful', 'bored'])); say('idle'); }
}, 45000);
document.addEventListener('pointerdown', () => (lastAct = Date.now()));
function floatBunnyHeart(event) {
  const stage = $('#bunnyStage');
  if (!stage) return;
  const rect = stage.getBoundingClientRect();
  const heart = document.createElement('span');
  heart.className = 'bunny-floating-heart';
  heart.setAttribute('aria-hidden', 'true');
  heart.textContent = pick(['💖', '🌸', '✨', '💕']);
  const x = Number.isFinite(event.clientX) ? event.clientX - rect.left : rect.width / 2;
  const y = Number.isFinite(event.clientY) ? event.clientY - rect.top : rect.height / 2;
  heart.style.left = Math.max(8, Math.min(rect.width - 28, x - 8)) + 'px';
  heart.style.top = Math.max(8, Math.min(rect.height - 30, y - 8)) + 'px';
  stage.appendChild(heart);
  heart.addEventListener('animationend', () => heart.remove(), { once: true });
  setTimeout(() => heart.remove(), 1300);
}
function petBunny(event) {
  floatBunnyHeart(event);
  mood('excited');
  bounce();
  addXP(2, 'Your bunny hopped with joy! +2 Cozy XP 💖');
  setTimeout(applyMood, 2500);
}
$('#bunny').addEventListener('click', petBunny);
$('#bunny').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    petBunny({ clientX: NaN, clientY: NaN });
  }
});

/* ---------- XP ---------- */
const lvlOf = (xp) => { let l = 1, need = 100; while (xp >= need) { xp -= need; l++; need = l * 100; } return { l, cur: xp, need }; };
function addXP(n, message = '') {
  S.xp += n;
  save();
  renderStats();
  const stage = $('#bunnyStage');
  if (stage) {
    const toast = document.createElement('span');
    toast.className = 'cozy-xp-pop';
    toast.textContent = '+' + n + ' XP';
    toast.setAttribute('aria-hidden', 'true');
    stage.appendChild(toast);
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    setTimeout(() => toast.remove(), 1800);
  }
  if (message) {
    const bubble = $('#bubble');
    bubble.textContent = message;
    bubble.classList.add('show');
    clearTimeout(hideT);
    hideT = setTimeout(() => bubble.classList.remove('show'), 4200);
  }
}
function renderStats() {
  const { l, cur, need } = lvlOf(S.xp);
  $('#lvl').textContent = 'Lv ' + l; $('#xpTxt').textContent = `${cur}/${need}`; $('#xpFill').style.width = (cur / need) * 100 + '%';
  const open = S.tasks.filter((t) => !t.done).length;
  $('#homeSummary').innerHTML = [
    ['Tasks', open, 'open'],
    ['Notes', S.notes.length, 'saved'],
    ['Focus', S.pomos, 'sessions']
  ].map(([label, value, unit]) => '<div class="home-stat"><span class="home-stat-label">' + label + '</span><strong>' + value + '</strong><span class="home-stat-unit">' + unit + '</span></div>').join('');
}

/* ---------- Modes ---------- */
function applyMood() { mood(S.mode.sleepy ? 'sleepy' : S.mode.focus ? 'focused' : 'happy'); }
function applyModes() {
  const m = S.mode;
  document.body.classList.toggle('sleepy', m.sleepy); document.body.classList.toggle('focus', m.focus);
  document.body.classList.toggle('quiet', m.quiet); document.body.classList.toggle('private', m.privacy);
  $('#btnSleep').classList.toggle('on', m.sleepy); $('#btnFocus').classList.toggle('on', m.focus);
  $('#btnQuiet').classList.toggle('on', m.quiet); $('#btnPrivacy').classList.toggle('on', m.privacy);
  $('#btnSleep').textContent = m.sleepy ? 'Wake up' : 'Sleepy';
  applyMood(); save();
}
const toggle = (k, line) => () => { S.mode[k] = !S.mode[k]; applyModes(); if (S.mode[k] && line) { $('#bubble').textContent = line; $('#bubble').classList.add('show'); setTimeout(() => $('#bubble').classList.remove('show'), 3500); } };
$('#btnSleep').onclick = toggle('sleepy', "I'm sleepy… good night… 😴");
$('#btnFocus').onclick = toggle('focus', "Focus mode ON. I'll stay quiet. 🤫");
$('#btnQuiet').onclick = toggle('quiet', 'Quiet mode ON. 🤍');
$('#btnPrivacy').onclick = toggle('privacy', 'Privacy mode ON. 🔒');

/* ---------- Tabs ---------- */
document.querySelectorAll('nav [data-tab]').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('nav [data-tab]').forEach((x) => x.classList.toggle('active', x === b));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + b.dataset.tab));
}));

/* ---------- Tasks ---------- */
function renderTasks() {
  const order = { high: 0, med: 1, low: 2 };
  const list = [...S.tasks].sort((a, b) => a.done - b.done || order[a.prio] - order[b.prio]);
  $('#taskList').innerHTML = list.map((t) => `<li class="p-${t.prio} ${t.done ? 'done' : ''}" data-id="${t.id}">
    <input type="checkbox" ${t.done ? 'checked' : ''}><span class="grow">${esc(t.text)} ${t.due ? `<small class="muted">· ${t.due}</small>` : ''}</span><button class="del">✕</button></li>`).join('');
  renderStats();
}
$('#addTask').onclick = () => {
  const text = $('#taskText').value.trim(); if (!text) return;
  S.tasks.push({ id: uid(), text, prio: $('#taskPrio').value, due: $('#taskDue').value, done: false });
  $('#taskText').value = ''; save(); renderTasks();
};
$('#taskList').onclick = (e) => {
  const li = e.target.closest('li'); if (!li) return;
  const t = S.tasks.find((x) => x.id === li.dataset.id);
  if (e.target.classList.contains('del')) S.tasks = S.tasks.filter((x) => x !== t);
  else if (e.target.type === 'checkbox') {
    t.done = e.target.checked;
    if (t.done) { addXP(20, 'Task complete! You earned +20 Cozy XP! 🎉'); mood('excited'); bounce(); setTimeout(applyMood, 3000); }
  }
  save(); renderTasks();
};

/* ---------- Notes ---------- */
function renderNotes() {
  const q = $('#noteSearch').value.toLowerCase();
  const list = S.notes.filter((n) => n.text.toLowerCase().includes(q)).sort((a, b) => b.pin - a.pin || b.at - a.at);
  $('#noteList').innerHTML = list.map((n) => `<li data-id="${n.id}"><span class="grow">${n.pin ? '📌 ' : ''}${esc(n.text)}</span><button class="pin">Pin</button><button class="del">✕</button></li>`).join('');
  renderStats();
}
try { $('#noteText').value = localStorage.getItem('cozydesk.draft') || ''; } catch (err) { $('#noteText').value = ''; console.warn('CozyDesk draft is unavailable:', err); }
$('#noteText').oninput = (e) => { try { localStorage.setItem('cozydesk.draft', e.target.value); } catch (err) { console.warn('CozyDesk draft could not be saved:', err); } }; // auto-save draft
$('#noteSearch').oninput = renderNotes;
$('#addNote').onclick = () => {
  const text = $('#noteText').value.trim(); if (!text) return;
  S.notes.push({ id: uid(), text, pin: false, at: Date.now() });
  $('#noteText').value = ''; try { localStorage.removeItem('cozydesk.draft'); } catch (err) { console.warn('CozyDesk draft could not be cleared:', err); } save(); renderNotes(); say('note', true);
};
$('#noteList').onclick = (e) => {
  const li = e.target.closest('li'); if (!li) return;
  const n = S.notes.find((x) => x.id === li.dataset.id);
  if (e.target.classList.contains('del')) S.notes = S.notes.filter((x) => x !== n);
  if (e.target.classList.contains('pin')) n.pin = !n.pin;
  save(); renderNotes();
};

/* ---------- Timer (interval only runs while active) ---------- */
let secs = 1500, total = 1500, tick = null, timerEndAt = 0, isFocus = true;
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
function setTimer(min, focus) {
  stop(); secs = total = min * 60; isFocus = focus;
  $('#clock').textContent = fmt(secs); $('#tStart').textContent = 'Start';
}
function stop() { clearInterval(tick); tick = null; timerEndAt = 0; }
function done() {
  stop(); $('#tStart').textContent = 'Start';
  const msg = isFocus ? 'Focus session complete! 🌷' : 'Break is over. Ready?';
  if (isFocus) { S.pomos++; addXP(50, 'Focus session complete! +50 Cozy XP! 🌷'); save(); }
  mood('excited'); bounce(); setTimeout(applyMood, 4000); renderStats();
  $('#pomoCount').textContent = `Focus sessions completed: ${S.pomos}`;
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification('CozyDesk', { body: msg, silent: true }); } catch (_) {}
  }
  secs = 0; $('#clock').textContent = fmt(secs); $('#tStart').textContent = 'Start again';
}
$('#tStart').onclick = () => {
  if (tick) {
    secs = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
    stop(); $('#clock').textContent = fmt(secs); $('#tStart').textContent = 'Resume';
    return;
  }
  if (secs <= 0) secs = total;
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
  timerEndAt = Date.now() + secs * 1000;
  $('#tStart').textContent = 'Pause';
  tick = setInterval(() => {
    secs = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
    $('#clock').textContent = fmt(secs);
    if (secs <= 0) done();
  }, 1000);
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !tick) return;
  secs = Math.max(0, Math.ceil((timerEndAt - Date.now()) / 1000));
  $('#clock').textContent = fmt(secs);
  if (secs <= 0) done();
});
$('#tFocus').onclick = () => setTimer(25, true);
$('#tBreak').onclick = () => setTimer(5, false);
$('#tReset').onclick = () => setTimer(total / 60, isFocus);
$('#taskText').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#addTask').click(); });
$('#noteText').addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') $('#addNote').click(); });

/* ---------- Windows helper ---------- */
document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => window.cozy && window.cozy.systemAction(b.dataset.act)));
/* ---------- Local backup / restore ---------- */
const backupStatus = (message) => { const el = $('#backupStatus'); if (el) el.textContent = message; };
$('#exportBackup').onclick = () => {
  try {
    const payload = {
      app: 'CozyDesk',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: S,
      draft: localStorage.getItem('cozydesk.draft') || ''
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cozydesk-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    backupStatus('Backup downloaded. Keep the file somewhere safe. ✨');
  } catch (err) {
    console.warn('CozyDesk backup export failed:', err);
    backupStatus('Could not create the backup. Please try again.');
  }
};
$('#importBackup').onclick = () => $('#backupFile').click();
$('#backupFile').onchange = async (event) => {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { backupStatus('That backup is too large (5 MB maximum).'); return; }
  try {
    const backup = JSON.parse(await file.text());
    const data = backup && backup.data;
    const invalidExtensions = ['ext','ext2','ext3'].some(key => data && data[key] !== undefined && (!data[key] || typeof data[key] !== 'object' || Array.isArray(data[key])));
    const invalidMode = data && data.mode !== undefined && (!data.mode || typeof data.mode !== 'object' || Array.isArray(data.mode));
    if (backup.app !== 'CozyDesk' || backup.version !== 1 || !data ||
        typeof data !== 'object' || Array.isArray(data) ||
        (data.tasks !== undefined && !Array.isArray(data.tasks)) ||
        (data.notes !== undefined && !Array.isArray(data.notes)) || invalidExtensions || invalidMode) {
      throw new Error('Unsupported backup format');
    }
    if (!confirm('Restore this CozyDesk backup? Current data on this device will be replaced.')) return;
    localStorage.setItem(KEY, JSON.stringify(data));
    localStorage.setItem('cozydesk.draft', typeof backup.draft === 'string' ? backup.draft : '');
    backupStatus('Backup restored. Reloading CozyDesk…');
    location.reload();
  } catch (err) {
    console.warn('CozyDesk backup import failed:', err);
    backupStatus('This file is not a valid CozyDesk backup.');
  }
};

$('#resetAll').onclick = () => {
  if (confirm('Delete all CozyDesk data saved by this app on this device?')) {
    localStorage.removeItem(KEY);
    localStorage.removeItem('cozydesk.draft');
    location.reload();
  }
};

/* ---------- Init ---------- */
$('#pomoCount').textContent = `Focus sessions completed: ${S.pomos}`;
renderTasks(); renderNotes(); applyModes();
