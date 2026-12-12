// Display Today's Date
const dateOptions = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
document.getElementById('currentDateDisplay').textContent = new Date().toLocaleDateString('en-US', dateOptions);

// State Management
let transactions = JSON.parse(localStorage.getItem('daily_transactions')) || [];
let tasks = JSON.parse(localStorage.getItem('daily_tasks')) || [];
let chartMode = 'expense';
let financeChart = null;
let activeReminderTaskId = null;

// Separate Categories for Expenses & Income
const categoriesByType = {
  expense: [
    { value: 'කෑම බීම (Food)', label: '🍔 කෑම බීම (Food)' },
    { value: 'ගමන් (Transport)', label: '🚌 ගමන් (Transport)' },
    { value: 'බිල්පත් (Bills)', label: '💡 බිල්පත් (Bills)' },
    { value: 'Shopping', label: '🛍️ Shopping' },
    { value: 'අධ්‍යාපන (Education)', label: '📚 අධ්‍යාපන (Education)' },
    { value: 'සෞඛ්‍ය (Health)', label: '💊 සෞඛ්‍ය (Health)' },
    { value: 'වෙනත් වියදම් (Other)', label: '📦 වෙනත් (Other)' }
  ],
  income: [
    { value: 'වැටුප් (Salary)', label: '💼 වැටුප් (Salary)' },
    { value: 'ව්‍යාපාර (Business)', label: '📈 ව්‍යාපාර (Business)' },
    { value: 'අමතර ආදායම් (Freelance)', label: '💻 අමතර ආදායම් (Freelance)' },
    { value: 'තෑගි / වෙනත් (Gift/Other)', label: '🎁 වෙනත් ආදායම් (Other)' }
  ]
};

function updateCategoryOptions() {
  const type = document.getElementById('txType').value;
  const catSelect = document.getElementById('txCategory');
  catSelect.innerHTML = '';

  categoriesByType[type].forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.value;
    opt.textContent = cat.label;
    catSelect.appendChild(opt);
  });
}

// -------------------- THEME LOGIC --------------------
let currentTheme = localStorage.getItem('daily_theme') || 'light';

function applyTheme(theme) {
  const htmlEl = document.documentElement;
  const toggleBtn = document.getElementById('themeToggleBtn');

  if (theme === 'dark') {
    htmlEl.classList.add('dark');
    htmlEl.classList.remove('light');
    toggleBtn.innerHTML = `<i data-lucide="sun" class="w-4 h-4 text-amber-400"></i>`;
  } else {
    htmlEl.classList.remove('dark');
    htmlEl.classList.add('light');
    toggleBtn.innerHTML = `<i data-lucide="moon" class="w-4 h-4 text-slate-700"></i>`;
  }
  lucide.createIcons();
  if (financeChart) updateChart();
}

function toggleTheme() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  localStorage.setItem('daily_theme', currentTheme);
  applyTheme(currentTheme);
}

function saveData() {
  localStorage.setItem('daily_transactions', JSON.stringify(transactions));
  localStorage.setItem('daily_tasks', JSON.stringify(tasks));
}

function formatRs(amount) {
  return 'Rs. ' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// -------------------- REMINDER & SOUND LOGIC --------------------

function playReminderSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // Pleasant C-E-G-C chime

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.15);

      gain.gain.setValueAtTime(0.2, ctx.currentTime + index * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.15 + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + index * 0.15);
      osc.stop(ctx.currentTime + index * 0.15 + 0.4);
    });
  } catch (e) {
    console.log('Audio playback blocked until user interacts with page');
  }
}

function updateReminderBtnUI() {
  const btn = document.getElementById('reminderBtn');
  const txt = document.getElementById('reminderBtnText');
  if ('Notification' in window && Notification.permission === 'granted') {
    btn.className = 'text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5 font-medium';
    txt.textContent = 'Alerts ON';
  }
}

function enableReminders() {
  playReminderSound(); // Unlock browser audio & test sound
  if ('Notification' in window) {
    Notification.requestPermission().then(permission => {
      updateReminderBtnUI();
      if (permission === 'granted') {
        new Notification('DailyFlow Reminders Active! 🔔', {
          body: 'නියමිත වේලාවට ඔබට මතක් කිරීමක් ලැබෙනු ඇත.'
        });
      }
    });
  }
}

