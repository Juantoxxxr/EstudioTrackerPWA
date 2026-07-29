const STORAGE_KEY = "rumbo-state-v1";

const initialState = {
  habits: [
    {
      id: crypto.randomUUID(),
      title: "Estudiar 2 horas",
      targetPerMonth: 20,
      color: "#2f6f73",
      createdAt: new Date().toISOString()
    },
    {
      id: crypto.randomUUID(),
      title: "Repaso activo",
      targetPerMonth: 16,
      color: "#315f9f",
      createdAt: new Date().toISOString()
    }
  ],
  entries: {},
  goals: [
    {
      id: crypto.randomUUID(),
      title: "Aprobar Agroclimatología",
      type: "Proyecto",
      status: "Activo",
      targetDate: "2026-08-13",
      reviewDate: "2026-08-07",
      createdAt: new Date().toISOString()
    },
    {
      id: crypto.randomUUID(),
      title: "Aprobar finales 2026",
      type: "Objetivo",
      status: "Activo",
      targetDate: "2026-12-17",
      reviewDate: "2026-09-01",
      createdAt: new Date().toISOString()
    }
  ],
  reviews: []
};

let state = loadState();
let activeMonth = toMonthValue(new Date());

const els = {
  currentDateLabel: document.querySelector("#currentDateLabel"),
  quickAddButton: document.querySelector("#quickAddButton"),
  todayScore: document.querySelector("#todayScore"),
  todayHabits: document.querySelector("#todayHabits"),
  upcomingReviews: document.querySelector("#upcomingReviews"),
  monthPicker: document.querySelector("#monthPicker"),
  monthSummary: document.querySelector("#monthSummary"),
  monthBoard: document.querySelector("#monthBoard"),
  goalsList: document.querySelector("#goalsList"),
  addGoalButton: document.querySelector("#addGoalButton"),
  saveReviewButton: document.querySelector("#saveReviewButton"),
  reviewWins: document.querySelector("#reviewWins"),
  reviewBlocks: document.querySelector("#reviewBlocks"),
  reviewAdjustments: document.querySelector("#reviewAdjustments"),
  reviewHistory: document.querySelector("#reviewHistory"),
  sheetBackdrop: document.querySelector("#sheetBackdrop"),
  editorSheet: document.querySelector("#editorSheet"),
  sheetTitle: document.querySelector("#sheetTitle"),
  closeSheetButton: document.querySelector("#closeSheetButton"),
  habitModeButton: document.querySelector("#habitModeButton"),
  goalModeButton: document.querySelector("#goalModeButton"),
  habitForm: document.querySelector("#habitForm"),
  goalForm: document.querySelector("#goalForm"),
  habitTitleInput: document.querySelector("#habitTitleInput"),
  habitTargetInput: document.querySelector("#habitTargetInput"),
  habitColorInput: document.querySelector("#habitColorInput"),
  goalTitleInput: document.querySelector("#goalTitleInput"),
  goalTypeInput: document.querySelector("#goalTypeInput"),
  goalTargetInput: document.querySelector("#goalTargetInput"),
  goalReviewInput: document.querySelector("#goalReviewInput"),
  toast: document.querySelector("#toast")
};

init();

