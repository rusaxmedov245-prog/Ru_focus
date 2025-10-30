// RU FOCUS v2.2 — compact UI, due dates, drawer nav, analytics, floating add

const screens = {
  today: document.getElementById('screen-today'),
  tasks: document.getElementById('screen-tasks'),
  finance: document.getElementById('screen-finance'),
  habits: document.getElementById('screen-habits'),
  analytics: document.getElementById('screen-analytics'),
};

const sideNav = document.querySelectorAll('.menu-item');
const links = document.querySelectorAll('[data-route]');
const sidebar = document.querySelector('[data-role="sidebar"]');
const scrim = document.querySelector('[data-role="scrim"]');
const swipeZone = document.querySelector('[data-role="swipezone"]');

function isMobile(){ return window.matchMedia('(max-width: 1023px)').matches; }
function openDrawer(){ if (isMobile()){ sidebar.classList.add('open'); scrim.classList.add('show'); } }
function closeDrawer(){ sidebar.classList.remove('open'); scrim.classList.remove('show'); }

function activate(route) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[route].classList.add('active');

  sideNav.forEach(el => el.classList.remove('active'));
  document.querySelectorAll(`[data-route="${route}"]`).forEach(el => el.classList.add('active'));

  localStorage.setItem('ru_focus_last_route', route);
  if (isMobile()) closeDrawer();
}
links.forEach(el => el.addEventListener('click', (e) => {
  const r = el.getAttribute('data-route');
  if (r) { e.preventDefault(); activate(r); }
}));
sideNav.forEach(el => el.addEventListener('click', () => activate(el.getAttribute('data-route'))));

// initial route
activate(localStorage.getItem('ru_focus_last_route') || 'today');

// Edge swipe
let startX = 0, currentX = 0, touching = false;
const THRESH = 40;
swipeZone.addEventListener('touchstart', (e) => { touching = true; startX = e.touches[0].clientX; currentX = startX; });
swipeZone.addEventListener('touchmove', (e) => { if (!touching) return; currentX = e.touches[0].clientX; if (currentX - startX > THRESH) { openDrawer(); touching = false; } });
swipeZone.addEventListener('touchend', () => touching = false);
scrim.addEventListener('click', closeDrawer);
sidebar.addEventListener('touchstart', (e)=> { startX = e.touches[0].clientX; touching = true; });
sidebar.addEventListener('touchmove', (e)=> { if (!touching) return; currentX = e.touches[0].clientX; if (startX - currentX > THRESH) { closeDrawer(); touching = false; }});
sidebar.addEventListener('touchend', ()=> touching = false);

// ---------- Tasks ----------
const TASKS_KEY = 'ru_focus_tasks';
const taskInput = document.getElementById('taskInput');
const taskDueInput = document.getElementById('taskDueInput');
const taskList = document.getElementById('taskList');
const fabAddTask = document.getElementById('fabAddTask');

function getTasks() { return JSON.parse(localStorage.getItem(TASKS_KEY) || '[]'); }
function setTasks(arr){ localStorage.setItem(TASKS_KEY, JSON.stringify(arr)); renderTasks(); updateAnalytics(); }

function isOverdue(d, done){
  if (!d) return false;
  try { const today = new Date().toISOString().slice(0,10); return (!done && d < today); } catch { return false; }
}

function renderTasks(filter='all'){
  const tasks = getTasks();
  const today = new Date().toISOString().slice(0,10);
  const filtered = tasks.filter(t => {
    if (filter === 'today') return (t.dueDate || today) === today;
    if (filter === 'open') return !t.done;
    if (filter === 'overdue') return isOverdue(t.dueDate, t.done);
    return true;
  });
  taskList.innerHTML = '';
  filtered.forEach(t => {
    const li = document.createElement('li');

    const chk = document.createElement('input');
    chk.type = 'checkbox'; chk.checked = !!t.done; chk.className='chk';
    chk.addEventListener('change', () => { t.done = chk.checked; setTasks(tasks); });

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = t.title;

    const meta = document.createElement('div');
    meta.className = 'meta';
    const b = document.createElement('span');
    b.className = 'badge ' + (isOverdue(t.dueDate, t.done) ? 'overdue' : 'due');
    b.textContent = t.dueDate ? (isOverdue(t.dueDate, t.done) ? `Просрочено: ${t.dueDate}` : `Дедлайн: ${t.dueDate}`) : 'Без срока';
    meta.appendChild(b);

    const actions = document.createElement('div');
    actions.className = 'actions';
    const del = document.createElement('button'); del.className='btn ghost'; del.textContent='Удалить';
    del.addEventListener('click', () => setTasks(tasks.filter(x => x.id !== t.id)));
    actions.appendChild(del);

    li.append(chk, title, meta, actions);
    taskList.appendChild(li);
  });
}

taskInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && taskInput.value.trim()) {
    const tasks = getTasks();
    const due = taskDueInput.value || new Date().toISOString().slice(0,10);
    tasks.unshift({ id: 't' + Date.now(), title: taskInput.value.trim(), done: false, dueDate: due });
    setTasks(tasks);
    taskInput.value='';
  }
});

fabAddTask?.addEventListener('click', () => {
  taskInput?.scrollIntoView({ behavior: 'smooth', block: 'center'});
  taskInput?.focus();
});

document.querySelectorAll('[data-filter]').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    renderTasks(chip.getAttribute('data-filter'));
  });
});

renderTasks();

