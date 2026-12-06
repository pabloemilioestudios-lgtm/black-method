let appState = JSON.parse(localStorage.getItem("oryonStudyState")) || structuredClone(DEFAULT_STATE);
let currentTaskMode = "units";
let isLoginMode = true;
let timerInterval = null;
let sessionSeconds = 0;

function saveState() {
  localStorage.setItem("oryonStudyState", JSON.stringify(appState));
}

// ==================== AUTENTICACIÓN ====================
function toggleAuthMode() {
  isLoginMode = !isLoginMode;
  document.getElementById("login-form-panel").classList.toggle("hidden", !isLoginMode);
  document.getElementById("register-form-panel").classList.toggle("hidden", isLoginMode);

  document.getElementById("accent-title").textContent = isLoginMode ? "¡Bienvenido de nuevo!" : "¡Comienza hoy!";
  document.getElementById("accent-desc").textContent = isLoginMode
    ? "Ingresa tus datos para acceder a tus materias, unidades y notas automáticas."
    : "Crea tu cuenta estudiantil para organizar tu regla de tres y promedios.";
  document.getElementById("accent-sub").textContent = isLoginMode ? "¿Aún no tienes cuenta?" : "¿Ya tienes una cuenta?";
  document.getElementById("toggle-auth-btn").textContent = isLoginMode ? "Crear Cuenta" : "Iniciar Sesión";
}

function handleLogin() {
  const user = document.getElementById("login-user").value.trim() || "Pablo Emilio";
  appState.user = user;
  saveState();
  enterApp();
}

function handleRegister() {
  const user = document.getElementById("reg-user").value.trim() || "Estudiante";
  appState.user = user;
  saveState();
  enterApp();
}

function enterApp() {
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app-screen").classList.remove("hidden");
  document.getElementById("display-username").textContent = appState.user;
  applyTheme();
  renderAll();
}

function logout() {
  document.getElementById("app-screen").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
}

// ==================== SIDEBAR & TEMA ====================
document.getElementById("collapse-btn").addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  const icon = document.getElementById("collapse-icon");
  sidebar.classList.toggle("collapsed");
  icon.className = sidebar.classList.contains("collapsed")
    ? "fa-solid fa-chevron-right"
    : "fa-solid fa-chevron-left";
});

function toggleTheme() {
  appState.theme = appState.theme === "dark" ? "light" : "dark";
  saveState();
  applyTheme();
}

function applyTheme() {
  const html = document.documentElement;
  const label = document.getElementById("theme-label");
  if (appState.theme === "light") {
    html.classList.add("light");
    label.textContent = "Modo Oscuro";
  } else {
    html.classList.remove("light");
    label.textContent = "Modo Claro";
  }
}

function switchView(viewName, btnEl) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(`view-${viewName}`).classList.remove("hidden");

  document.querySelectorAll(".nav-item").forEach(btn => btn.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  const titles = {
    dashboard: ["Dashboard Académico", "Enfoque diario, seguimiento de unidades y rendimiento en tiempo real."],
    tasks: ["Gestión de Tareas", "Alterna entre vista por Unidades y vista Normal con cálculo automático."],
    subjects: ["Materias y Porcentajes", "Visualiza el peso acumulado de cada asignatura."],
    apps: ["Uso de Apps y Enfoque", "Métricas reales de tiempo invertido por herramienta."]
  };
  document.getElementById("page-title").textContent = titles[viewName][0];
  document.getElementById("page-subtitle").textContent = titles[viewName][1];
}

// ==================== CÁLCULO AUTOMÁTICO DE PORCENTAJE ====================
function calculateTaskEarnedPercent(task) {
  if (!task.completed || task.grade === null || task.grade === "" || isNaN(task.grade)) {
    return 0;
  }
  const ratio = Math.max(0, Math.min(Number(task.grade), Number(task.maxGrade))) / Number(task.maxGrade);
  return ratio * Number(task.weight);
}

function getSubjectStats(subjectId) {
  const subTasks = appState.tasks.filter(t => t.subjectId === subjectId);
  const totalWeight = subTasks.reduce((acc, t) => acc + Number(t.weight), 0);
  const earnedPercent = subTasks.reduce((acc, t) => acc + calculateTaskEarnedPercent(t), 0);
  const completedCount = subTasks.filter(t => t.completed).length;
  return { totalWeight, earnedPercent, completedCount, totalCount: subTasks.length };
}

function updateGlobalAverage() {
  if (appState.subjects.length === 0) return;
  const sum = appState.subjects.reduce((acc, sub) => acc + getSubjectStats(sub.id).earnedPercent, 0);
  const avg = sum / appState.subjects.length;
  document.getElementById("global-average").textContent = `${avg.toFixed(1)}%`;
}