function init() {
  els.currentDateLabel.textContent = formatLongDate(new Date());
  els.monthPicker.value = activeMonth;
  bindEvents();
  render();
  registerServiceWorker();
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  });

  els.quickAddButton.addEventListener("click", () => openSheet("habit"));
  els.addGoalButton.addEventListener("click", () => openSheet("goal"));
  els.closeSheetButton.addEventListener("click", closeSheet);
  els.sheetBackdrop.addEventListener("click", closeSheet);

  [els.habitModeButton, els.goalModeButton].forEach((button) => {
    button.addEventListener("click", () => setSheetMode(button.dataset.mode));
  });

  els.monthPicker.addEventListener("change", () => {
    activeMonth = els.monthPicker.value;
    renderMonth();
  });

  els.habitForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = els.habitTitleInput.value.trim();
    if (!title) return showToast("Poné un nombre para el hábito");

    state.habits.push({
      id: crypto.randomUUID(),
      title,
      targetPerMonth: clamp(Number(els.habitTargetInput.value), 1, 31),
      color: els.habitColorInput.value,
      createdAt: new Date().toISOString()
    });

    els.habitForm.reset();
    els.habitTargetInput.value = "20";
    saveAndRender("Hábito creado");
    closeSheet();
  });

  els.goalForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = els.goalTitleInput.value.trim();
    if (!title) return showToast("Poné un nombre para el objetivo");

    state.goals.push({
      id: crypto.randomUUID(),
      title,
      type: els.goalTypeInput.value,
      status: "Activo",
      targetDate: els.goalTargetInput.value,
      reviewDate: els.goalReviewInput.value,
      createdAt: new Date().toISOString()
    });

    els.goalForm.reset();
    saveAndRender("Objetivo creado");
    closeSheet();
  });

  els.saveReviewButton.addEventListener("click", () => {
    const wins = els.reviewWins.value.trim();
    const blocks = els.reviewBlocks.value.trim();
    const adjustments = els.reviewAdjustments.value.trim();
    if (!wins && !blocks && !adjustments) return showToast("Escribí algo para guardar");

    state.reviews.unshift({
      id: crypto.randomUUID(),
      date: toDateKey(new Date()),
      wins,
      blocks,
      adjustments
    });

    els.reviewWins.value = "";
    els.reviewBlocks.value = "";
    els.reviewAdjustments.value = "";
    saveAndRender("Revisión guardada");
  });
}

function switchView(viewId) {
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("active", view.id === viewId);
  });
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === viewId);
  });
}

function openSheet(mode) {
  setSheetMode(mode);
  els.sheetBackdrop.hidden = false;
  els.editorSheet.classList.add("open");
  els.editorSheet.setAttribute("aria-hidden", "false");
  setTimeout(() => {
    const input = mode === "habit" ? els.habitTitleInput : els.goalTitleInput;
    input.focus();
  }, 220);
}

function closeSheet() {
  els.editorSheet.classList.remove("open");
  els.editorSheet.setAttribute("aria-hidden", "true");
  els.sheetBackdrop.hidden = true;
}

function setSheetMode(mode) {
  const habitMode = mode === "habit";
  els.sheetTitle.textContent = habitMode ? "Nuevo Hábito" : "Nuevo Objetivo";
  els.habitModeButton.classList.toggle("active", habitMode);
  els.goalModeButton.classList.toggle("active", !habitMode);
  els.habitForm.classList.toggle("active", habitMode);
  els.goalForm.classList.toggle("active", !habitMode);
}

function render() {
  renderToday();
  renderMonth();
  renderGoals();
  renderReviews();
}

function renderToday() {
  const today = toDateKey(new Date());
  const entries = state.entries[today] || {};
  const doneCount = state.habits.filter((habit) => entries[habit.id] === "done").length;
  const score = state.habits.length ? Math.round((doneCount / state.habits.length) * 100) : 0;
  els.todayScore.textContent = `${score}%`;

  els.todayHabits.innerHTML = "";
  if (!state.habits.length) {
    els.todayHabits.append(emptyState("Todavía no hay hábitos."));
  } else {
    state.habits.forEach((habit) => {
      els.todayHabits.append(renderHabitCard(habit, today));
    });
  }

  const upcoming = [...state.goals]
    .filter((goal) => goal.reviewDate)
    .sort((a, b) => a.reviewDate.localeCompare(b.reviewDate))
    .slice(0, 4);

  els.upcomingReviews.innerHTML = "";
  if (!upcoming.length) {
    els.upcomingReviews.append(emptyState("No hay revisiones cargadas."));
  } else {
    upcoming.forEach((goal) => {
      const card = document.createElement("article");
      card.className = "goal-card";
      card.innerHTML = `
        <div class="goal-topline">
          <div>
            <h3>${escapeHtml(goal.title)}</h3>
            <p class="meta">${goal.type} · revisión ${formatShortDate(goal.reviewDate)}</p>
          </div>
          <span class="tag">${daysUntil(goal.reviewDate)}</span>
        </div>
      `;
      els.upcomingReviews.append(card);
    });
  }
}