// ---------- Finance ----------
const TXN_KEY = 'ru_focus_txn';
const amountInput = document.getElementById('amountInput');
const typeInput = document.getElementById('typeInput');
const catInput = document.getElementById('catInput');
const addTxnBtn = document.getElementById('addTxn');
const txnList = document.getElementById('txnList');
const balanceValue = document.getElementById('balanceValue');

function getTxns(){ return JSON.parse(localStorage.getItem(TXN_KEY) || '[]'); }
function setTxns(arr){ localStorage.setItem(TXN_KEY, JSON.stringify(arr)); renderTxns(); updateAnalytics(); }

function renderTxns(){
  const txns = getTxns(); txnList.innerHTML = ''; let bal = 0;
  txns.forEach(x => {
    bal += x.type === 'income' ? x.amount : -x.amount;
    const li = document.createElement('li');
    const t = document.createElement('div'); t.className='title';
    t.textContent = `${x.type === 'income' ? '+' : '-'}${x.amount} • ${x.category} • ${x.date}`;
    const del = document.createElement('button'); del.className='btn ghost'; del.textContent='Удалить';
    del.addEventListener('click', () => setTxns(txns.filter(y => y.id !== x.id)));
    li.append(t, del); txnList.appendChild(li);
  });
  balanceValue.textContent = `${bal} ₽`;
}
renderTxns();

addTxnBtn?.addEventListener('click', () => {
  const amount = parseFloat(amountInput.value || '0'); if (!amount) return;
  const type = typeInput.value; const cat = catInput.value.trim() || (type==='income'?'доход':'прочее');
  const date = new Date().toISOString().slice(0,10); const txns = getTxns();
  txns.unshift({ id: 'f' + Date.now(), type, amount, category: cat, date }); setTxns(txns);
  amountInput.value=''; catInput.value='';
});

// ---------- Habits ----------
const HABITS_KEY = 'ru_focus_habits';
const habitInput = document.getElementById('habitInput');
const habitDueInput = document.getElementById('habitDueInput');
const habitList = document.getElementById('habitList');

function getHabits(){ return JSON.parse(localStorage.getItem(HABITS_KEY) || '[]'); }
function setHabits(arr){ localStorage.setItem(HABITS_KEY, JSON.stringify(arr)); renderHabits(); updateAnalytics(); }

function renderHabits(){
  const habits = getHabits(); habitList.innerHTML = ''; const today = new Date().toISOString().slice(0,10);
  habits.forEach(h => {
    const li = document.createElement('li');

    const title = document.createElement('div'); title.className='title'; title.textContent = h.title;

    const meta = document.createElement('div'); meta.className='meta';
    const bd = document.createElement('span'); bd.className = 'badge ' + (h.dueDate && h.dueDate < today ? 'overdue' : 'due');
    bd.textContent = h.dueDate ? (h.dueDate < today ? `Просрочено: ${h.dueDate}` : `Срок: ${h.dueDate}`) : 'Без срока';
    meta.appendChild(bd);

    const done = document.createElement('button'); done.className='btn done'; 
    const isDoneToday = (h.progress||[]).includes(today);
    done.textContent = isDoneToday ? 'Готово ✓' : 'Сделано';
    done.addEventListener('click', () => {
      h.progress = h.progress || [];
      if (!isDoneToday) h.progress.push(today);
      setHabits(habits);
    });

    const del = document.createElement('button'); del.className='btn ghost del'; del.textContent='Удалить';
    del.addEventListener('click', () => setHabits(habits.filter(x => x.id !== h.id)));

    li.append(title, meta, done, del); habitList.appendChild(li);
  });
}
renderHabits();

document.getElementById('addHabit')?.addEventListener('click', () => {
  if (!habitInput.value.trim()) return;
  const habits = getHabits();
  habits.unshift({ id: 'h' + Date.now(), title: habitInput.value.trim(), dueDate: habitDueInput.value || '', progress: [] });
  setHabits(habits); habitInput.value=''; habitDueInput.value='';
});

// ---------- Analytics ----------
function updateAnalytics(){
  const tasks = getTasks();
  const today = new Date();
  const dayStr = (d)=> d.toISOString().slice(0,10);
  const last7 = [...Array(7)].map((_,i)=>{ const d=new Date(today); d.setDate(d.getDate()-i); return dayStr(d); }).reverse();
  let doneCount = 0, totalCount = 0, overdueCount = 0;
  tasks.forEach(t => {
    if (last7.includes(t.dueDate)) totalCount++;
    if (t.done && last7.includes(t.dueDate)) doneCount++;
    if (!t.done && t.dueDate && t.dueDate < dayStr(today)) overdueCount++;
  });
  document.getElementById('tasksStats').textContent = `За 7 дней: ${doneCount}/${totalCount} выполнено • Просрочено: ${overdueCount}`;

  const habits = getHabits();
  const todayStr = dayStr(today);
  const doneHabits = habits.filter(h => (h.progress||[]).includes(todayStr)).length;
  const percent = habits.length ? Math.round(doneHabits / habits.length * 100) : 0;
  document.getElementById('habitsStats').textContent = `Сегодня: ${doneHabits}/${habits.length} (${percent}%)`;

  const txns = getTxns();
  let balance = 0;
  txns.filter(x => last7.includes(x.date)).forEach(x => { balance += x.type === 'income' ? x.amount : -x.amount; });
  document.getElementById('financeStats').textContent = `Баланс за 7 дней: ${balance} ₽`;
}
updateAnalytics();

// PWA install
const installBtn = document.getElementById('installBtn');
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; installBtn.hidden = false; });
installBtn?.addEventListener('click', async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; installBtn.hidden = true; });