function triggerTaskReminder(task) {
  activeReminderTaskId = task.id;
  playReminderSound();

  // 1. Show In-App Floating Popup
  document.getElementById('reminderTaskTitle').textContent = task.title;
  document.getElementById('reminderTaskTime').textContent = `වේලාව: ${task.time}`;
  document.getElementById('reminderModal').classList.remove('hidden');

  // 2. Show System/Browser Notification
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`⏰ DailyFlow Reminder (${task.time})`, {
      body: task.title
    });
  }
}

function dismissReminder() {
  document.getElementById('reminderModal').classList.add('hidden');
  activeReminderTaskId = null;
}

function completeFromReminder() {
  if (activeReminderTaskId) {
    toggleTask(activeReminderTaskId);
  }
  dismissReminder();
}

// Check every 10 seconds if any task matches current HH:MM
setInterval(() => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentTimeStr = `${hh}:${mm}`;

  let updated = false;
  tasks = tasks.map(task => {
    if (!task.completed && task.time === currentTimeStr && !task.notified) {
      triggerTaskReminder(task);
      updated = true;
      return { ...task, notified: true };
    }
    return task;
  });

  if (updated) saveData();
}, 10000);

// -------------------- FINANCE LOGIC --------------------

document.getElementById('transactionForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const type = document.getElementById('txType').value;
  const title = document.getElementById('txTitle').value.trim();
  const category = document.getElementById('txCategory').value;
  const amount = parseFloat(document.getElementById('txAmount').value);

  if (!title || isNaN(amount) || amount <= 0) return;

  transactions.unshift({
    id: Date.now(),
    type,
    title,
    category,
    amount
  });

  saveData();
  switchChartMode(type);
  renderFinance();
  e.target.reset();
  document.getElementById('txType').value = type;
  updateCategoryOptions();
});

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveData();
  renderFinance();
}

function switchChartMode(mode) {
  chartMode = mode;
  const modes = {
    ratio: document.getElementById('btnModeRatio'),
    expense: document.getElementById('btnModeExpense'),
    income: document.getElementById('btnModeIncome')
  };

  const activeClass = 'px-2.5 py-1 rounded-md bg-indigo-600 text-white font-medium transition';
  const inactiveClass = 'px-2.5 py-1 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';

  Object.keys(modes).forEach(k => {
    modes[k].className = (k === mode) ? activeClass : inactiveClass;
  });

  updateChart();
}

function renderFinance() {
  let income = 0;
  let expense = 0;

  const listEl = document.getElementById('transactionList');
  listEl.innerHTML = '';

  transactions.forEach(tx => {
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;

    const isIncome = tx.type === 'income';
    const li = document.createElement('li');
    li.className = 'flex items-center justify-between bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 px-3 py-2 rounded-xl text-sm';
    li.innerHTML = `
      <div class="min-w-0 pr-2">
        <p class="font-medium text-slate-800 dark:text-slate-200 truncate">${tx.title}</p>
        <span class="text-[11px] text-slate-500">${tx.category}</span>
      </div>
      <div class="flex items-center gap-2.5 shrink-0">
        <span class="font-semibold text-xs sm:text-sm ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
          ${isIncome ? '+' : '-'} ${formatRs(tx.amount)}
        </span>
        <button onclick="deleteTransaction(${tx.id})" class="text-slate-400 hover:text-rose-500 transition">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      </div>
    `;
    listEl.appendChild(li);
  });

  if (transactions.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-400 dark:text-slate-500 text-center py-4">තවම ගනුදෙනු කිසිවක් සටහන් කර නැත.</p>`;
  }

  document.getElementById('totalIncome').textContent = formatRs(income);
  document.getElementById('totalExpense').textContent = formatRs(expense);
  document.getElementById('netBalance').textContent = formatRs(income - expense);

  lucide.createIcons();
  updateChart(income, expense);
}