// ==================== WIDGET REGLA DE 3 ====================
function renderRuleOfThree() {
  const list = document.getElementById("rot-list");
  const counter = document.getElementById("rot-counter");
  const inputRow = document.getElementById("rot-input-row");

  const completed = appState.ruleOfThree.filter(i => i.done).length;
  counter.textContent = `${completed} / 3`;
  inputRow.classList.toggle("hidden", appState.ruleOfThree.length >= 3);

  list.innerHTML = appState.ruleOfThree.map(item => `
    <div class="rot-item ${item.done ? "done" : ""}">
      <div class="rot-left">
        <input type="checkbox" class="task-checkbox" ${item.done ? "checked" : ""} onchange="toggleRot(${item.id})" />
        <span>${item.text}</span>
      </div>
      <button class="btn-link" onclick="removeRot(${item.id})" title="Quitar"><i class="fa-solid fa-trash"></i></button>
    </div>
  `).join("");
}

function addRuleOfThree() {
  if (appState.ruleOfThree.length >= 3) return;
  const input = document.getElementById("rot-input");
  const text = input.value.trim();
  if (!text) return;
  appState.ruleOfThree.push({ id: Date.now(), text, done: false });
  input.value = "";
  saveState();
  renderRuleOfThree();
}

function toggleRot(id) {
  const item = appState.ruleOfThree.find(i => i.id === id);
  if (item) item.done = !item.done;
  saveState();
  renderRuleOfThree();
}

function removeRot(id) {
  appState.ruleOfThree = appState.ruleOfThree.filter(i => i.id !== id);
  saveState();
  renderRuleOfThree();
}

// ==================== WIDGET USO DE APPS ====================
function renderAppUsage() {
  const container = document.getElementById("app-usage-bars");
  const detailed = document.getElementById("detailed-app-usage");
  const maxMins = Math.max(...appState.appUsage.map(a => a.minutes), 120);

  const html = appState.appUsage.map(app => {
    const pct = Math.min(100, Math.round((app.minutes / maxMins) * 100));
    const hrs = Math.floor(app.minutes / 60);
    const mins = app.minutes % 60;
    const label = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} min`;
    return `
      <div>
        <div class="usage-row-top">
          <span><i class="fa-solid ${app.icon}" style="color:${app.color}; margin-right:6px;"></i>${app.name}</span>
          <strong>${label}</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%; background:${app.color};"></div>
        </div>
      </div>
    `;
  }).join("");

  container.innerHTML = html;
  if (detailed) detailed.innerHTML = html;
}

function toggleFocusTimer() {
  const btn = document.getElementById("timer-toggle-btn");
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.innerHTML = '<i class="fa-solid fa-play"></i> Reanudar';
  } else {
    btn.innerHTML = '<i class="fa-solid fa-pause"></i> Pausar';
    timerInterval = setInterval(() => {
      sessionSeconds++;
      const h = String(Math.floor(sessionSeconds / 3600)).padStart(2, "0");
      const m = String(Math.floor((sessionSeconds % 3600) / 60)).padStart(2, "0");
      const s = String(sessionSeconds % 60).padStart(2, "0");
      document.getElementById("live-timer").textContent = `${h}:${m}:${s}`;
      if (sessionSeconds % 60 === 0 && appState.appUsage.length > 0) {
        appState.appUsage[0].minutes += 1;
        saveState();
        renderAppUsage();
      }
    }, 1000);
  }
}

// ==================== MATERIAS ====================
function renderSubjects() {
  const dashGrid = document.getElementById("dashboard-subjects-grid");
  const detGrid = document.getElementById("detailed-subjects-grid");
  const filterSelect = document.getElementById("subject-filter");
  const modalSelect = document.getElementById("task-subject");

  const currentFilter = filterSelect.value;

  const cardsHtml = appState.subjects.map(sub => {
    const stats = getSubjectStats(sub.id);
    return `
      <div class="subject-card">
        <div class="subject-card-top">
          <div class="subject-icon-box" style="background:${sub.color};">
            <i class="fa-solid ${sub.icon}"></i>
          </div>
          <div>
            <h4>${sub.name}</h4>
            <span class="task-meta">${stats.completedCount}/${stats.totalCount} tareas completadas</span>
          </div>
        </div>
        <div class="subject-stats">
          <span>Acumulado en materia:</span>
          <strong style="color:${sub.color};">${stats.earnedPercent.toFixed(1)}% / ${stats.totalWeight}%</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${Math.min(100, stats.earnedPercent)}%; background:${sub.color};"></div>
        </div>
      </div>
    `;
  }).join("");

  dashGrid.innerHTML = cardsHtml;
  detGrid.innerHTML = cardsHtml;

  filterSelect.innerHTML = '<option value="all">Todas las materias</option>' +
    appState.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join("");
  filterSelect.value = currentFilter || "all";

  modalSelect.innerHTML = appState.subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join("");
}

// ==================== TAREAS (UNIDADES VS NORMAL) ====================
function setTaskViewMode(mode) {
  currentTaskMode = mode;
  document.getElementById("btn-mode-units").classList.toggle("active", mode === "units");
  document.getElementById("btn-mode-normal").classList.toggle("active", mode === "normal");
  renderTasks();
}

function renderTasks() {
  const container = document.getElementById("tasks-container");
  const filterSub = document.getElementById("subject-filter").value;

  const filtered = filterSub === "all"
    ? appState.tasks
    : appState.tasks.filter(t => t.subjectId === filterSub);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="unit-card"><p class="muted">No hay tareas registradas en este filtro.</p></div>`;
    return;
  }

  if (currentTaskMode === "normal") {
    container.innerHTML = `<div class="unit-card">${filtered.map(renderTaskRow).join("")}</div>`;
    return;
  }

  // Agrupado por Materia y Unidad
  const grouped = {};
  filtered.forEach(task => {
    const sub = appState.subjects.find(s => s.id === task.subjectId) || { name: "General", icon: "fa-book", color: "#f59e0b" };
    const key = `${sub.name} — ${task.unit}`;
    if (!grouped[key]) grouped[key] = { sub, unit: task.unit, items: [] };
    grouped[key].items.push(task);
  });

  container.innerHTML = Object.values(grouped).map(group => `
    <div class="unit-card">
      <div class="unit-title">
        <span class="subject-icon-box" style="width:32px; height:32px; font-size:0.9rem; background:${group.sub.color};">
          <i class="fa-solid ${group.sub.icon}"></i>
        </span>
        <strong>${group.sub.name} · ${group.unit}</strong>
      </div>
      ${group.items.map(renderTaskRow).join("")}
    </div>
  `).join("");
}