function renderHabitCard(habit, dateKey) {
  const status = state.entries[dateKey]?.[habit.id] || "";
  const card = document.createElement("article");
  card.className = "habit-card";
  card.innerHTML = `
    <div class="habit-topline">
      <div>
        <div class="habit-title-row">
          <span class="color-dot" style="background:${habit.color}"></span>
          <h3>${escapeHtml(habit.title)}</h3>
        </div>
        <p class="meta">Meta mensual: ${habit.targetPerMonth}</p>
      </div>
      <button class="delete-button" type="button" aria-label="Eliminar ${escapeHtml(habit.title)}">Borrar</button>
    </div>
    <div class="status-row">
      ${statusButton("done", "Hecho", status)}
      ${statusButton("skip", "Saltado", status)}
      ${statusButton("pending", "Pendiente", status)}
    </div>
  `;

  card.querySelectorAll(".status-button").forEach((button) => {
    button.addEventListener("click", () => setEntry(dateKey, habit.id, button.dataset.status));
  });

  card.querySelector(".delete-button").addEventListener("click", () => {
    deleteHabit(habit.id);
  });

  return card;
}

function statusButton(status, label, current) {
  const active = current === status ? "active" : "";
  return `<button class="status-button ${active}" type="button" data-status="${status}">${label}</button>`;
}

function renderMonth() {
  const [year, month] = activeMonth.split("-").map(Number);
  const days = new Date(year, month, 0).getDate();
  const monthDates = Array.from({ length: days }, (_, index) => {
    const day = index + 1;
    return `${activeMonth}-${String(day).padStart(2, "0")}`;
  });

  const doneEntries = monthDates.reduce((total, dateKey) => {
    const dayEntries = state.entries[dateKey] || {};
    return total + Object.values(dayEntries).filter((status) => status === "done").length;
  }, 0);

  const possibleEntries = state.habits.length * days;
  const score = possibleEntries ? Math.round((doneEntries / possibleEntries) * 100) : 0;

  els.monthSummary.innerHTML = `
    <div class="summary-tile"><span class="meta">Cumplimiento</span><strong>${score}%</strong></div>
    <div class="summary-tile"><span class="meta">Hechos</span><strong>${doneEntries}</strong></div>
    <div class="summary-tile"><span class="meta">Hábitos</span><strong>${state.habits.length}</strong></div>
  `;

  if (!state.habits.length) {
    els.monthBoard.innerHTML = "";
    els.monthBoard.append(emptyState("Creá un hábito para ver el mes."));
    return;
  }

  const board = document.createElement("div");
  board.className = "month-grid";
  board.style.setProperty("--days", days);
  board.append(monthHeaderCell("Hábito"));
  monthDates.forEach((dateKey) => board.append(monthHeaderCell(String(Number(dateKey.slice(-2))))));

  state.habits.forEach((habit) => {
    const nameCell = document.createElement("div");
    nameCell.className = "habit-name-cell";
    nameCell.innerHTML = `<span class="color-dot" style="background:${habit.color}"></span><span>${escapeHtml(habit.title)}</span>`;
    board.append(nameCell);

    monthDates.forEach((dateKey) => {
      const status = state.entries[dateKey]?.[habit.id] || "";
      const cell = document.createElement("div");
      cell.className = "month-cell";
      const button = document.createElement("button");
      button.className = `month-toggle ${status}`;
      button.type = "button";
      button.setAttribute("aria-label", `${habit.title} ${formatShortDate(dateKey)}`);
      button.addEventListener("click", () => cycleEntry(dateKey, habit.id));
      cell.append(button);
      board.append(cell);
    });
  });

  els.monthBoard.innerHTML = "";
  els.monthBoard.append(board);
}

function monthHeaderCell(text) {
  const cell = document.createElement("div");
  cell.className = text === "Hábito" ? "habit-name-cell" : "month-cell";
  cell.textContent = text;
  return cell;
}

