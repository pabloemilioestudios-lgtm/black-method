const API_BASE_URL = "https://black-method-api.tu-subdominio.workers.dev";

const App = {
  cloudOnline: false,
  lang: localStorage.getItem("bm_lang") || "es",
  session: null, // { username, passwordHash, profile, data }
  activeView: "view-desktop",
  activeNotebookId: null,
  activePageId: null,
  focusTimer: null,
  focusSeconds: 25 * 60,
  focusRunning: false,
  focusModeType: "work",
  focusSubjectId: null,
  swInterval: null,
  swSeconds: 0,
  quick5Interval: null,
  quick5Seconds: 300,
  audioCtx: null,
  noiseNode: null
};

// ---------------- CRYPTO & STORAGE ----------------
async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function getLocalUsers() {
  return JSON.parse(localStorage.getItem("bm_users_v1") || "{}");
}

function saveLocalUsers(users) {
  localStorage.setItem("bm_users_v1", JSON.stringify(users));
}

function toast(msg) {
  const el = document.getElementById("bm-toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 3200);
}

function t(key) {
  return (TRANSLATIONS[App.lang] && TRANSLATIONS[App.lang][key]) || TRANSLATIONS.es[key] || key;
}

// ---------------- INITIALIZATION ----------------
document.addEventListener("DOMContentLoaded", async () => {
  initLanguageSelector();
  initSignupSelects();
  applyLanguage(App.lang);
  applyTheme("noir-pure");

  // Check Cloudflare Worker
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`);
    if (res.ok) {
      App.cloudOnline = true;
      document.getElementById("cloud-badge").textContent = "☁️ Cloud Sync D1 Activo";
    }
  } catch (_) {
    App.cloudOnline = false;
    document.getElementById("cloud-badge").textContent = "💾 Modo Local Sincronizado";
  }

  // Restore session if remembered
  const savedUser = sessionStorage.getItem("bm_active_session");
  if (savedUser) {
    const parsed = JSON.parse(savedUser);
    App.session = parsed;
    launchWorkspace();
  }

  bindEvents();
  setInterval(updateClocks, 1000);
});

function initLanguageSelector() {
  const sel = document.getElementById("lang-switcher");
  const setSel = document.getElementById("set-lang");
  [sel, setSel].forEach(el => {
    if (!el) return;
    el.innerHTML = Object.entries(LANGUAGES).map(([code, info]) =>
      `<option value="${code}">${info.flag} ${info.name}</option>`
    ).join("");
    el.value = App.lang;
  });
}

function applyLanguage(lang) {
  App.lang = lang;
  localStorage.setItem("bm_lang", lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = LANGUAGES[lang]?.dir || "ltr";
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  if (App.session) {
    renderAll();
  }
}

function initSignupSelects() {
  const cSel = document.getElementById("reg-country");
  cSel.innerHTML = Object.entries(EDUCATION_SYSTEMS).map(([k, v]) =>
    `<option value="${k}">${v.name}</option>`
  ).join("");
  updateGradeOptions();
  cSel.addEventListener("change", updateGradeOptions);
  document.getElementById("reg-level").addEventListener("change", updateGradeOptions);
}

function updateGradeOptions() {
  const country = document.getElementById("reg-country").value || "VE";
  const level = document.getElementById("reg-level").value || "secundaria";
  const sys = EDUCATION_SYSTEMS[country] || EDUCATION_SYSTEMS.VE;
  const list = sys.levels[level] || sys.levels.secundaria;
  const gSel = document.getElementById("reg-year");
  gSel.innerHTML = list.map(g => `<option value="${g}">${g}</option>`).join("");
}

// ---------------- AUTH & ONBOARDING ----------------
function bindEvents() {
  document.getElementById("lang-switcher").addEventListener("change", e => applyLanguage(e.target.value));
  document.getElementById("set-lang").addEventListener("change", e => {
    applyLanguage(e.target.value);
    document.getElementById("lang-switcher").value = e.target.value;
    if (App.session) {
      App.session.profile.lang = e.target.value;
      persistSession();
    }
  });

  document.getElementById("show-signup-btn").addEventListener("click", () => {
    document.getElementById("login-card").classList.add("hidden");
    document.getElementById("signup-card").classList.remove("hidden");
    goSignupStep(1);
  });

  document.getElementById("show-login-btn").addEventListener("click", () => {
    document.getElementById("signup-card").classList.add("hidden");
    document.getElementById("login-card").classList.remove("hidden");
  });

  // Login submit
  document.getElementById("login-form").addEventListener("submit", async e => {
    e.preventDefault();
    const username = document.getElementById("login-user").value.trim().toLowerCase();
    const pass = document.getElementById("login-pass").value;
    const passwordHash = await sha256(pass);

    if (App.cloudOnline) {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, passwordHash })
      });
      const json = await res.json();
      if (!res.ok) return toast(json.error || "Error al iniciar sesión");
      App.session = { username, passwordHash, profile: json.profile, data: json.data };
    } else {
      const users = getLocalUsers();
      const u = users[username];
      if (!u) return toast("Usuario no encontrado");
      if (u.passwordHash !== passwordHash) return toast("Contraseña incorrecta");
      App.session = { username, passwordHash, profile: u.profile, data: u.data };
    }

    sessionStorage.setItem("bm_active_session", JSON.stringify(App.session));
    launchWorkspace();
  });

  // Signup Finalize
  document.getElementById("signup-form").addEventListener("submit", async e => {
    e.preventDefault();
    const username = document.getElementById("reg-username").value.trim().toLowerCase();
    const pass = document.getElementById("reg-password").value;
    if (!username || pass.length < 4) return toast("Usuario o contraseña muy corta");

    const passwordHash = await sha256(pass);
    const profile = {
      fullName: document.getElementById("reg-name").value.trim(),
      birthDate: document.getElementById("reg-birth").value,
      country: document.getElementById("reg-country").value,
      school: document.getElementById("reg-school").value.trim(),
      eduLevel: document.getElementById("reg-level").value,
      currentYear: document.getElementById("reg-year").value,
      theme: "noir-pure",
      lang: App.lang
    };

    const data = createDefaultUserData();

    if (App.cloudOnline) {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, passwordHash, profile, data })
      });
      const json = await res.json();
      if (!res.ok) return toast(json.error || "No se pudo registrar");
    } else {
      const users = getLocalUsers();
      if (users[username]) return toast("Ese nombre de usuario ya existe");
      users[username] = { passwordHash, profile, data };
      saveLocalUsers(users);
    }

    App.session = { username, passwordHash, profile, data };
    sessionStorage.setItem("bm_active_session", JSON.stringify(App.session));
    launchWorkspace();
  });

  // Navigation
  document.querySelectorAll(".nav-btn[data-view]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn[data-view]").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".workspace-view").forEach(v => v.classList.remove("active"));
      btn.classList.add("active");
      App.activeView = btn.dataset.view;
      document.getElementById(App.activeView).classList.add("active");
      renderAll();
    });
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    sessionStorage.removeItem("bm_active_session");
    App.session = null;
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("auth-screen").classList.remove("hidden");
  });

  // Add Subject
  document.getElementById("add-subject-form").addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("sub-name").value.trim();
    const color = document.getElementById("sub-color").value;
    const emoji = document.getElementById("sub-emoji").value.trim() || "📘";
    if (!name) return;

    App.session.data.subjects.push({
      id: "sub_" + Date.now(),
      name,
      color,
      emoji,
      grades: {}
    });
    e.target.reset();
    document.getElementById("sub-emoji").value = "📘";
    persistSession();
    renderSubjects();
    renderDesktopWidgets();
    toast("Materia añadida");
  });

  // Promote / Archive Year Modal
  document.getElementById("open-promote-modal").addEventListener("click", openPromoteModal);
  document.getElementById("confirm-promote-btn").addEventListener("click", confirmPromoteYear);

  // Focus Mode controls
  document.getElementById("focus-start-btn").addEventListener("click", toggleFocusTimer);
  document.getElementById("focus-reset-btn").addEventListener("click", resetFocusTimer);
  document.getElementById("focus-work-mins").addEventListener("change", () => {
    if (!App.focusRunning && App.focusModeType === "work") {
      App.focusSeconds = (parseInt(document.getElementById("focus-work-mins").value) || 25) * 60;
      updateFocusDisplay();
    }
  });

  // Settings form
  document.getElementById("settings-profile-form").addEventListener("submit", e => {
    e.preventDefault();
    App.session.profile.fullName = document.getElementById("set-name").value.trim();
    App.session.profile.school = document.getElementById("set-school").value.trim();
    App.session.profile.eduLevel = document.getElementById("set-level").value;
    App.session.profile.currentYear = document.getElementById("set-year").value;
    persistSession();
    renderHeaderProfile();
    toast("Perfil actualizado");
  });

  document.getElementById("set-level").addEventListener("change", () => {
    populateSettingsYearSelect(document.getElementById("set-level").value, "");
  });

  // Export / Import JSON Backup
  document.getElementById("export-data-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(App.session, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `black-method-${App.session.username}-backup.json`;
    a.click();
  });

  document.getElementById("import-data-file").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (imported.profile && imported.data) {
          App.session.profile = imported.profile;
          App.session.data = imported.data;
          persistSession();
          launchWorkspace();
          toast("Copia restaurada con éxito");
        }
      } catch (_) {
        toast("Archivo inválido");
      }
    };
    reader.readAsText(file);
  });
}

window.goSignupStep = function(step) {
  document.querySelectorAll(".signup-step").forEach(s => s.classList.add("hidden"));
  document.getElementById(`signup-step-${step}`).classList.remove("hidden");
  document.querySelectorAll(".step-dot").forEach((d, idx) => {
    d.classList.toggle("active", idx + 1 <= step);
  });
};

function createDefaultUserData() {
  return {
    activeWidgets: ["w_gpa", "w_clock_big", "w_pomodoro_mini", "w_tasks", "w_subjects_summary", "w_calc"],
    subjects: [
      { id: "sub_math", name: "Matemáticas", color: "#38bdf8", emoji: "📐", grades: {} },
      { id: "sub_sci", name: "Ciencias / Física", color: "#10b981", emoji: "⚛️", grades: {} },
      { id: "sub_lit", name: "Lengua y Literatura", color: "#f59e0b", emoji: "📖", grades: {} }
    ],
    notebooks: [
      {
        id: "nb_default",
        title: "Cuaderno Principal",
        subjectId: "sub_math",
        pages: [
          { id: "pg_1", title: "Apuntes de Bienvenida", content: "Bienvenido a Black Method.\n\nOrganiza tus materias, activa más de 50 widgets en tu escritorio y estudia sin distracciones." }
        ]
      }
    ],
    archivedYears: [],
    todos: [
      { id: "td_1", text: "Configurar mis materias del año actual", done: false },
      { id: "td_2", text: "Explorar la galería de +50 widgets", done: false }
    ],
    scratchpad: "",
    focusMinutesToday: 0,
    streakDays: 1,
    waterCups: 0,
    readPages: 0,
    examTitle: "Examen Final",
    examDate: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0]
  };
}

async function persistSession() {
  if (!App.session) return;
  sessionStorage.setItem("bm_active_session", JSON.stringify(App.session));

  const users = getLocalUsers();
  users[App.session.username] = {
    passwordHash: App.session.passwordHash,
    profile: App.session.profile,
    data: App.session.data
  };
  saveLocalUsers(users);

  if (App.cloudOnline) {
    fetch(`${API_BASE_URL}/api/sync`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(App.session)
    }).catch(() => {});
  }
}

// ---------------- WORKSPACE LAUNCH & THEMES ----------------
function launchWorkspace() {
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");

  if (App.session.profile.lang) {
    App.lang = App.session.profile.lang;
    document.getElementById("set-lang").value = App.lang;
  }
  applyTheme(App.session.profile.theme || "noir-pure");
  renderHeaderProfile();
  renderAll();
}

function applyTheme(themeId) {
  const th = THEMES.find(x => x.id === themeId) || THEMES[0];
  const r = document.documentElement.style;
  r.setProperty("--bg", th.bg);
  r.setProperty("--surface", th.surface);
  r.setProperty("--surface-2", th.surface2);
  r.setProperty("--text", th.text);
  r.setProperty("--muted", th.muted);
  r.setProperty("--accent", th.accent);
  r.setProperty("--accent-text", th.accentText);
  r.setProperty("--border", th.border);

  const logoSrc = th.logo === "black" ? "assets/logo-black.svg" : "assets/logo-white.svg";
  document.querySelectorAll(".bm-dynamic-logo").forEach(img => {
    img.src = logoSrc;
  });

  if (App.session) {
    App.session.profile.theme = th.id;
    persistSession();
  }
}

function renderHeaderProfile() {
  const p = App.session.profile;
  const sys = EDUCATION_SYSTEMS[p.country] || EDUCATION_SYSTEMS.VE;
  document.getElementById("top-user-greeting").textContent = p.fullName || App.session.username;
  document.getElementById("top-user-meta").textContent = `${p.school || "Black Method"} · ${p.currentYear} · ${sys.name.split("(")[0].trim()}`;

  document.getElementById("set-name").value = p.fullName || "";
  document.getElementById("set-school").value = p.school || "";
  document.getElementById("set-level").value = p.eduLevel || "secundaria";
  populateSettingsYearSelect(p.eduLevel || "secundaria", p.currentYear);
}

function populateSettingsYearSelect(level, currentVal) {
  const sys = EDUCATION_SYSTEMS[App.session.profile.country] || EDUCATION_SYSTEMS.VE;
  const list = sys.levels[level] || sys.levels.secundaria;
  const sel = document.getElementById("set-year");
  sel.innerHTML = list.map(y => `<option value="${y}">${y}</option>`).join("");
  if (currentVal && list.includes(currentVal)) sel.value = currentVal;
}

function renderAll() {
  renderDesktopWidgets();
  renderSubjects();
  renderNotesLibrary();
  renderFocusSetup();
  renderHistory();
  renderWidgetsGallery();
  renderThemesGallery();
}

// ---------------- SUBJECTS & GRADES ENGINE ----------------
function getSystem() {
  return EDUCATION_SYSTEMS[App.session.profile.country] || EDUCATION_SYSTEMS.VE;
}

function calcSubjectAvg(sub) {
  const sys = getSystem();
  const vals = sys.terms.map(term => parseFloat(sub.grades?.[term])).filter(v => !isNaN(v));
  if (vals.length === 0) return null;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Number(avg.toFixed(sys.decimals));
}

function calcOverallGPA() {
  const sys = getSystem();
  const avgs = App.session.data.subjects.map(calcSubjectAvg).filter(v => v !== null);
  if (avgs.length === 0) return "—";
  const avg = avgs.reduce((a, b) => a + b, 0) / avgs.length;
  return `${avg.toFixed(sys.decimals)} / ${sys.maxGrade}`;
}

function renderSubjects() {
  const sys = getSystem();
  const grid = document.getElementById("subjects-grid");
  const subs = App.session.data.subjects;

  if (subs.length === 0) {
    grid.innerHTML = `<div class="empty-box">No tienes materias registradas aún. Crea una arriba.</div>`;
    return;
  }

  grid.innerHTML = subs.map(sub => {
    const avg = calcSubjectAvg(sub);
    const termInputs = sys.terms.map(term => {
      const val = sub.grades?.[term] ?? "";
      return `
        <div class="term-box">
          <label>${term}</label>
          <input type="number" step="${sys.step}" min="0" max="${sys.maxGrade}" value="${val}"
            placeholder="0 - ${sys.maxGrade}"
            onchange="updateSubjectGrade('${sub.id}', '${term}', this.value)">
        </div>
      `;
    }).join("");

    return `
      <div class="subject-card" style="border-top: 4px solid ${sub.color}">
        <div class="sub-head">
          <div>
            <span class="sub-emoji">${sub.emoji}</span>
            <strong>${escapeHTML(sub.name)}</strong>
          </div>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span class="avg-pill">${avg !== null ? `${avg} / ${sys.maxGrade}` : "Sin notas"}</span>
            <button class="icon-btn danger" onclick="deleteSubject('${sub.id}')" title="Eliminar">✕</button>
          </div>
        </div>
        <div class="terms-grid">${termInputs}</div>
      </div>
    `;
  }).join("");
}

window.updateSubjectGrade = function(subId, term, rawVal) {
  const sys = getSystem();
  const sub = App.session.data.subjects.find(s => s.id === subId);
  if (!sub) return;
  sub.grades = sub.grades || {};
  if (rawVal === "") {
    delete sub.grades[term];
  } else {
    let num = parseFloat(rawVal);
    if (isNaN(num)) return;
    if (num < 0) num = 0;
    if (num > sys.maxGrade) num = sys.maxGrade;
    sub.grades[term] = num;
  }
  persistSession();
  renderSubjects();
  renderDesktopWidgets();
};

window.deleteSubject = function(subId) {
  App.session.data.subjects = App.session.data.subjects.filter(s => s.id !== subId);
  persistSession();
  renderSubjects();
  renderDesktopWidgets();
};

// ---------------- ACADEMIC YEAR ARCHIVER / PROMOTER ----------------
function openPromoteModal() {
  const sys = getSystem();
  const p = App.session.profile;
  const levels = sys.levels[p.eduLevel] || sys.levels.secundaria;
  const idx = levels.indexOf(p.currentYear);
  const nextYear = (idx >= 0 && idx + 1 < levels.length) ? levels[idx + 1] : levels[0];

  document.getElementById("promote-next-year-select").innerHTML = levels.map(y =>
    `<option value="${y}" ${y === nextYear ? "selected" : ""}>${y}</option>`
  ).join("");

  const listWrap = document.getElementById("promote-subjects-grades");
  listWrap.innerHTML = App.session.data.subjects.map(sub => {
    const inputs = sys.terms.map(term => {
      const val = sub.grades?.[term] ?? "";
      return `
        <div>
          <small>${term}</small>
          <input type="number" step="${sys.step}" min="0" max="${sys.maxGrade}"
            class="bm-input prom-grade-inp" data-sub="${sub.id}" data-term="${term}" value="${val}" placeholder="—">
        </div>
      `;
    }).join("");
    return `
      <div class="prom-sub-row">
        <strong>${sub.emoji} ${escapeHTML(sub.name)}</strong>
        <div class="terms-grid">${inputs}</div>
      </div>
    `;
  }).join("");

  document.getElementById("promote-modal").classList.remove("hidden");
}

window.closePromoteModal = function() {
  document.getElementById("promote-modal").classList.add("hidden");
};

function confirmPromoteYear() {
  const sys = getSystem();
  document.querySelectorAll(".prom-grade-inp").forEach(inp => {
    const sub = App.session.data.subjects.find(s => s.id === inp.dataset.sub);
    if (sub && inp.value !== "") {
      sub.grades = sub.grades || {};
      sub.grades[inp.dataset.term] = parseFloat(inp.value);
    }
  });

  const archivedSubjects = App.session.data.subjects.map(s => ({
    name: s.name,
    emoji: s.emoji,
    grades: { ...s.grades },
    average: calcSubjectAvg(s)
  }));

  const validAvgs = archivedSubjects.map(s => s.average).filter(v => v !== null);
  const finalAvg = validAvgs.length ? Number((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length).toFixed(sys.decimals)) : null;

  App.session.data.archivedYears.unshift({
    id: "yr_" + Date.now(),
    yearName: App.session.profile.currentYear,
    school: App.session.profile.school,
    maxGrade: sys.maxGrade,
    terms: [...sys.terms],
    finalAverage: finalAvg,
    archivedAt: new Date().toLocaleDateString(),
    subjects: archivedSubjects
  });

  // Reset grades for the new academic year and advance year
  App.session.data.subjects.forEach(s => { s.grades = {}; });
  App.session.profile.currentYear = document.getElementById("promote-next-year-select").value;

  persistSession();
  closePromoteModal();
  renderHeaderProfile();
  renderAll();
  toast("Año académico guardado en historial y promovido");
}

function renderHistory() {
  const wrap = document.getElementById("history-list");
  const list = App.session.data.archivedYears || [];
  if (list.length === 0) {
    wrap.innerHTML = `<div class="empty-box">Aún no has cerrado ningún año escolar. Usa "Cambiar Año / Promover" en el encabezado cuando termines tu año actual.</div>`;
    return;
  }

  wrap.innerHTML = list.map(yr => `
    <div class="bm-card" style="margin-bottom:1rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.8rem;">
        <div>
          <h3>🎓 ${escapeHTML(yr.yearName)}</h3>
          <small class="muted">${escapeHTML(yr.school || "")} · Cerrado el ${yr.archivedAt}</small>
        </div>
        <span class="avg-pill">Promedio Final: ${yr.finalAverage !== null ? `${yr.finalAverage} / ${yr.maxGrade}` : "N/A"}</span>
      </div>
      <div class="history-table-wrap">
        <table class="bm-table">
          <thead>
            <tr>
              <th>Materia</th>
              ${yr.terms.map(tm => `<th>${tm}</th>`).join("")}
              <th>Promedio</th>
            </tr>
          </thead>
          <tbody>
            ${yr.subjects.map(s => `
              <tr>
                <td>${s.emoji} ${escapeHTML(s.name)}</td>
                ${yr.terms.map(tm => `<td>${s.grades[tm] ?? "—"}</td>`).join("")}
                <td><strong>${s.average ?? "—"}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `).join("");
}

// ---------------- NOTES LIBRARY ----------------
function renderNotesLibrary() {
  const nbs = App.session.data.notebooks;
  if (!App.activeNotebookId && nbs.length > 0) App.activeNotebookId = nbs[0].id;
  const activeNb = nbs.find(n => n.id === App.activeNotebookId) || nbs[0];
  if (activeNb && (!App.activePageId || !activeNb.pages.some(p => p.id === App.activePageId))) {
    App.activePageId = activeNb.pages[0]?.id || null;
  }

  // Subject filter dropdown for new notebook
  const subSel = document.getElementById("new-nb-subject");
  subSel.innerHTML = App.session.data.subjects.map(s =>
    `<option value="${s.id}">${s.emoji} ${escapeHTML(s.name)}</option>`
  ).join("");

  const nbListEl = document.getElementById("notebooks-list");
  nbListEl.innerHTML = nbs.map(nb => {
    const sub = App.session.data.subjects.find(s => s.id === nb.subjectId);
    return `
      <div class="nb-item ${nb.id === activeNb?.id ? "active" : ""}" onclick="selectNotebook('${nb.id}')">
        <div>
          <strong>${escapeHTML(nb.title)}</strong>
          <small style="display:block; opacity:0.75;">${sub ? `${sub.emoji} ${escapeHTML(sub.name)}` : "General"} · ${nb.pages.length} págs</small>
        </div>
        ${nbs.length > 1 ? `<button class="icon-btn" onclick="event.stopPropagation(); deleteNotebook('${nb.id}')">✕</button>` : ""}
      </div>
    `;
  }).join("");

  const pagesEl = document.getElementById("pages-tabs");
  const editorTitle = document.getElementById("note-page-title");
  const editorBody = document.getElementById("note-page-content");

  if (!activeNb) {
    pagesEl.innerHTML = "";
    editorTitle.value = "";
    editorBody.value = "";
    return;
  }

  pagesEl.innerHTML = activeNb.pages.map(pg => `
    <button class="page-tab ${pg.id === App.activePageId ? "active" : ""}" onclick="selectNotePage('${pg.id}')">
      ${escapeHTML(pg.title || "Sin título")}
    </button>
  `).join("") + `<button class="page-tab add-pg" onclick="addNotePage()">+ Página</button>`;

  const activePg = activeNb.pages.find(p => p.id === App.activePageId);
  if (activePg) {
    editorTitle.value = activePg.title;
    editorBody.value = activePg.content;
    editorTitle.oninput = () => {
      activePg.title = editorTitle.value;
      persistSession();
      renderNotesLibrary();
    };
    editorBody.oninput = () => {
      activePg.content = editorBody.value;
      persistSession();
    };
  }
}

window.createNotebook = function() {
  const title = document.getElementById("new-nb-title").value.trim();
  const subjectId = document.getElementById("new-nb-subject").value;
  if (!title) return;
  const nb = {
    id: "nb_" + Date.now(),
    title,
    subjectId,
    pages: [{ id: "pg_" + Date.now(), title: "Página 1", content: "" }]
  };
  App.session.data.notebooks.push(nb);
  App.activeNotebookId = nb.id;
  App.activePageId = nb.pages[0].id;
  document.getElementById("new-nb-title").value = "";
  persistSession();
  renderNotesLibrary();
};

window.selectNotebook = function(id) {
  App.activeNotebookId = id;
  App.activePageId = null;
  renderNotesLibrary();
};

window.deleteNotebook = function(id) {
  App.session.data.notebooks = App.session.data.notebooks.filter(n => n.id !== id);
  if (App.activeNotebookId === id) App.activeNotebookId = null;
  persistSession();
  renderNotesLibrary();
};

window.selectNotePage = function(pgId) {
  App.activePageId = pgId;
  renderNotesLibrary();
};

window.addNotePage = function() {
  const nb = App.session.data.notebooks.find(n => n.id === App.activeNotebookId);
  if (!nb) return;
  const pg = { id: "pg_" + Date.now(), title: `Página ${nb.pages.length + 1}`, content: "" };
  nb.pages.push(pg);
  App.activePageId = pg.id;
  persistSession();
  renderNotesLibrary();
};

// ---------------- FOCUS MODE ----------------
function renderFocusSetup() {
  const list = document.getElementById("focus-subject-pills");
  const subs = App.session.data.subjects;
  if (!App.focusSubjectId && subs.length > 0) App.focusSubjectId = subs[0].id;

  list.innerHTML = subs.map(s => `
    <button class="focus-sub-pill ${s.id === App.focusSubjectId ? "active" : ""}"
      style="--pill-color:${s.color}" onclick="selectFocusSubject('${s.id}')">
      ${s.emoji} ${escapeHTML(s.name)}
    </button>
  `).join("");
  updateFocusDisplay();
}

window.selectFocusSubject = function(id) {
  App.focusSubjectId = id;
  renderFocusSetup();
};

function updateFocusDisplay() {
  const mins = String(Math.floor(App.focusSeconds / 60)).padStart(2, "0");
  const secs = String(App.focusSeconds % 60).padStart(2, "0");
  document.getElementById("focus-clock-display").textContent = `${mins}:${secs}`;
  const sub = App.session.data.subjects.find(s => s.id === App.focusSubjectId);
  document.getElementById("focus-active-label").textContent =
    App.focusModeType === "work"
      ? `Enfoque: ${sub ? `${sub.emoji} ${sub.name}` : "Estudio Libre"}`
      : "☕ Tiempo de Receso";
}

function toggleFocusTimer() {
  const btn = document.getElementById("focus-start-btn");
  if (App.focusRunning) {
    clearInterval(App.focusTimer);
    App.focusRunning = false;
    btn.textContent = "Reanudar";
  } else {
    App.focusRunning = true;
    btn.textContent = "Pausar";
    App.focusTimer = setInterval(() => {
      if (App.focusSeconds > 0) {
        App.focusSeconds--;
        if (App.focusModeType === "work" && App.focusSeconds % 60 === 0) {
          App.session.data.focusMinutesToday = (App.session.data.focusMinutesToday || 0) + 1;
          persistSession();
        }
        updateFocusDisplay();
      } else {
        clearInterval(App.focusTimer);
        App.focusRunning = false;
        playBell();
        if (App.focusModeType === "work") {
          App.focusModeType = "break";
          App.focusSeconds = (parseInt(document.getElementById("focus-break-mins").value) || 5) * 60;
          toast("¡Bloque completado! Inicia tu receso.");
        } else {
          App.focusModeType = "work";
          App.focusSeconds = (parseInt(document.getElementById("focus-work-mins").value) || 25) * 60;
          toast("Receso terminado. Listo para volver a estudiar.");
        }
        btn.textContent = t("startFocus");
        updateFocusDisplay();
      }
    }, 1000);
  }
}

function resetFocusTimer() {
  clearInterval(App.focusTimer);
  App.focusRunning = false;
  App.focusModeType = "work";
  App.focusSeconds = (parseInt(document.getElementById("focus-work-mins").value) || 25) * 60;
  document.getElementById("focus-start-btn").textContent = t("startFocus");
  updateFocusDisplay();
}

function playBell() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch (_) {}
}

// ---------------- +50 WIDGETS ENGINE ----------------
function renderDesktopWidgets() {
  const grid = document.getElementById("desktop-widgets-grid");
  const activeIds = App.session.data.activeWidgets || [];
  if (activeIds.length === 0) {
    grid.innerHTML = `<div class="empty-box">No hay widgets activos. Ve a <strong>Widgets (+50)</strong> en el menú lateral para personalizar tu escritorio.</div>`;
    return;
  }
  grid.innerHTML = activeIds.map(id => {
    const def = WIDGET_CATALOG.find(w => w.id === id);
    if (!def) return "";
    return `
      <div class="widget-box">
        <div class="widget-head">
          <span>${def.icon} ${def.title}</span>
          <button class="icon-btn" onclick="toggleWidget('${def.id}')" title="Quitar del escritorio">✕</button>
        </div>
        <div class="widget-body">${buildWidgetInner(def)}</div>
      </div>
    `;
  }).join("");
  updateClocks();
}

function buildWidgetInner(def) {
  const sys = getSystem();
  switch (def.type) {
    case "gpa":
      return `<div class="big-stat">${calcOverallGPA()}</div><small class="muted">${App.session.data.subjects.length} materias activas</small>`;
    case "clock":
      return `<div class="big-stat live-clock-val">00:00:00</div><small class="muted live-date-val">---</small>`;
    case "pomodoro":
      return `<div class="big-stat" id="mini-pomo-val">${String(Math.floor(App.focusSeconds / 60)).padStart(2, "0")}:${String(App.focusSeconds % 60).padStart(2, "0")}</div>
              <button class="bm-btn sm" onclick="toggleFocusTimer()">Iniciar / Pausar</button>`;
    case "todo":
      const todos = App.session.data.todos || [];
      return `
        <div class="mini-list">
          ${todos.map(td => `
            <label class="todo-row ${td.done ? "done" : ""}">
              <input type="checkbox" ${td.done ? "checked" : ""} onchange="toggleTodo('${td.id}')">
              <span>${escapeHTML(td.text)}</span>
              <button class="icon-btn" onclick="delTodo('${td.id}')">✕</button>
            </label>
          `).join("")}
        </div>
        <form onsubmit="addTodo(event)" style="display:flex; gap:0.35rem; margin-top:0.5rem;">
          <input class="bm-input sm" placeholder="Nueva tarea..." required>
          <button class="bm-btn sm">+</button>
        </form>`;
    case "subjects":
      return App.session.data.subjects.map(s => {
        const a = calcSubjectAvg(s);
        return `<div class="row-between"><span>${s.emoji} ${escapeHTML(s.name)}</span><strong>${a !== null ? a : "—"}</strong></div>`;
      }).join("") || "<small class='muted'>Sin materias</small>";
    case "calc":
      return `
        <input id="w-calc-inp" class="bm-input sm" placeholder="Ej: (45*3)/5 + sqrt(16)">
        <div style="display:flex; gap:0.4rem; margin-top:0.4rem;">
          <button class="bm-btn sm" onclick="evalMiniCalc()">Calcular =</button>
          <strong id="w-calc-out" style="align-self:center;">0</strong>
        </div>`;
    case "rule3":
      return `
        <div class="grid-3">
          <input id="r3-a" type="number" class="bm-input sm" placeholder="A">
          <input id="r3-b" type="number" class="bm-input sm" placeholder="B">
          <input id="r3-c" type="number" class="bm-input sm" placeholder="C">
        </div>
        <div style="margin-top:0.4rem; display:flex; justify-content:space-between;">
          <button class="bm-btn sm" onclick="calcRule3()">X = (B·C)/A</button>
          <strong id="r3-res">X = —</strong>
        </div>`;
    case "quadratic":
      return `
        <div class="grid-3">
          <input id="qd-a" type="number" class="bm-input sm" placeholder="a">
          <input id="qd-b" type="number" class="bm-input sm" placeholder="b">
          <input id="qd-c" type="number" class="bm-input sm" placeholder="c">
        </div>
        <div style="margin-top:0.4rem; display:flex; justify-content:space-between;">
          <button class="bm-btn sm" onclick="calcQuad()">Resolver</button>
          <small id="qd-res">x₁, x₂</small>
        </div>`;
    case "gradeneeded":
      return `
        <div class="grid-2">
          <input id="gn-curr" type="number" step="0.1" class="bm-input sm" placeholder="Actual">
          <input id="gn-goal" type="number" step="0.1" class="bm-input sm" placeholder="Meta (${sys.maxGrade})">
        </div>
        <div style="margin-top:0.4rem; display:flex; justify-content:space-between;">
          <button class="bm-btn sm" onclick="calcGradeNeeded()">Calcular</button>
          <strong id="gn-res">—</strong>
        </div>`;
    case "scratchpad":
      return `<textarea class="bm-input sm" rows="4" placeholder="Escribe notas rápidas..." oninput="App.session.data.scratchpad=this.value;persistSession()">${escapeHTML(App.session.data.scratchpad || "")}</textarea>`;
    case "countdown":
      const days = Math.max(0, Math.ceil((new Date(App.session.data.examDate) - Date.now()) / 86400000));
      return `<div class="big-stat">${days} días</div>
              <input type="date" class="bm-input sm" value="${App.session.data.examDate}" onchange="App.session.data.examDate=this.value;persistSession();renderDesktopWidgets()">`;
    case "streak":
      return `<div class="big-stat">🔥 ${App.session.data.streakDays || 1} días</div><button class="bm-btn sm" onclick="App.session.data.streakDays=(App.session.data.streakDays||1)+1;persistSession();renderDesktopWidgets()">+ Registrar Día</button>`;
    case "water":
      return `<div class="big-stat">💧 ${App.session.data.waterCups || 0} / 8</div><button class="bm-btn sm" onclick="App.session.data.waterCups=(App.session.data.waterCups||0)+1;persistSession();renderDesktopWidgets()">+1 Vaso</button>`;
    case "counter_read":
      return `<div class="big-stat">📖 ${App.session.data.readPages || 0} págs</div><button class="bm-btn sm" onclick="App.session.data.readPages=(App.session.data.readPages||0)+5;persistSession();renderDesktopWidgets()">+5 Páginas</button>`;
    case "stopwatch":
      return `<div class="big-stat" id="sw-val">${App.swSeconds}s</div>
              <button class="bm-btn sm" onclick="toggleSW()">Iniciar/Parar</button>
              <button class="bm-btn sm ghost" onclick="App.swSeconds=0;document.getElementById('sw-val').textContent='0s'">Reset</button>`;
    case "quick5":
      return `<div class="big-stat" id="q5-val">${Math.floor(App.quick5Seconds/60)}:${String(App.quick5Seconds%60).padStart(2,"0")}</div>
              <button class="bm-btn sm" onclick="startQuick5()">Iniciar 5m</button>`;
    case "wordcount":
      return `<textarea class="bm-input sm" rows="2" placeholder="Pega tu texto..." oninput="document.getElementById('wc-out').textContent=this.value.trim()?this.value.trim().split(/\s+/).length+' palabras':'0 palabras'"></textarea><strong id="wc-out">0 palabras</strong>`;
    case "tempconv":
      return `<input type="number" class="bm-input sm" placeholder="°C" oninput="const c=parseFloat(this.value);document.getElementById('tc-out').textContent=isNaN(c)?'—':((c*9/5+32).toFixed(1)+'°F | '+(c+273.15).toFixed(1)+'K')"><strong id="tc-out">—</strong>`;
    case "ohm":
      return `<div class="grid-2"><input id="ohm-i" type="number" class="bm-input sm" placeholder="I (Amp)"><input id="ohm-r" type="number" class="bm-input sm" placeholder="R (Ω)"></div>
              <button class="bm-btn sm" style="margin-top:0.35rem;" onclick="document.getElementById('ohm-out').textContent=((parseFloat(document.getElementById('ohm-i').value)||0)*(parseFloat(document.getElementById('ohm-r').value)||0)).toFixed(2)+' V'">Calcular V</button> <strong id="ohm-out">—</strong>`;
    case "kinematics":
      return `<div class="grid-2"><input id="kin-v" type="number" class="bm-input sm" placeholder="v (m/s)"><input id="kin-t" type="number" class="bm-input sm" placeholder="t (s)"></div>
              <button class="bm-btn sm" style="margin-top:0.35rem;" onclick="document.getElementById('kin-out').textContent=((parseFloat(document.getElementById('kin-v').value)||0)*(parseFloat(document.getElementById('kin-t').value)||0)).toFixed(2)+' m'">Distancia</button> <strong id="kin-out">—</strong>`;
    case "percent":
      return `<div class="grid-2"><input id="pct-p" type="number" class="bm-input sm" placeholder="%"><input id="pct-n" type="number" class="bm-input sm" placeholder="Total"></div>
              <button class="bm-btn sm" style="margin-top:0.35rem;" onclick="document.getElementById('pct-out').textContent=(((parseFloat(document.getElementById('pct-p').value)||0)/100)*(parseFloat(document.getElementById('pct-n').value)||0)).toFixed(2)">Calcular</button> <strong id="pct-out">—</strong>`;
    case "binary":
      return `<input type="number" class="bm-input sm" placeholder="Número Decimal" oninput="const n=parseInt(this.value);document.getElementById('bin-out').textContent=isNaN(n)?'—':'BIN: '+n.toString(2)+' | HEX: '+n.toString(16).toUpperCase()"><small id="bin-out">—</small>`;
    case "dice":
      return `<div class="big-stat" id="dice-out">🎲 —</div><button class="bm-btn sm" onclick="document.getElementById('dice-out').textContent='🎲 '+(Math.floor(Math.random()*6)+1)">Lanzar Dado</button>`;
    case "passgen":
      return `<code id="pg-out" style="display:block;margin-bottom:0.4rem;">••••••••••••</code><button class="bm-btn sm" onclick="document.getElementById('pg-out').textContent=Math.random().toString(36).slice(2,8)+Math.random().toString(36).toUpperCase().slice(2,8)+'!#'">Generar Clave</button>`;
    case "quote":
      return `<p style="font-style:italic; font-size:0.86rem;">“Study comfortably, study better. La constancia vence al talento cuando el talento no estudia.”</p>`;
    case "physics":
      return `<small>F = m·a &nbsp;|&nbsp; E = m·c² &nbsp;|&nbsp; v = d/t &nbsp;|&nbsp; P = W/t &nbsp;|&nbsp; V = I·R</small>`;
    case "mathformulas":
      return `<small>a² + b² = c² &nbsp;|&nbsp; sen²θ + cos²θ = 1 &nbsp;|&nbsp; A = πr²</small>`;
    case "periodic":
      return `<small>1 H (1.008) · 6 C (12.01) · 7 N (14.01) · 8 O (16.00) · 26 Fe (55.85) · 79 Au (196.97)</small>`;
    case "whitenoise":
      return `<button class="bm-btn sm" onclick="toggleWhiteNoise()">🎧 Activar / Detener Ruido Blanco</button>`;
    case "focusstat":
      return `<div class="big-stat">${App.session.data.focusMinutesToday || 0} min</div><small class="muted">Tiempo enfocado acumulado</small>`;
    case "booksstat":
      return `<div class="big-stat">${App.session.data.notebooks.length}</div><small class="muted">Cuadernos en biblioteca</small>`;
    default:
      return `<small class="muted">${def.cat} · Herramienta rápida activa en tu escritorio Black Method.</small>`;
  }
}

// Widget helper actions
window.evalMiniCalc = function() {
  const expr = document.getElementById("w-calc-inp").value.replace(/[^0-9+\-*/().\s]/g, "");
  try { document.getElementById("w-calc-out").textContent = Function('"use strict";return (' + expr + ')')(); }
  catch (_) { document.getElementById("w-calc-out").textContent = "Error"; }
};
window.calcRule3 = function() {
  const a = parseFloat(document.getElementById("r3-a").value), b = parseFloat(document.getElementById("r3-b").value), c = parseFloat(document.getElementById("r3-c").value);
  if (!a) return;
  document.getElementById("r3-res").textContent = "X = " + ((b * c) / a).toFixed(2);
};
window.calcQuad = function() {
  const a = parseFloat(document.getElementById("qd-a").value), b = parseFloat(document.getElementById("qd-b").value), c = parseFloat(document.getElementById("qd-c").value);
  const d = b*b - 4*a*c;
  if (!a || d < 0) { document.getElementById("qd-res").textContent = "Sin raíz real"; return; }
  const x1 = ((-b + Math.sqrt(d)) / (2*a)).toFixed(2), x2 = ((-b - Math.sqrt(d)) / (2*a)).toFixed(2);
  document.getElementById("qd-res").textContent = `x₁=${x1}, x₂=${x2}`;
};
window.calcGradeNeeded = function() {
  const curr = parseFloat(document.getElementById("gn-curr").value) || 0;
  const goal = parseFloat(document.getElementById("gn-goal").value) || 0;
  document.getElementById("gn-res").textContent = Math.max(0, (goal * 2 - curr)).toFixed(2);
};
window.addTodo = function(e) {
  e.preventDefault();
  const inp = e.target.querySelector("input");
  App.session.data.todos.push({ id: "td_" + Date.now(), text: inp.value.trim(), done: false });
  persistSession(); renderDesktopWidgets();
};
window.toggleTodo = function(id) {
  const td = App.session.data.todos.find(x => x.id === id);
  if (td) td.done = !td.done;
  persistSession(); renderDesktopWidgets();
};
window.delTodo = function(id) {
  App.session.data.todos = App.session.data.todos.filter(x => x.id !== id);
  persistSession(); renderDesktopWidgets();
};
window.toggleSW = function() {
  if (App.swInterval) { clearInterval(App.swInterval); App.swInterval = null; }
  else { App.swInterval = setInterval(() => { App.swSeconds++; const el = document.getElementById("sw-val"); if (el) el.textContent = App.swSeconds + "s"; }, 1000); }
};
window.startQuick5 = function() {
  clearInterval(App.quick5Interval);
  App.quick5Seconds = 300;
  App.quick5Interval = setInterval(() => {
    if (App.quick5Seconds > 0) {
      App.quick5Seconds--;
      const el = document.getElementById("q5-val");
      if (el) el.textContent = `${Math.floor(App.quick5Seconds/60)}:${String(App.quick5Seconds%60).padStart(2,"0")}`;
    } else { clearInterval(App.quick5Interval); playBell(); }
  }, 1000);
};
window.toggleWhiteNoise = function() {
  if (App.noiseNode) { App.noiseNode.stop(); App.noiseNode = null; toast("Ruido blanco detenido"); return; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.04;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true; src.connect(ctx.destination); src.start();
  App.noiseNode = src;
  toast("Ruido blanco activado");
};

// ---------------- WIDGETS & THEMES GALLERIES ----------------
function renderWidgetsGallery() {
  const active = App.session.data.activeWidgets || [];
  const q = (document.getElementById("widget-search")?.value || "").toLowerCase();
  const grid = document.getElementById("widgets-gallery-grid");
  grid.innerHTML = WIDGET_CATALOG.filter(w => w.title.toLowerCase().includes(q) || w.cat.toLowerCase().includes(q)).map(w => {
    const isOn = active.includes(w.id);
    return `
      <div class="gallery-card ${isOn ? "selected" : ""}" onclick="toggleWidget('${w.id}')">
        <div style="font-size:1.5rem;">${w.icon}</div>
        <strong>${w.title}</strong>
        <small class="muted">${w.cat}</small>
        <span class="pill-state">${isOn ? "✓ Activo" : "+ Añadir"}</span>
      </div>
    `;
  }).join("");
}

window.toggleWidget = function(id) {
  const list = App.session.data.activeWidgets || [];
  const idx = list.indexOf(id);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(id);
  App.session.data.activeWidgets = list;
  persistSession();
  renderWidgetsGallery();
  renderDesktopWidgets();
};

function renderThemesGallery() {
  const current = App.session.profile.theme || "noir-pure";
  const grid = document.getElementById("themes-gallery-grid");
  grid.innerHTML = THEMES.map(th => `
    <div class="theme-card ${th.id === current ? "selected" : ""}"
      style="background:${th.bg}; color:${th.text}; border:2px solid ${th.id === current ? th.accent : th.border}"
      onclick="applyTheme('${th.id}'); renderThemesGallery();">
      <div class="theme-swatches">
        <span style="background:${th.surface}"></span>
        <span style="background:${th.accent}"></span>
        <span style="background:${th.muted}"></span>
      </div>
      <strong>${th.name}</strong>
    </div>
  `).join("");
}

function updateClocks() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString();
  const dateStr = now.toLocaleDateString(App.lang, { weekday: "short", day: "numeric", month: "short" });
  document.querySelectorAll(".live-clock-val").forEach(el => el.textContent = timeStr);
  document.querySelectorAll(".live-date-val").forEach(el => el.textContent = dateStr);
}

function escapeHTML(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