function renderTaskRow(task) {
  const sub = appState.subjects.find(s => s.id === task.subjectId) || { name: "Materia", color: "#f59e0b" };
  const earned = calculateTaskEarnedPercent(task);
  return `
    <div class="task-row ${task.completed ? "completed" : ""}">
      <div class="task-left">
        <input type="checkbox" class="task-checkbox" ${task.completed ? "checked" : ""}
          onchange="toggleTaskComplete(${task.id}, this.checked)" />
        <div>
          <strong>${task.title}</strong>
          <div class="task-meta">
            ${sub.name} · ${task.unit} · Valor: <strong>${task.weight}%</strong> de la materia
          </div>
        </div>
      </div>

      <div class="task-grade-box">
        <label class="task-meta">Nota:</label>
        <input type="number" class="grade-input" min="0" max="${task.maxGrade}" step="0.1"
          value="${task.grade !== null ? task.grade : ""}"
          placeholder="/${task.maxGrade}"
          onchange="updateTaskGrade(${task.id}, this.value)" />
        <span class="earned-pill" title="Porcentaje sumado automáticamente a la materia">
          +${earned.toFixed(2)}%
        </span>
      </div>
    </div>
  `;
}

function toggleTaskComplete(id, isChecked) {
  const task = appState.tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = isChecked;
  if (isChecked && (task.grade === null || task.grade === "")) {
    task.grade = task.maxGrade;
  }
  saveState();
  renderAll();
}

function updateTaskGrade(id, val) {
  const task = appState.tasks.find(t => t.id === id);
  if (!task) return;
  task.grade = val === "" ? null : Number(val);
  if (task.grade !== null && task.grade > 0) {
    task.completed = true;
  }
  saveState();
  renderAll();
}

// ==================== MODALES Y CREACIÓN ====================
function openTaskModal() {
  renderSubjects();
  document.getElementById("task-modal").classList.remove("hidden");
}

function openSubjectModal() {
  document.getElementById("subject-modal").classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

function saveNewTask(e) {
  e.preventDefault();
  const subjectId = document.getElementById("task-subject").value;
  const unit = document.getElementById("task-unit").value.trim();
  const title = document.getElementById("task-title").value.trim();
  const weight = Number(document.getElementById("task-weight").value);
  const maxGrade = Number(document.getElementById("task-max-grade").value);
  const rawGrade = document.getElementById("task-grade").value;
  const grade = rawGrade === "" ? null : Number(rawGrade);

  appState.tasks.push({
    id: Date.now(),
    subjectId,
    unit,
    title,
    weight,
    maxGrade,
    grade,
    completed: grade !== null
  });

  saveState();
  closeModal("task-modal");
  e.target.reset();
  renderAll();
}

function saveNewSubject(e) {
  e.preventDefault();
  const name = document.getElementById("sub-name").value.trim();
  const icon = document.getElementById("sub-icon").value;
  const color = document.getElementById("sub-color").value;
  const id = "sub_" + Date.now();

  appState.subjects.push({ id, name, icon, color });
  saveState();
  closeModal("subject-modal");
  e.target.reset();
  renderAll();
}

function renderAll() {
  renderRuleOfThree();
  renderAppUsage();
  renderSubjects();
  renderTasks();
  updateGlobalAverage();
}

// Inicializar datos por defecto si ya estaba logueado
renderAll();