function renderGoals() {
  els.goalsList.innerHTML = "";
  if (!state.goals.length) {
    els.goalsList.append(emptyState("Todavía no hay objetivos."));
    return;
  }

  state.goals.forEach((goal) => {
    const card = document.createElement("article");
    card.className = "goal-card";
    card.innerHTML = `
      <div class="goal-topline">
        <div>
          <h3>${escapeHtml(goal.title)}</h3>
          <p class="meta">${goal.type} · ${goal.status}</p>
        </div>
        <button class="delete-button" type="button" aria-label="Eliminar ${escapeHtml(goal.title)}">Borrar</button>
      </div>
      <footer>
        ${goal.targetDate ? `<span class="tag">Fecha ${formatShortDate(goal.targetDate)}</span>` : ""}
        ${goal.reviewDate ? `<span class="tag">Revisión ${formatShortDate(goal.reviewDate)}</span>` : ""}
      </footer>
    `;

    card.querySelector(".delete-button").addEventListener("click", () => {
      deleteGoal(goal.id);
    });

    els.goalsList.append(card);
  });
}

function renderReviews() {
  els.reviewHistory.innerHTML = "";
  if (!state.reviews.length) {
    els.reviewHistory.append(emptyState("Todavía no guardaste revisiones."));
    return;
  }

  state.reviews.forEach((review) => {
    const card = document.createElement("article");
    card.className = "review-card";
    card.innerHTML = `
      <div class="review-topline">
        <h3>${formatShortDate(review.date)}</h3>
      </div>
      ${review.wins ? `<p><strong>Avances:</strong> ${escapeHtml(review.wins)}</p>` : ""}
      ${review.blocks ? `<p><strong>Bloqueos:</strong> ${escapeHtml(review.blocks)}</p>` : ""}
      ${review.adjustments ? `<p><strong>Ajuste:</strong> ${escapeHtml(review.adjustments)}</p>` : ""}
    `;
    els.reviewHistory.append(card);
  });
}

function setEntry(dateKey, habitId, status) {
  state.entries[dateKey] = state.entries[dateKey] || {};
  if (state.entries[dateKey][habitId] === status) {
    delete state.entries[dateKey][habitId];
  } else {
    state.entries[dateKey][habitId] = status;
  }
  saveAndRender();
}

function cycleEntry(dateKey, habitId) {
  const current = state.entries[dateKey]?.[habitId] || "";
  const next = current === "" ? "done" : current === "done" ? "skip" : current === "skip" ? "pending" : "";
  state.entries[dateKey] = state.entries[dateKey] || {};
  if (next) state.entries[dateKey][habitId] = next;
  else delete state.entries[dateKey][habitId];
  saveAndRender();
}

function deleteHabit(habitId) {
  state.habits = state.habits.filter((habit) => habit.id !== habitId);
  Object.values(state.entries).forEach((entry) => delete entry[habitId]);
  saveAndRender("Hábito borrado");
}

function deleteGoal(goalId) {
  state.goals = state.goals.filter((goal) => goal.id !== goalId);
  saveAndRender("Objetivo borrado");
}

function saveAndRender(message) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
  if (message) showToast(message);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(initialState);
  } catch {
    return structuredClone(initialState);
  }
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      showToast("Offline se activa al publicarla o abrirla con servidor local");
    });
  });
}

function emptyState(text) {
  const node = document.createElement("div");
  node.className = "empty-state";
  node.textContent = text;
  return node;
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("show"), 2200);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toMonthValue(date) {
  return toDateKey(date).slice(0, 7);
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(date);
}

function formatShortDate(dateKey) {
  if (!dateKey) return "";
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit"
  }).format(new Date(year, month - 1, day));
}

function daysUntil(dateKey) {
  const today = new Date(toDateKey(new Date()));
  const [year, month, day] = dateKey.split("-").map(Number);
  const target = new Date(year, month - 1, day);
  const diff = Math.ceil((target - today) / 86400000);
  if (diff < 0) return "Vencida";
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  return `${diff} días`;
}

function clamp(value, min, max) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