function updateChart(incomeVal, expenseVal) {
  const income = incomeVal ?? transactions.filter(t => t.type === 'income').reduce((a, b) => a + b.amount, 0);
  const expense = expenseVal ?? transactions.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);

  const ctx = document.getElementById('financeChart').getContext('2d');
  const emptyMsg = document.getElementById('emptyChartMsg');

  if (financeChart) {
    financeChart.destroy();
  }

  let labels = [];
  let data = [];
  let colors = [];

  if (chartMode === 'ratio') {
    if (income === 0 && expense === 0) {
      emptyMsg.classList.remove('hidden');
      return;
    }
    emptyMsg.classList.add('hidden');
    labels = ['මුළු ආදායම (Income)', 'මුළු වියදම (Expense)'];
    data = [income, expense];
    colors = ['#10b981', '#f43f5e'];
  } else {
    const categoryTotals = {};
    transactions.filter(t => t.type === chartMode).forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    labels = Object.keys(categoryTotals);
    data = Object.values(categoryTotals);
    colors = chartMode === 'expense'
      ? ['#f43f5e', '#f59e0b', '#6366f1', '#ec4899', '#8b5cf6', '#06b6d4', '#64748b']
      : ['#10b981', '#0ea5e9', '#6366f1', '#14b8a6', '#84cc16'];

    if (data.length === 0) {
      emptyMsg.classList.remove('hidden');
      return;
    }
    emptyMsg.classList.add('hidden');
  }

  const isDark = currentTheme === 'dark';

  financeChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderColor: isDark ? '#0f172a' : '#ffffff',
        borderWidth: 2,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: isDark ? '#cbd5e1' : '#334155',
            padding: 12,
            boxWidth: 12,
            font: { size: 11 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.raw;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
              return ` ${formatRs(value)} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

// -------------------- TASKS LOGIC --------------------

document.getElementById('taskForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('taskTitle').value.trim();
  const time = document.getElementById('taskTime').value;
  const priority = document.getElementById('taskPriority').value;

  if (!title) return;

  tasks.unshift({
    id: Date.now(),
    title,
    time,
    priority,
    completed: false,
    notified: false
  });

  saveData();
  renderTasks();
  e.target.reset();
});

function toggleTask(id) {
  tasks = tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  saveData();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveData();
  renderTasks();
}

function renderTasks() {
  const listEl = document.getElementById('taskList');
  listEl.innerHTML = '';

  const priorityDot = {
    high: 'bg-rose-500',
    medium: 'bg-amber-400',
    low: 'bg-emerald-500'
  };

  const sortedTasks = [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed));

  sortedTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `flex items-center justify-between bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 px-3 py-2 rounded-xl transition ${task.completed ? 'opacity-50' : ''}`;
    li.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0 pr-2">
        <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask(${task.id})"
          class="w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0" />
        <span class="w-2 h-2 rounded-full shrink-0 ${priorityDot[task.priority]}" title="${task.priority} priority"></span>
        <p class="text-sm font-medium truncate ${task.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-slate-200'}">${task.title}</p>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        ${task.time ? `<span class="text-[11px] bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 px-2 py-0.5 rounded-md font-medium flex items-center gap-1"><i data-lucide="bell" class="w-2.5 h-2.5"></i>${task.time}</span>` : ''}
        <button onclick="deleteTask(${task.id})" class="text-slate-400 hover:text-rose-500 transition">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    `;
    listEl.appendChild(li);
  });

  if (tasks.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-400 dark:text-slate-500 text-center py-6">අද කරන්න තියෙන වැඩ කිසිවක් තවම ඇතුළත් කර නැත.</p>`;
  }

  const completedCount = tasks.filter(t => t.completed).length;
  const totalCount = tasks.length;
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  document.getElementById('taskCounter').textContent = `${completedCount} / ${totalCount}`;
  document.getElementById('taskProgressBar').style.width = `${percent}%`;

  lucide.createIcons();
}

function resetTodayData() {
  if (confirm('අද දවසේ සියලුම දත්ත මකා දැමීමට අවශ්‍යද?')) {
    transactions = [];
    tasks = [];
    saveData();
    renderFinance();
    renderTasks();
  }
}

// Initial Setup
updateCategoryOptions();
applyTheme(currentTheme);
updateReminderBtnUI();
switchChartMode('expense');
renderFinance();
renderTasks();