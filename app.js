// =====================================================================
//  DPB20042 Management Information System – Course Platform
//  Modules: Login (Lecturer / Student), Dashboard, Announcements,
//           Notes, Quiz (with timer), Attendance, Students
//  Data stored in Firebase Realtime Database (shared across devices).
//  Fill in FIREBASE_CONFIG below with your own project credentials.
// =====================================================================

// ---------------------------------------------------------------- Firebase config
// Get these values from your Firebase project:
// Firebase Console → Project Settings → "Your apps" → SDK setup and configuration
const FIREBASE_CONFIG = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT.firebaseapp.com",
  databaseURL:       "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId:        "YOUR_PROJECT",
  storageBucket:    "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:            "YOUR_APP_ID",
};

const FIREBASE_ENABLED = FIREBASE_CONFIG.databaseURL !== "https://YOUR_PROJECT-default-rtdb.firebaseio.com";

// ---------------------------------------------------------------- constants
const STORAGE_KEY = "dpb20042-mis-platform";
const LECTURER_PASSWORD = "lecturer123"; // change this
const STATUSES = ["present", "late", "absent", "excused"];
const COURSE = { code: "DPB20042", name: "Management Information System" };

// ---------------------------------------------------------------- helpers
const $ = (sel) => document.querySelector(sel);
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function toISO(d) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return toISO(d); }
function fmtDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function fmtDateTime(ts) {
  return new Date(ts).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }

function toast(msg) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 1800);
}

// ---------------------------------------------------------------- data
let db = null;

function seed() {
  const students = [
    ["S001", "Ali Ahmad"], ["S002", "Siti Aminah"], ["S003", "John Tan"], ["S004", "Mei Ling"],
    ["S005", "Kumar Raj"], ["S006", "Nurul Huda"], ["S007", "Jason Lee"], ["S008", "Farah Izzati"],
  ].map(([id, name]) => ({ id, name }));

  const sessions = [
    { id: "w1", date: daysAgo(21), title: "Week 1 – Introduction to Information Systems", code: newCode(), open: false },
    { id: "w2", date: daysAgo(14), title: "Week 2 – Information Systems in Organisations", code: newCode(), open: false },
    { id: "w3", date: daysAgo(7), title: "Week 3 – Data and Knowledge Management", code: newCode(), open: false },
  ];
  const pattern = { w1: "ppppplpp", w2: "pappplpe", w3: "plapppap" };
  const map = { p: "present", l: "late", a: "absent", e: "excused" };
  const attendance = {};
  sessions.forEach((s) => {
    attendance[s.id] = {};
    students.forEach((st, i) => { attendance[s.id][st.id] = { status: map[pattern[s.id][i]], note: "" }; });
  });
  attendance.w2.S002.note = "Medical leave slip pending";

  const notes = [
    {
      chapter: "Chapter 1: Introduction to Information Systems",
      title: "Data, Information and Knowledge",
      content:
        "• Data – raw facts with no meaning yet (e.g. 85, Ali, 12/03).\n" +
        "• Information – data that has been processed and organised so it is meaningful.\n" +
        "• Knowledge – understanding gained from information and experience.\n\n" +
        "Characteristics of good information: accurate, timely, relevant, complete, reliable and cost-effective.",
    },
    {
      chapter: "Chapter 1: Introduction to Information Systems",
      title: "Components of an Information System",
      content:
        "1. Hardware – physical devices.\n2. Software – programs.\n3. Data – stored facts.\n" +
        "4. Procedures – rules for using the system.\n5. People – users, IT staff.\n6. Network – connects devices.",
    },
    {
      chapter: "Chapter 2: Information Systems in Organisations",
      title: "Types of Information Systems",
      content:
        "• TPS – records daily routine transactions.\n• MIS – summary reports for middle managers.\n" +
        "• DSS – helps analyse 'what-if' situations.\n• ESS – dashboards for senior management.",
    },
    {
      chapter: "Chapter 3: Data and Knowledge Management",
      title: "Database and DBMS",
      content:
        "A database is an organised collection of related data.\n" +
        "A DBMS is software used to create, store, update and retrieve data.\n\n" +
        "Benefits: reduces redundancy, improves integrity, better security, easier sharing.",
    },
    {
      chapter: "Chapter 4: Telecommunications, Internet and E-Business",
      title: "E-Commerce Models",
      content:
        "• B2C – Business to Consumer.\n• B2B – Business to Business.\n• C2C – Consumer to Consumer.\n• G2C – Government to Citizen.",
    },
    {
      chapter: "Chapter 5: Ethics, Privacy and Information Security",
      title: "Threats and Controls",
      content:
        "Threats: viruses, malware, phishing, hacking, human error.\n\n" +
        "Controls: strong passwords, firewalls, antivirus, encryption, regular backups.\n\n" +
        "Ethical issues: privacy, intellectual property, accuracy of information.",
    },
  ].map((n, i) => ({ id: uid(), created: daysAgo(20 - i * 3), ...n }));

  const quizzes = [
    {
      id: "q1",
      title: "Quiz 1 – Introduction to Information Systems",
      chapter: "Chapter 1",
      published: true,
      timeLimitMins: 5,
      questions: [
        { q: "What does MIS stand for?", options: ["Management Information System", "Main Internet Service", "Multiple Input System", "Managed Interface Software"], answer: 0 },
        { q: "Which shows the correct order?", options: ["Information → Data → Knowledge", "Data → Information → Knowledge", "Knowledge → Data → Information", "Data → Knowledge → Information"], answer: 1 },
        { q: "Which IS component refers to the physical equipment?", options: ["Software", "People", "Hardware", "Procedures"], answer: 2 },
        { q: "Which system records day-to-day routine transactions?", options: ["DSS", "ESS", "TPS", "MIS"], answer: 2 },
        { q: "Executive Support Systems (ESS) are mainly used by…", options: ["Operational staff", "Middle managers", "Senior / strategic managers", "Customers"], answer: 2 },
      ],
    },
  ];
  const results = [
    { quizId: "q1", studentId: "S001", score: 5, total: 5, date: daysAgo(15) },
    { quizId: "q1", studentId: "S003", score: 3, total: 5, date: daysAgo(15) },
    { quizId: "q1", studentId: "S004", score: 4, total: 5, date: daysAgo(14) },
  ];

  const announcements = [
    {
      id: uid(),
      title: "Welcome to DPB20042!",
      body: "Welcome to Management Information Systems. Please check the Notes section for Chapter 1 materials and attempt Quiz 1 before our next class.",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
    },
  ];

  return { students, sessions, attendance, notes, quizzes, results, announcements };
}

// ---------------------------------------------------------------- Firebase sync
let firebaseDB = null;

function initFirebase() {
  if (!FIREBASE_ENABLED) return;
  try {
    firebase.initializeApp(FIREBASE_CONFIG);
    firebaseDB = firebase.database();
    const ref = firebaseDB.ref("mis-platform");
    ref.on("value", (snapshot) => {
      const val = snapshot.val();
      if (val && val.students) {
        db = val;
        // Ensure new fields exist on old data
        if (!db.announcements) db.announcements = [];
        db.quizzes.forEach((q) => { if (q.timeLimitMins === undefined) q.timeLimitMins = 0; });
        render(); renderGoose();
      } else {
        // First run: push seed data to Firebase
        db = seed();
        ref.set(db);
      }
    });
  } catch (e) {
    console.warn("Firebase init failed, using localStorage:", e);
    firebaseDB = null;
    loadLocalStorage();
  }
}

function loadLocalStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.students) {
      db = saved;
      if (!db.announcements) db.announcements = [];
      db.quizzes.forEach((q) => { if (q.timeLimitMins === undefined) q.timeLimitMins = 0; });
      return;
    }
  } catch (e) { /* ignore */ }
  db = seed();
  saveLocal();
}

function saveLocal() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (e) { /* ignore */ }
}

function save() {
  if (FIREBASE_ENABLED && firebaseDB) {
    firebaseDB.ref("mis-platform").set(db).catch((e) => console.warn("Firebase write error:", e));
  } else {
    saveLocal();
  }
}

// ---------------------------------------------------------------- data queries
const rec = (sid, stid) => (db.attendance[sid] && db.attendance[sid][stid]) || { status: "", note: "" };
function setRec(sid, stid, changes) {
  if (!db.attendance[sid]) db.attendance[sid] = {};
  db.attendance[sid][stid] = { ...rec(sid, stid), ...changes };
  save();
}
const attended = (st) => st === "present" || st === "late";
function sessionRate(s) {
  return pct(db.students.filter((st) => attended(rec(s.id, st.id).status)).length, db.students.length);
}
function studentRate(stid) {
  if (!db.sessions.length) return null;
  return pct(db.sessions.filter((s) => attended(rec(s.id, stid).status)).length, db.sessions.length);
}
function bestResult(quizId, stid) {
  const rs = db.results.filter((r) => r.quizId === quizId && r.studentId === stid);
  if (!rs.length) return null;
  return rs.reduce((a, b) => (b.score / b.total > a.score / a.total ? b : a));
}
function studentQuizAvg(stid) {
  const best = db.quizzes.map((q) => bestResult(q.id, stid)).filter(Boolean);
  if (!best.length) return null;
  return Math.round(best.reduce((s, r) => s + (r.score / r.total) * 100, 0) / best.length);
}
const studentName = (id) => (db.students.find((s) => s.id === id) || { name: id }).name;
const sortedSessions = () => [...db.sessions].sort((a, b) => a.date.localeCompare(b.date));

// ---------------------------------------------------------------- state
let user = null;
try { user = JSON.parse(sessionStorage.getItem("mis-user")); } catch (e) { /* ignore */ }
let view = user ? (user.role === "lecturer" ? "dashboard" : "home") : null;
let loginTab = "student";
const ui = {
  selSession: null, editingNote: null, noteSearch: "", noteChapter: "",
  draft: null, resultsQuiz: null, taking: null, lastAttempt: null,
  editingAnn: null,
  // timer state
  timerEnd: null, timerInterval: null,
};

const NAV = {
  lecturer: [["dashboard", "Dashboard"], ["announcements", "Announcements"], ["attendance", "Attendance"], ["notes", "Notes"], ["quizzes", "Quizzes"], ["students", "Students"]],
  student:  [["home", "Home"], ["announcements", "Announcements"], ["notes", "Notes"], ["squizzes", "Quizzes"], ["myattendance", "My Attendance"], ["quest", "MIS Quest"]],
};

// ---------------------------------------------------------------- render
const app = $("#app");

function render() {
  if (!db) { app.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;color:#6b7280">Loading…</div>`; return; }
  if (!user) { app.innerHTML = loginView(); return; }
  if (user.role === "student" && !db.students.some((s) => s.id === user.id)) { logout(); return; }
  const titles = Object.fromEntries([...NAV.lecturer, ...NAV.student]);
  app.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand">
          <span class="course-badge">${COURSE.code}</span>
          <strong><span class="brand-ico">🚀</span> MIS Platform</strong>
          <small>${COURSE.name}</small>
        </div>
        <nav>
          ${NAV[user.role].map(([v, label]) => `<button class="nav-btn ${view === v ? "active" : ""}" data-act="nav" data-view="${v}"><span class="nav-ico">${NAV_ICON[v] || "⭐"}</span>${label}</button>`).join("")}
        </nav>
        <div class="user-box">
          <span class="avatar">${esc(initials(user.name))}</span>
          <div><strong>${esc(user.name)}</strong>${user.role === "lecturer" ? "Lecturer" : "Student · " + esc(user.id)}</div>
          <button class="btn ghost small" data-act="logout">👋 Log out</button>
        </div>
      </aside>
      <main class="main">
        <header class="page-head"><h1><span class="head-ico">${NAV_ICON[view] || "⭐"}</span>${view === "home" ? `${greeting()}, ${esc(user.name.split(" ")[0])}! <span class="wave">👋</span>` : titles[view]}</h1><p>${COURSE.code} · ${COURSE.name}${!FIREBASE_ENABLED ? " · <span style='color:var(--late)'>Local storage mode — set up Firebase to share across devices</span>" : ""}</p></header>
        ${VIEWS[view]()}
      </main>
    </div>`;
}

// ---------------------------------------------------------------- login
function loginView() {
  return `
  <div class="login-wrap">
    <span class="login-deco">📚</span><span class="login-deco">💡</span><span class="login-deco">🧠</span><span class="login-deco">🏆</span><span class="login-deco">💻</span>
    <div class="login-card">
    <span class="login-mascot">👋</span>
    <span class="course-badge">${COURSE.code}</span>
    <h1>${COURSE.name}</h1>
    <p class="sub">Notes, quizzes & attendance — all in one fun place ✨</p>
    <div class="tabs">
      <button class="${loginTab === "student" ? "active" : ""}" data-act="loginTab" data-tab="student">🎒 Student</button>
      <button class="${loginTab === "lecturer" ? "active" : ""}" data-act="loginTab" data-tab="lecturer">👩‍🏫 Lecturer</button>
    </div>
    <form data-form="login" class="stack">
      ${loginTab === "student"
        ? `<label class="field">Student ID<input type="text" name="id" placeholder="e.g. S001" required autofocus></label>`
        : `<label class="field">Lecturer password<input type="password" name="pw" required autofocus></label>`}
      <p class="error" id="loginError"></p>
      <button class="btn" type="submit">Let's go! 🚀</button>
    </form>
    <p class="hint">Demo: student ID <b>S001</b> · lecturer password <b>${LECTURER_PASSWORD}</b></p>
  </div></div>`;
}

function doLogin(form) {
  const err = $("#loginError");
  if (loginTab === "student") {
    const id = form.elements.id.value.trim().toUpperCase();
    const st = db.students.find((s) => s.id.toUpperCase() === id);
    if (!st) { err.textContent = "Student ID not found. Ask your lecturer to register you."; return; }
    user = { role: "student", id: st.id, name: st.name };
    view = "home";
  } else {
    if (form.elements.pw.value !== LECTURER_PASSWORD) { err.textContent = "Wrong password."; return; }
    user = { role: "lecturer", name: "Course Lecturer" };
    view = "dashboard";
  }
  try { sessionStorage.setItem("mis-user", JSON.stringify(user)); } catch (e) { /* ignore */ }
  render(); renderGoose();
}
function logout() {
  user = null; view = null; ui.taking = null; ui.lastAttempt = null;
  clearTimer();
  try { sessionStorage.removeItem("mis-user"); } catch (e) { /* ignore */ }
  render(); renderGoose();
}

// ---------------------------------------------------------------- shared pieces
// ---- fun extras: emoji icons, greeting, confetti
const NAV_ICON = {
  dashboard: "📊", announcements: "📣", attendance: "✅", notes: "📚", quizzes: "🧠",
  students: "🎓", home: "🏠", squizzes: "🧠", myattendance: "📅", quest: "⚔️",
};
const CARD_ICON = [
  [/student/i, "🎓"], [/session/i, "🗓️"], [/attendance|rate/i, "📈"], [/note/i, "📚"],
  [/quiz score|average/i, "⭐"], [/quiz/i, "🧠"], [/present/i, "🙋"], [/late/i, "⏰"],
  [/absent/i, "😴"], [/excused/i, "📝"], [/announce/i, "📣"],
];
const cardIcon = (label) => (CARD_ICON.find(([re]) => re.test(label)) || [, "✨"])[1];
const initials = (name) => String(name || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
function scoreMessage(p) {
  if (p === 100) return "🏆 Perfect score! You're an MIS legend!";
  if (p >= 80) return "🎉 Awesome work!";
  if (p >= 50) return "👍 Nice try — review the notes and go again!";
  return "💪 Keep practicing — you've got this!";
}
function confetti() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#7b5cff", "#ff5fa2", "#3db8ff", "#20c997", "#ffc53d", "#ff6b5b"];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement("div");
    p.className = "confetti-piece";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
    p.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4000);
  }
}

function card(label, value, color = "") {
  return `<div class="card ${color}"><span class="card-ico">${cardIcon(label)}</span><span class="card-label">${label}</span><span class="card-value">${value}</span></div>`;
}
function barChart(items) {
  if (!items.length) return `<p class="empty">No data yet.</p>`;
  return `<div class="chart">${items.map((it) => `
    <div class="bar-wrap" title="${esc(it.title)}">
      <span class="bar-val">${it.value}%</span>
      <div class="bar ${it.value < 80 ? "low" : ""}" style="height:${it.value}%"></div>
      <span class="bar-label">${esc(it.label)}</span>
    </div>`).join("")}</div>`;
}
const statusPill = (st) => (st ? `<span class="pill ${st}">${cap(st)}</span>` : `<span class="pill">Not marked</span>`);

// ================================================================ AI INSIGHTS (Lecturer)
function aiInsights() {
  const sess = sortedSessions();
  if (!db.students.length) return "";
  const insights = [];

  // 1. Attendance trend
  if (sess.length >= 2) {
    const last2 = sess.slice(-2).map(sessionRate);
    const diff = last2[1] - last2[0];
    if (diff <= -10) insights.push({ icon: "📉", level: "warn", text: `Attendance dropped by <strong>${Math.abs(diff)}%</strong> in the last session. Consider following up with absent students.` });
    else if (diff >= 10) insights.push({ icon: "📈", level: "good", text: `Great — attendance rose by <strong>${diff}%</strong> since the last session! Keep the momentum. 🎉` });
  }

  // 2. At-risk students
  const atRisk = db.students.filter((s) => { const r = studentRate(s.id); return r !== null && r < 80; });
  if (atRisk.length > 0) {
    insights.push({ icon: "⚠️", level: "warn", text: `<strong>${atRisk.length} student${atRisk.length > 1 ? "s are" : " is"}</strong> below the 80% attendance threshold: ${atRisk.map((s) => esc(s.name)).join(", ")}.` });
  } else if (sess.length > 0) {
    insights.push({ icon: "✅", level: "good", text: "All students are above the 80% attendance threshold. Excellent class engagement!" });
  }

  // 3. Quiz engagement
  const publishedQ = db.quizzes.filter((q) => q.published);
  if (publishedQ.length > 0) {
    const attempted = db.students.filter((s) => publishedQ.some((q) => bestResult(q.id, s.id)));
    const pctAttempt = pct(attempted.length, db.students.length);
    if (pctAttempt < 50) {
      insights.push({ icon: "📝", level: "warn", text: `Only <strong>${pctAttempt}%</strong> of students have attempted at least one quiz. Consider reminding the class! 🔔` });
    } else if (pctAttempt === 100) {
      insights.push({ icon: "🏆", level: "good", text: "Every student has attempted at least one quiz — 100% engagement! That's amazing." });
    }

    // 4. Hard quiz detector
    publishedQ.forEach((q) => {
      const qResults = db.results.filter((r) => r.quizId === q.id);
      if (qResults.length >= 3) {
        const avg = Math.round(qResults.reduce((s, r) => s + (r.score / r.total) * 100, 0) / qResults.length);
        if (avg < 50) insights.push({ icon: "🧠", level: "info", text: `<strong>${esc(q.title)}</strong> has an average score of only <strong>${avg}%</strong>. Students may need a revision session on this topic.` });
        else if (avg === 100) insights.push({ icon: "🌟", level: "good", text: `Everyone scored 100% on <strong>${esc(q.title)}</strong>! Perfect mastery. 🎉` });
      }
    });
  }

  // 5. Notes coverage
  const chapters = [...new Set(db.notes.map((n) => n.chapter))];
  if (db.notes.length === 0) {
    insights.push({ icon: "📚", level: "info", text: "No notes published yet. Students benefit greatly from having reading materials available before quizzes." });
  } else if (chapters.length >= 4) {
    insights.push({ icon: "📚", level: "good", text: `You've published notes across <strong>${chapters.length} chapters</strong> — great resource coverage!` });
  }

  // 6. Orphan quiz
  const unpublished = db.quizzes.filter((q) => !q.published);
  if (unpublished.length > 0) {
    insights.push({ icon: "💡", level: "info", text: `You have <strong>${unpublished.length} unpublished quiz${unpublished.length > 1 ? "zes" : ""}</strong> (${unpublished.map((q) => esc(q.title)).join(", ")}). Ready to publish?` });
  }

  if (!insights.length) return "";

  return `
    <section class="panel ai-insights-panel">
      <div class="panel-head">
        <h2>🤖 AI Insights</h2>
        <span class="ai-badge">Auto-generated · ${insights.length} insight${insights.length !== 1 ? "s" : ""}</span>
      </div>
      <div class="ai-insights-list">
        ${insights.map((ins) => `
          <div class="ai-insight ${ins.level}">
            <span class="ai-ins-ico">${ins.icon}</span>
            <p>${ins.text}</p>
          </div>`).join("")}
      </div>
    </section>`;
}

// ================================================================ LECTURER VIEWS
function vDashboard() {
  const sess = sortedSessions();
  const rates = sess.map(sessionRate);
  const avgAtt = rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : 0;
  const avgQuiz = db.results.length ? Math.round(db.results.reduce((s, r) => s + (r.score / r.total) * 100, 0) / db.results.length) : 0;
  const atRisk = db.students.map((s) => ({ ...s, rate: studentRate(s.id) })).filter((s) => s.rate !== null && s.rate < 80).sort((a, b) => a.rate - b.rate);
  const recent = [...db.results].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return `
    ${aiInsights()}
    <section class="cards">
      ${card("Students", db.students.length)}
      ${card("Class sessions", db.sessions.length, "purple")}
      ${card("Avg attendance", avgAtt + "%", avgAtt < 80 ? "red" : "green")}
      ${card("Notes published", db.notes.length, "orange")}
      ${card("Quizzes", db.quizzes.length, "purple")}
      ${card("Avg quiz score", avgQuiz + "%", "green")}
    </section>
    <div class="grid2">
      <section class="panel">
        <h2>Attendance per Session</h2>
        ${barChart(sess.slice(-8).map((s, i, arr) => ({ label: "S" + (sess.length - arr.length + i + 1), title: s.title, value: sessionRate(s) })))}
        <p class="hint">Red bars = below 80% attendance.</p>
      </section>
      <section class="panel">
        <h2>Students at Risk (attendance &lt; 80%)</h2>
        ${atRisk.length ? `<table><thead><tr><th>Student</th><th>Attendance</th></tr></thead><tbody>
          ${atRisk.map((s) => `<tr><td>${esc(s.name)}<small>${esc(s.id)}</small></td><td><span class="pill absent">${s.rate}%</span></td></tr>`).join("")}
        </tbody></table>` : `<p class="empty">No students at risk 🎉</p>`}
      </section>
    </div>
    <section class="panel">
      <h2>Recent Quiz Attempts</h2>
      ${recent.length ? `<table><thead><tr><th>Student</th><th>Quiz</th><th>Score</th><th>Date</th></tr></thead><tbody>
        ${recent.map((r) => `<tr><td>${esc(studentName(r.studentId))}</td><td>${esc((db.quizzes.find((q) => q.id === r.quizId) || {}).title || "(deleted quiz)")}</td>
          <td>${r.score}/${r.total} (${pct(r.score, r.total)}%)</td><td>${fmtDate(r.date)}</td></tr>`).join("")}
      </tbody></table>` : `<p class="empty">No quiz attempts yet.</p>`}
    </section>`;
}

// ================================================================ ANNOUNCEMENTS
function vAnnouncements() {
  const isLect = user.role === "lecturer";
  const editing = db.announcements.find((a) => a.id === ui.editingAnn);
  const sorted = [...db.announcements].sort((a, b) => b.createdAt - a.createdAt);

  const form = isLect ? `
    <section class="panel">
      <h2>${editing ? "Edit Announcement" : "Post Announcement"}</h2>
      <form data-form="announcement" class="stack">
        <label class="field">Title<input type="text" name="title" value="${esc(editing ? editing.title : "")}" required></label>
        <label class="field">Message<textarea name="body" rows="4" required>${esc(editing ? editing.body : "")}</textarea></label>
        <div class="row">
          <button class="btn" type="submit">${editing ? "Save changes" : "Post"}</button>
          ${editing ? `<button class="btn ghost" type="button" data-act="cancelAnn">Cancel</button>` : ""}
        </div>
      </form>
    </section>` : "";

  const list = sorted.length ? sorted.map((a) => `
    <div class="ann-card">
      <div class="ann-head">
        <strong>${esc(a.title)}</strong>
        <span class="ann-date">${fmtDateTime(a.createdAt)}</span>
      </div>
      <p class="ann-body">${esc(a.body)}</p>
      ${isLect ? `<div class="row" style="margin-top:8px">
        <button class="btn ghost small" data-act="editAnn" data-id="${a.id}">Edit</button>
        <button class="btn danger small" data-act="deleteAnn" data-id="${a.id}">Delete</button>
      </div>` : ""}
    </div>`).join("") : `<p class="empty">No announcements yet.</p>`;

  return `${form}
    <section class="panel">
      <div class="panel-head"><h2>Announcements (${db.announcements.length})</h2></div>
      ${list}
    </section>`;
}

function vAttendance() {
  const sess = sortedSessions();
  if (!ui.selSession || !db.sessions.find((s) => s.id === ui.selSession)) ui.selSession = sess.length ? sess[sess.length - 1].id : null;
  const s = db.sessions.find((x) => x.id === ui.selSession);

  let body = `<p class="empty">Create your first class session above.</p>`;
  if (s) {
    const c = { present: 0, late: 0, absent: 0, excused: 0 };
    db.students.forEach((st) => { const x = rec(s.id, st.id).status; if (c[x] !== undefined) c[x]++; });
    body = `
      <section class="cards">
        ${card("Present", c.present, "green")}${card("Late", c.late, "orange")}
        ${card("Absent", c.absent, "red")}${card("Excused", c.excused, "purple")}
        ${card("Attendance rate", sessionRate(s) + "%")}
      </section>
      <section class="panel">
        <div class="panel-head">
          <h2>${esc(s.title)} <span class="hint">· ${fmtDate(s.date)}</span></h2>
          <div class="row">
            <button class="btn small" data-act="markAll">Mark all present</button>
            <button class="btn secondary small" data-act="exportCsv">Export CSV</button>
            <button class="btn danger small" data-act="deleteSession">Delete session</button>
          </div>
        </div>
        <table><thead><tr><th>#</th><th>Student</th><th>Status</th><th>Note</th></tr></thead><tbody>
          ${db.students.map((st, i) => {
            const r = rec(s.id, st.id);
            return `<tr><td>${i + 1}</td><td><strong>${esc(st.name)}</strong><small>${esc(st.id)}</small></td>
              <td><div class="status-group">${STATUSES.map((x) => `<button class="status-btn ${x} ${r.status === x ? "active" : ""}" data-act="setStatus" data-st="${esc(st.id)}" data-status="${x}">${cap(x)}</button>`).join("")}</div></td>
              <td><input type="text" placeholder="Add note…" value="${esc(r.note)}" data-input="attNote" data-st="${esc(st.id)}"></td></tr>`;
          }).join("")}
        </tbody></table>
        ${db.students.length ? "" : `<p class="empty">No students registered yet.</p>`}
      </section>`;
  }

  return `
    <section class="panel">
      <h2>Class Sessions</h2>
      <form data-form="newSession" class="row">
        <input type="date" name="date" value="${toISO(new Date())}" required>
        <input type="text" name="title" placeholder="e.g. Week 4 – Telecommunications and Networks" required>
        <button class="btn" type="submit">Create session</button>
      </form>
      ${s ? `
      <div class="row" style="margin-top:12px">
        <select data-change="selSession">${sess.map((x) => `<option value="${x.id}" ${x.id === s.id ? "selected" : ""}>${fmtDate(x.date)} — ${esc(x.title)}</option>`).join("")}</select>
      </div>
      <div class="code-box">
        <span>Student check-in code:</span><span class="code">${s.code}</span>
        <span class="pill ${s.open ? "on" : ""}">${s.open ? "Check-in OPEN" : "Check-in closed"}</span>
        <button class="btn small" data-act="toggleCheckin">${s.open ? "Close check-in" : "Open check-in"}</button>
        <button class="btn ghost small" data-act="newCode">New code</button>
      </div>
      <p class="hint">Show this code in class. Students enter it on their Home page to mark themselves present.</p>` : ""}
    </section>
    ${body}`;
}

function noteListHTML(canEdit) {
  const q = ui.noteSearch.toLowerCase();
  const list = db.notes.filter((n) =>
    (!ui.noteChapter || n.chapter === ui.noteChapter) &&
    (n.title + " " + n.content + " " + n.chapter).toLowerCase().includes(q));
  if (!list.length) return `<p class="empty">No notes found.</p>`;
  const groups = {};
  list.forEach((n) => (groups[n.chapter] = groups[n.chapter] || []).push(n));
  return Object.keys(groups).sort().map((ch) => `
    <div class="chapter"><h3>${esc(ch)}</h3>
      ${groups[ch].map((n) => `
        <details class="note-card">
          <summary>${esc(n.title)} <span class="note-meta">· ${fmtDate(n.created)}</span></summary>
          <p class="note-body">${esc(n.content)}</p>
          ${canEdit ? `<div class="row" style="margin-top:10px">
            <button class="btn ghost small" data-act="editNote" data-id="${n.id}">Edit</button>
            <button class="btn danger small" data-act="deleteNote" data-id="${n.id}">Delete</button></div>` : ""}
        </details>`).join("")}
    </div>`).join("");
}

function vNotes() {
  const isLect = user.role === "lecturer";
  const chapters = [...new Set(db.notes.map((n) => n.chapter))].sort();
  const editing = db.notes.find((n) => n.id === ui.editingNote);
  const form = isLect ? `
    <section class="panel">
      <h2>${editing ? "Edit Note" : "Add New Note"}</h2>
      <form data-form="note" class="stack">
        <label class="field">Chapter
          <input type="text" name="chapter" list="chapterList" value="${esc(editing ? editing.chapter : "")}" placeholder="e.g. Chapter 6: Information Systems Development" required>
          <datalist id="chapterList">${chapters.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
        </label>
        <label class="field">Title<input type="text" name="title" value="${esc(editing ? editing.title : "")}" required></label>
        <label class="field">Content<textarea name="content" rows="7" required>${esc(editing ? editing.content : "")}</textarea></label>
        <div class="row">
          <button class="btn" type="submit">${editing ? "Save changes" : "Publish note"}</button>
          ${editing ? `<button class="btn ghost" type="button" data-act="cancelEdit">Cancel</button>` : ""}
        </div>
      </form>
    </section>` : "";

  return `${form}
    <section class="panel">
      <div class="panel-head"><h2>Course Notes (${db.notes.length})</h2>
        <div class="row">
          <select data-change="noteChapter"><option value="">All chapters</option>
            ${chapters.map((c) => `<option ${c === ui.noteChapter ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
          <input type="text" placeholder="Search notes…" value="${esc(ui.noteSearch)}" data-input="noteSearch">
        </div>
      </div>
      <div id="noteList">${noteListHTML(isLect)}</div>
    </section>`;
}

function emptyQuestion() { return { q: "", options: ["", "", "", ""], answer: 0 }; }

// ================================================================ QUIZ TIMER
function clearTimer() {
  if (ui.timerInterval) { clearInterval(ui.timerInterval); ui.timerInterval = null; }
  ui.timerEnd = null;
}

function startTimer(durationMins) {
  clearTimer();
  ui.timerEnd = Date.now() + durationMins * 60 * 1000;
  ui.timerInterval = setInterval(() => {
    const el = $(".quiz-timer");
    if (!el) { clearTimer(); return; }
    const remaining = Math.max(0, ui.timerEnd - Date.now());
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    el.textContent = `⏱ ${mins}:${String(secs).padStart(2, "0")}`;
    el.className = "quiz-timer" + (remaining < 60000 ? " timer-urgent" : "");
    if (remaining === 0) {
      clearTimer();
      // auto-submit
      const form = $("[data-form='submitQuiz']");
      if (form) {
        toast("Time's up! Quiz submitted automatically.");
        forms.submitQuiz(form, true);
      }
    }
  }, 500);
}

function timerDisplay(durationMins) {
  if (!durationMins) return "";
  const remaining = ui.timerEnd ? Math.max(0, ui.timerEnd - Date.now()) : durationMins * 60 * 1000;
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  return `<div class="quiz-timer${remaining < 60000 && ui.timerEnd ? " timer-urgent" : ""}">⏱ ${mins}:${String(secs).padStart(2, "0")}</div>`;
}

function vQuizzes() {
  const d = ui.draft;
  const builder = d ? `
    <section class="panel">
      <h2>${d.id ? "Edit Quiz" : "Create Quiz"}</h2>
      <form data-form="quiz" class="stack">
        <div class="row">
          <input type="text" placeholder="Quiz title" value="${esc(d.title)}" data-input="draftTitle" required>
          <input type="text" placeholder="Chapter (e.g. Chapter 2)" value="${esc(d.chapter)}" data-input="draftChapter">
        </div>
        <label class="field" style="max-width:220px">Time limit (minutes, 0 = no limit)
          <input type="number" min="0" max="180" value="${d.timeLimitMins || 0}" data-input="draftTimeLimitMins">
        </label>
        ${d.questions.map((q, i) => `
          <div class="q-block">
            <div class="panel-head" style="margin-bottom:6px"><strong>Question ${i + 1}</strong>
              ${d.questions.length > 1 ? `<button type="button" class="btn-del" data-act="removeQ" data-i="${i}" title="Remove question">&times;</button>` : ""}</div>
            <input type="text" placeholder="Question text" value="${esc(q.q)}" data-input="draftQ" data-i="${i}" required>
            ${q.options.map((o, j) => `
              <div class="opt">
                <input type="radio" name="ans${i}" ${q.answer === j ? "checked" : ""} data-change="draftAns" data-i="${i}" data-j="${j}" title="Correct answer">
                <input type="text" placeholder="Option ${String.fromCharCode(65 + j)}" value="${esc(o)}" data-input="draftOpt" data-i="${i}" data-j="${j}" required>
              </div>`).join("")}
            <p class="hint">Select the radio button next to the correct answer.</p>
          </div>`).join("")}
        <div class="row">
          <button type="button" class="btn ghost" data-act="addQ">+ Add question</button>
          <button type="submit" class="btn">Save quiz</button>
          <button type="button" class="btn ghost" data-act="cancelQuiz">Cancel</button>
        </div>
      </form>
    </section>` : "";

  const rq = db.quizzes.find((q) => q.id === ui.resultsQuiz);
  const resultsPanel = rq ? `
    <section class="panel">
      <div class="panel-head"><h2>Results – ${esc(rq.title)}</h2><button class="btn ghost small" data-act="closeResults">Close</button></div>
      <table><thead><tr><th>Student</th><th>Attempts</th><th>Best score</th><th>Last attempt</th></tr></thead><tbody>
        ${db.students.map((st) => {
          const rs = db.results.filter((r) => r.quizId === rq.id && r.studentId === st.id);
          const best = bestResult(rq.id, st.id);
          return `<tr><td>${esc(st.name)}<small>${esc(st.id)}</small></td><td>${rs.length}</td>
            <td>${best ? `${best.score}/${best.total} (${pct(best.score, best.total)}%)` : `<span class="pill">Not attempted</span>`}</td>
            <td>${rs.length ? fmtDate(rs[rs.length - 1].date) : "-"}</td></tr>`;
        }).join("")}
      </tbody></table>
    </section>` : "";

  return `
    ${builder}
    ${resultsPanel}
    <section class="panel">
      <div class="panel-head"><h2>All Quizzes</h2>${d ? "" : `<button class="btn" data-act="newQuiz">+ New quiz</button>`}</div>
      ${db.quizzes.length ? `<table><thead><tr><th>Quiz</th><th>Questions</th><th>Time limit</th><th>Attempts</th><th>Status</th><th></th></tr></thead><tbody>
        ${db.quizzes.map((q) => `<tr>
          <td><strong>${esc(q.title)}</strong><small>${esc(q.chapter)}</small></td>
          <td>${q.questions.length}</td>
          <td>${q.timeLimitMins ? q.timeLimitMins + " min" : "No limit"}</td>
          <td>${db.results.filter((r) => r.quizId === q.id).length}</td>
          <td><span class="pill ${q.published ? "on" : ""}">${q.published ? "Published" : "Draft"}</span></td>
          <td><div class="row">
            <button class="btn small" data-act="togglePublish" data-id="${q.id}">${q.published ? "Unpublish" : "Publish"}</button>
            <button class="btn ghost small" data-act="showResults" data-id="${q.id}">Results</button>
            <button class="btn ghost small" data-act="editQuiz" data-id="${q.id}">Edit</button>
            <button class="btn danger small" data-act="deleteQuiz" data-id="${q.id}">Delete</button>
          </div></td></tr>`).join("")}
      </tbody></table>` : `<p class="empty">No quizzes yet.</p>`}
    </section>`;
}

function vStudents() {
  return `
    <div class="grid2">
      <section class="panel">
        <h2>Register Student</h2>
        <form data-form="addStudent" class="stack">
          <input type="text" name="id" placeholder="Student ID (e.g. 20DIT25F1001)" required>
          <input type="text" name="name" placeholder="Full name" required>
          <button class="btn" type="submit">Add student</button>
        </form>
      </section>
      <section class="panel">
        <h2>Bulk Import</h2>
        <form data-form="bulkStudents" class="stack">
          <textarea name="list" rows="4" placeholder="One per line:&#10;S010, Ahmad Zaki&#10;S011, Lim Wei"></textarea>
          <button class="btn secondary" type="submit">Import</button>
        </form>
      </section>
    </div>
    <section class="panel">
      <h2>Student List (${db.students.length})</h2>
      ${db.students.length ? `<table><thead><tr><th>#</th><th>Student</th><th>Attendance</th><th>Quiz average</th><th></th></tr></thead><tbody>
        ${db.students.map((s, i) => {
          const r = studentRate(s.id); const qa = studentQuizAvg(s.id);
          return `<tr><td>${i + 1}</td><td><strong>${esc(s.name)}</strong><small>${esc(s.id)}</small></td>
            <td>${r === null ? "-" : `<span class="pill ${r < 80 ? "absent" : "present"}">${r}%</span>`}</td>
            <td>${qa === null ? "-" : qa + "%"}</td>
            <td><button class="btn-del" data-act="removeStudent" data-id="${esc(s.id)}" title="Remove">&times;</button></td></tr>`;
        }).join("")}
      </tbody></table>` : `<p class="empty">No students yet.</p>`}
    </section>`;
}

// ================================================================ STUDENT VIEWS
function vHome() {
  const rate = studentRate(user.id);
  const qa = studentQuizAvg(user.id);
  const taken = db.quizzes.filter((q) => bestResult(q.id, user.id)).length;
  const pending = db.quizzes.filter((q) => q.published && !bestResult(q.id, user.id));
  const latest = [...db.notes].sort((a, b) => b.created.localeCompare(a.created)).slice(0, 4);
  const latestAnns = [...db.announcements].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
  return `
    <section class="cards">
      ${card("My attendance", rate === null ? "-" : rate + "%", rate !== null && rate < 80 ? "red" : "green")}
      ${card("Quizzes taken", taken + "/" + db.quizzes.filter((q) => q.published).length, "purple")}
      ${card("My quiz average", qa === null ? "-" : qa + "%", "orange")}
      ${card("Notes available", db.notes.length)}
    </section>
    ${rate !== null && rate < 80 ? `<section class="panel" style="border-left:5px solid var(--absent)"><strong>Warning:</strong> your attendance is below 80%. Please attend class regularly.</section>` : ""}
    ${latestAnns.length ? `<section class="panel">
      <div class="panel-head"><h2>📢 Latest Announcements</h2><button class="btn ghost small" data-act="nav" data-view="announcements">View all</button></div>
      ${latestAnns.map((a) => `<div class="ann-card"><div class="ann-head"><strong>${esc(a.title)}</strong><span class="ann-date">${fmtDateTime(a.createdAt)}</span></div><p class="ann-body">${esc(a.body)}</p></div>`).join("")}
    </section>` : ""}
    <div class="grid2">
      <section class="panel">
        <h2>Class Check-in</h2>
        <p class="hint">Enter the 4-digit code shown by your lecturer in class.</p>
        <form data-form="checkin" class="row">
          <input type="text" name="code" inputmode="numeric" maxlength="4" placeholder="e.g. 4821" required>
          <button class="btn" type="submit">Check in</button>
        </form>
      </section>
      <section class="panel">
        <h2>Pending Quizzes</h2>
        ${pending.length ? `<ul class="list">${pending.map((q) => `<li>${esc(q.title)} <button class="btn small" data-act="startQuiz" data-id="${q.id}">Start</button></li>`).join("")}</ul>`
          : `<p class="empty">All caught up!</p>`}
      </section>
    </div>
    <section class="panel">
      <h2>Latest Notes</h2>
      <ul class="list">${latest.map((n) => `<li><strong>${esc(n.title)}</strong> <span class="hint">– ${esc(n.chapter)}</span></li>`).join("")}</ul>
      <button class="btn ghost small" data-act="nav" data-view="notes">View all notes</button>
    </section>`;
}

function vStudentQuizzes() {
  // taking a quiz
  const tq = db.quizzes.find((q) => q.id === ui.taking);
  if (tq) {
    // start timer when entering this view if not already running
    if (tq.timeLimitMins && !ui.timerEnd) {
      startTimer(tq.timeLimitMins);
    }
    return `
      <section class="panel">
        <div class="panel-head">
          <h2>${esc(tq.title)}</h2>
          <div class="row">
            ${tq.timeLimitMins ? timerDisplay(tq.timeLimitMins) : ""}
            <button class="btn ghost small" data-act="cancelTake">Exit</button>
          </div>
        </div>
        ${tq.timeLimitMins ? `<p class="hint">This quiz has a <strong>${tq.timeLimitMins}-minute</strong> time limit. It will be submitted automatically when time runs out.</p>` : ""}
        <form data-form="submitQuiz">
          ${tq.questions.map((q, i) => `
            <div class="q-block"><div class="q-title">${i + 1}. ${esc(q.q)}</div>
              ${q.options.map((o, j) => `<label class="answer"><input type="radio" name="q${i}" value="${j}" required> ${String.fromCharCode(65 + j)}. ${esc(o)}</label>`).join("")}
            </div>`).join("")}
          <button class="btn" type="submit">Submit answers</button>
        </form>
      </section>`;
  }
  // review last attempt
  const la = ui.lastAttempt;
  const lq = la && db.quizzes.find((q) => q.id === la.quizId);
  if (lq) {
    return `
      <section class="panel">
        <div class="panel-head"><h2>Result – ${esc(lq.title)}</h2><button class="btn ghost small" data-act="closeReview">Back to quizzes</button></div>
        <p>Your score: <span class="score-big">${la.score}/${la.total}</span> (${pct(la.score, la.total)}%)</p>
        <div class="score-msg">${scoreMessage(pct(la.score, la.total))}</div>
        ${lq.questions.map((q, i) => `
          <div class="q-block"><div class="q-title">${i + 1}. ${esc(q.q)}</div>
            ${q.options.map((o, j) => {
              const cls = j === q.answer ? "correct" : j === la.answers[i] ? "wrong" : "";
              return `<div class="answer ${cls}">${String.fromCharCode(65 + j)}. ${esc(o)}${j === q.answer ? " ✔" : j === la.answers[i] ? " ✘ (your answer)" : ""}</div>`;
            }).join("")}
          </div>`).join("")}
      </section>`;
  }
  const list = db.quizzes.filter((q) => q.published);
  return `
    <section class="panel">
      <h2>Available Quizzes</h2>
      ${list.length ? `<table><thead><tr><th>Quiz</th><th>Questions</th><th>Time limit</th><th>My best score</th><th></th></tr></thead><tbody>
        ${list.map((q) => {
          const b = bestResult(q.id, user.id);
          return `<tr><td><strong>${esc(q.title)}</strong><small>${esc(q.chapter)}</small></td><td>${q.questions.length}</td>
            <td>${q.timeLimitMins ? q.timeLimitMins + " min" : "No limit"}</td>
            <td>${b ? `${b.score}/${b.total} (${pct(b.score, b.total)}%)` : `<span class="pill">Not attempted</span>`}</td>
            <td><button class="btn small" data-act="startQuiz" data-id="${q.id}">${b ? "Retake" : "Start"}</button></td></tr>`;
        }).join("")}
      </tbody></table>` : `<p class="empty">No quizzes available yet.</p>`}
    </section>`;
}

function vMyAttendance() {
  const sess = sortedSessions();
  const rate = studentRate(user.id);
  const count = (st) => sess.filter((s) => rec(s.id, user.id).status === st).length;
  return `
    <section class="cards">
      ${card("Attendance rate", rate === null ? "-" : rate + "%", rate !== null && rate < 80 ? "red" : "green")}
      ${card("Present", count("present"), "green")}${card("Late", count("late"), "orange")}
      ${card("Absent", count("absent"), "red")}${card("Excused", count("excused"), "purple")}
    </section>
    <section class="panel">
      <h2>Attendance Record</h2>
      ${sess.length ? `<table><thead><tr><th>Date</th><th>Session</th><th>Status</th><th>Lecturer note</th></tr></thead><tbody>
        ${sess.map((s) => { const r = rec(s.id, user.id);
          return `<tr><td>${fmtDate(s.date)}</td><td>${esc(s.title)}</td><td>${statusPill(r.status)}</td><td>${esc(r.note) || "-"}</td></tr>`; }).join("")}
      </tbody></table>` : `<p class="empty">No sessions yet.</p>`}
    </section>`;
}

// ================================================================ MIS QUEST — RPG dungeon game
// Canvas-based top-down RPG. Student walks through chapter rooms, fights quiz battles.
// All question content pulled from db.quizzes (lecturer's quizzes) + built-in KB questions.

const Q_TILES = { FLOOR: 0, WALL: 1, DOOR: 2, QUESTION: 3, BOSS: 4, HEAL: 5, START: 6 };
const Q_TILE  = 44; // pixels per tile
const Q_COLS  = 20; // tiles per room width
const Q_ROWS  = 11; // tiles per room height (odd number keeps midpoint clean)
const Q_ROOMS = 5;
const Q_MID   = Math.floor(Q_ROWS / 2); // door row

// Built-in question pool
const QUEST_QUESTIONS = [
  { q: "What does MIS stand for?", options: ["Management Information System","Main Internet Service","Multiple Input System","Managed Interface Software"], answer: 0 },
  { q: "Data → __ → Knowledge", options: ["Facts","Information","Storage","Reports"], answer: 1 },
  { q: "Which system records daily transactions?", options: ["DSS","ESS","TPS","MIS"], answer: 2 },
  { q: "ESS is primarily used by which level?", options: ["Operational","Middle management","Senior management","IT staff"], answer: 2 },
  { q: "A DBMS example is:", options: ["Microsoft Word","MySQL","Photoshop","Google Maps"], answer: 1 },
  { q: "B2C e-commerce means:", options: ["Bank to Customer","Business to Consumer","Business to Company","Bot to Consumer"], answer: 1 },
  { q: "Phishing is a type of:", options: ["Hardware failure","Cyber threat","Database error","Network upgrade"], answer: 1 },
  { q: "Which IS component are 'Procedures'?", options: ["Physical devices","Rules for using the system","Software programs","Network cables"], answer: 1 },
  { q: "Data mining finds:", options: ["Lost files","Hidden patterns in datasets","Network passwords","Hardware errors"], answer: 1 },
  { q: "DSS helps with:", options: ["Daily transactions","Semi-structured decisions","Hardware purchases","Email management"], answer: 1 },
  { q: "Which IS component includes people?", options: ["Hardware","Software","Network","Human resources / People"], answer: 3 },
  { q: "TPS stands for:", options: ["Total Processing Service","Transaction Processing System","Technical Product Suite","Transfer Protocol System"], answer: 1 },
];

// ---- Polyfill for ctx.roundRect (not available in all browsers)
function qRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// ---- Build dungeon map
function buildDungeon() {
  const TW = Q_COLS * Q_ROOMS;
  const map = Array.from({ length: Q_ROWS }, () => Array(TW).fill(Q_TILES.WALL));

  for (let r = 0; r < Q_ROOMS; r++) {
    const ox = r * Q_COLS;
    // Carve floor
    for (let y = 1; y < Q_ROWS - 1; y++)
      for (let x = ox + 1; x < ox + Q_COLS - 1; x++)
        map[y][x] = Q_TILES.FLOOR;
    // Right door gap
    if (r < Q_ROOMS - 1) {
      map[Q_MID][ox + Q_COLS - 1] = Q_TILES.DOOR;
      map[Q_MID + 1][ox + Q_COLS - 1] = Q_TILES.DOOR;
    }
    // Left door gap
    if (r > 0) {
      map[Q_MID][ox] = Q_TILES.DOOR;
      map[Q_MID + 1][ox] = Q_TILES.DOOR;
    }
    // Question tiles — keep them away from walls (y 2..Q_ROWS-3, x 2..Q_COLS-3)
    const qPos = [[3,2],[8,4],[14,2],[5,7],[16,6]];
    for (let i = 0; i < qPos.length; i++) {
      const [dx, dy] = qPos[i];
      const tx = ox + dx + 1, ty = dy;
      if (ty < 1 || ty >= Q_ROWS - 1) continue;
      map[ty][tx] = (r === Q_ROOMS - 1 && i === 4) ? Q_TILES.BOSS : Q_TILES.QUESTION;
    }
    // Heal tile per non-boss room
    if (r < Q_ROOMS - 1) map[Q_ROWS - 3][ox + Q_COLS - 4] = Q_TILES.HEAL;
    // Start marker
    if (r === 0) map[Q_MID][ox + 2] = Q_TILES.START;
  }
  return { map, TW };
}

// ---- Game state
const quest = {
  active: false,
  px: 2, py: Q_MID,
  hp: 5, maxHp: 5,
  xp: 0, level: 1,
  defeatedTiles: new Set(),
  battle: null,
  message: "",
  animFrame: null,
  keys: {},
  camX: 0,     // current camera x in pixels (smooth)
  camXTarget: 0,
  won: false, lost: false,
};

function questReset() {
  cancelAnimationFrame(quest.animFrame);
  quest.active = false;
  quest.px = 2; quest.py = Q_MID;
  quest.hp = quest.maxHp = 5;
  quest.xp = 0; quest.level = 1;
  quest.defeatedTiles = new Set();
  quest.battle = null; quest.message = "";
  quest.animFrame = null; quest.keys = {};
  quest.camX = 0; quest.camXTarget = 0;
  quest.won = false; quest.lost = false;
}

function questQPool() {
  const dbQs = db.quizzes.flatMap((quiz) =>
    quiz.questions.map((q) => ({ q: q.q, options: q.options, answer: q.answer }))
  );
  return dbQs.length >= 5 ? dbQs : [...dbQs, ...QUEST_QUESTIONS];
}

function getQForTile(tileKey) {
  const pool = questQPool();
  const seed = tileKey.split(",").reduce((a, c) => a + Math.abs(parseInt(c, 10)), 0);
  return pool[seed % pool.length];
}

// ---- Drawing helpers
function qDrawRoundTile(ctx, sx, sy, color, label, fontSize) {
  ctx.fillStyle = color;
  qRoundRect(ctx, sx + 5, sy + 5, Q_TILE - 10, Q_TILE - 10, 7);
  ctx.fill();
  ctx.font = `bold ${fontSize || 20}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, sx + Q_TILE / 2, sy + Q_TILE / 2);
}

function questDraw(canvas) {
  const { map, TW } = questDungeonRef;
  const ctx = canvas.getContext("2d");
  const vW = canvas.width, vH = canvas.height;

  // Smooth camera
  quest.camXTarget = quest.px * Q_TILE - vW / 2 + Q_TILE / 2;
  quest.camX += (quest.camXTarget - quest.camX) * 0.18;
  const camX = Math.max(0, Math.min(quest.camX, TW * Q_TILE - vW));

  ctx.clearRect(0, 0, vW, vH);

  // Background
  ctx.fillStyle = "#1a1430";
  ctx.fillRect(0, 0, vW, vH);

  // Tiles
  const startTX = Math.max(0, Math.floor(camX / Q_TILE) - 1);
  const endTX   = Math.min(TW, startTX + Math.ceil(vW / Q_TILE) + 3);

  for (let y = 0; y < Q_ROWS; y++) {
    for (let x = startTX; x < endTX; x++) {
      const sx = Math.round(x * Q_TILE - camX);
      const sy = y * Q_TILE;
      const t  = map[y][x];
      const key = `${x},${y}`;
      const cleared = quest.defeatedTiles.has(key);

      if (t === Q_TILES.WALL) {
        ctx.fillStyle = "#2b2340";
        ctx.fillRect(sx, sy, Q_TILE, Q_TILE);
        ctx.fillStyle = "#3d3056";
        ctx.fillRect(sx + 2, sy + 2, Q_TILE - 4, Q_TILE - 4);
        // Mortar lines
        ctx.fillStyle = "#2b2340";
        ctx.fillRect(sx, sy + Q_TILE / 2, Q_TILE, 2);
        ctx.fillRect(sx + Q_TILE / 2, sy, 2, Q_TILE);
      } else {
        // Floor base
        ctx.fillStyle = y === 0 || y === Q_ROWS - 1 ? "#2b2340" : (t === Q_TILES.DOOR ? "#ffc53d" : "#e8d5b5");
        ctx.fillRect(sx, sy, Q_TILE, Q_TILE);
        // Tile grout lines
        if (t === Q_TILES.FLOOR || t === Q_TILES.START) {
          ctx.fillStyle = "#d4bc98";
          ctx.fillRect(sx, sy, Q_TILE, 1);
          ctx.fillRect(sx, sy, 1, Q_TILE);
        }

        if (t === Q_TILES.DOOR) {
          ctx.fillStyle = "#2b2340";
          ctx.fillRect(sx + Q_TILE/2 - 6, sy + 2, 12, 20);
          ctx.fillStyle = "#ffd770";
          ctx.fillRect(sx + Q_TILE/2 - 2, sy + 10, 4, 4);
        } else if (t === Q_TILES.QUESTION) {
          if (!cleared) {
            qDrawRoundTile(ctx, sx, sy, "#7b5cff", "?", 22);
            ctx.fillStyle = "#fff";
          } else {
            qDrawRoundTile(ctx, sx, sy, "#20c997", "✓", 18);
            ctx.fillStyle = "#fff";
          }
        } else if (t === Q_TILES.BOSS) {
          if (!cleared) {
            qDrawRoundTile(ctx, sx, sy, "#ff5fa2", "👾", 20);
          } else {
            qDrawRoundTile(ctx, sx, sy, "#20c997", "✓", 18);
            ctx.fillStyle = "#fff";
          }
        } else if (t === Q_TILES.HEAL && !cleared) {
          qDrawRoundTile(ctx, sx, sy, "#20c997", "💊", 20);
        }
      }
    }
  }

  // Player sprite
  const px = Math.round(quest.px * Q_TILE - camX);
  const py = quest.py * Q_TILE;
  ctx.fillStyle = "#7b5cff";
  qRoundRect(ctx, px + 5, py + 3, Q_TILE - 10, Q_TILE - 6, 9);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🧑‍💻", px + Q_TILE / 2, py + Q_TILE / 2);

  // Chapter banners
  ctx.font = "bold 11px sans-serif";
  const chapters = ["Ch.1 · Intro","Ch.2 · Orgs","Ch.3 · Data","Ch.4 · Web","Ch.5 · Ethics"];
  for (let r = 0; r < Q_ROOMS; r++) {
    const lx = r * Q_COLS * Q_TILE + (Q_COLS / 2) * Q_TILE - camX;
    if (lx < -80 || lx > vW + 80) continue;
    const label = chapters[r];
    const lw = ctx.measureText(label).width + 16;
    ctx.fillStyle = "rgba(43,35,64,.75)";
    ctx.fillRect(lx - lw / 2, 4, lw, 18);
    ctx.fillStyle = "#ffc53d";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(label, lx, 17);
  }

  // HUD
  drawQuestHUD(ctx, vW, vH);

  // Toast message
  if (quest.message) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const mw = Math.min(vW - 40, 360);
    ctx.fillStyle = "rgba(43,35,64,.88)";
    qRoundRect(ctx, vW / 2 - mw / 2, vH / 2 - 24, mw, 48, 10);
    ctx.fill();
    ctx.strokeStyle = "#ffc53d";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "bold 14px sans-serif";
    ctx.fillStyle = "#fff";
    ctx.fillText(quest.message, vW / 2, vH / 2);
  }
}

function drawQuestHUD(ctx, vW, vH) {
  const bW = 100, bH = 12, m = 10, lh = 22;
  ctx.fillStyle = "rgba(20,16,38,.82)";
  qRoundRect(ctx, m, m, bW + 56, 68, 8);
  ctx.fill();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  // HP
  ctx.font = "bold 11px sans-serif";
  ctx.fillStyle = "#ffb3b3";
  ctx.fillText("❤️", m + 6, m + 14);
  ctx.fillStyle = "#fee2e2";
  ctx.fillRect(m + 26, m + 8, bW, bH);
  ctx.fillStyle = "#e5484d";
  ctx.fillRect(m + 26, m + 8, bW * Math.max(0, quest.hp / quest.maxHp), bH);
  ctx.strokeStyle = "#2b2340"; ctx.lineWidth = 1;
  ctx.strokeRect(m + 26, m + 8, bW, bH);
  ctx.fillStyle = "#fff";
  ctx.font = "10px sans-serif";
  ctx.fillText(`${quest.hp}/${quest.maxHp}`, m + 29, m + 14);

  // XP
  ctx.font = "bold 11px sans-serif";
  ctx.fillStyle = "#c4b5fd";
  ctx.fillText("⚡", m + 6, m + 14 + lh);
  const xpInLvl = quest.xp - (quest.level - 1) * 3;
  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(m + 26, m + 8 + lh, bW, bH);
  ctx.fillStyle = "#7b5cff";
  ctx.fillRect(m + 26, m + 8 + lh, bW * Math.min(1, xpInLvl / (quest.level * 3)), bH);
  ctx.strokeRect(m + 26, m + 8 + lh, bW, bH);
  ctx.fillStyle = "#fff";
  ctx.font = "10px sans-serif";
  ctx.fillText(`Lv.${quest.level}`, m + 29, m + 14 + lh);

  // Controls hint
  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px sans-serif";
  ctx.fillText("Arrow keys / WASD", m + 6, m + 14 + lh * 2 + 2);
}

// ---- Input & movement
function questHandleKey(e, down) {
  quest.keys[e.key] = down;
  if (down && !quest.battle && !quest.won && !quest.lost) questMove();
}

function questMove() {
  if (!questDungeonRef) return;
  const { map, TW } = questDungeonRef;
  const k = quest.keys;
  let nx = quest.px, ny = quest.py;
  if (k["ArrowUp"]    || k["w"] || k["W"]) ny--;
  if (k["ArrowDown"]  || k["s"] || k["S"]) ny++;
  if (k["ArrowLeft"]  || k["a"] || k["A"]) nx--;
  if (k["ArrowRight"] || k["d"] || k["D"]) nx++;
  if (nx === quest.px && ny === quest.py) return;
  if (ny < 0 || ny >= Q_ROWS || nx < 0 || nx >= TW) return;
  const t = map[ny][nx];
  if (t === Q_TILES.WALL) return;
  quest.px = nx; quest.py = ny;

  const key = `${nx},${ny}`;
  if ((t === Q_TILES.QUESTION || t === Q_TILES.BOSS) && !quest.defeatedTiles.has(key)) {
    const isBoss = t === Q_TILES.BOSS;
    const qData = getQForTile(key);
    quest.battle = { ...qData, tileKey: key, isBoss };
    questShowBattle();
  } else if (t === Q_TILES.HEAL && !quest.defeatedTiles.has(key)) {
    quest.hp = Math.min(quest.maxHp, quest.hp + 2);
    quest.defeatedTiles.add(key);
    questFlash("💊 Healed +2 HP!");
  }
}

function questFlash(msg, duration) {
  quest.message = msg;
  clearTimeout(quest._msgTimer);
  quest._msgTimer = setTimeout(() => { quest.message = ""; }, duration || 1800);
}

// ---- Battle UI
// Uses direct DOM manipulation + direct onclick — does NOT rely on data-act delegation
// so it always works regardless of #app re-renders.
function questShowBattle() {
  cancelAnimationFrame(quest.animFrame);
  const overlay = document.getElementById("questBattleOverlay");
  if (!overlay) return;
  const b = quest.battle;
  if (!b) { questHideBattle(); return; }

  const isBoss = b.isBoss;
  overlay.innerHTML = `
    <div class="qb-panel${isBoss ? " boss" : ""}">
      <div class="qb-badge">${isBoss ? "👾 BOSS BATTLE!" : "⚔️ Quiz Battle!"}</div>
      <div class="qb-title">${esc(b.q)}</div>
      <div class="qb-opts" id="qbOpts">
        ${b.options.map((o, i) => `<button class="qb-opt" id="qbOpt${i}">
          <span class="qb-letter">${String.fromCharCode(65 + i)}</span>${esc(o)}</button>`).join("")}
      </div>
      <div class="qb-hud" id="qbHud">❤️ ${quest.hp}/${quest.maxHp} HP &nbsp;·&nbsp; ⚡ XP ${quest.xp} &nbsp;·&nbsp; Lv.${quest.level}</div>
    </div>`;

  // Bind direct click handlers — no data-act, guaranteed to work
  b.options.forEach((_, i) => {
    const btn = document.getElementById(`qbOpt${i}`);
    if (btn) btn.onclick = () => questAnswerBattle(i);
  });
}

function questAnswerBattle(idx) {
  const b = quest.battle;
  if (!b) return;

  const opts = b.options;
  // Disable all buttons immediately to prevent double-click
  opts.forEach((_, i) => {
    const btn = document.getElementById(`qbOpt${i}`);
    if (btn) { btn.disabled = true; btn.onclick = null; }
  });

  if (idx === b.answer) {
    // ✅ Correct
    const btn = document.getElementById(`qbOpt${idx}`);
    if (btn) btn.style.background = "#20c997";
    quest.defeatedTiles.add(b.tileKey);
    quest.xp++;
    if (quest.xp >= quest.level * 3) quest.level++;
    if (b.isBoss) { quest.xp += 2; if (quest.xp >= quest.level * 3) quest.level++; }
    quest.battle = null;

    if (b.isBoss) {
      setTimeout(() => {
        quest.won = true;
        questHideBattle();
        render();
      }, 900);
    } else {
      questFlash("✅ Correct! +1 XP 🎉");
      setTimeout(() => questHideBattle(), 700);
    }
  } else {
    // ❌ Wrong
    const wrongBtn = document.getElementById(`qbOpt${idx}`);
    const rightBtn = document.getElementById(`qbOpt${b.answer}`);
    if (wrongBtn) wrongBtn.style.background = "#fecaca";
    if (rightBtn) rightBtn.style.background = "#d1fae5";
    quest.hp--;
    // Update HUD inside battle panel
    const hud = document.getElementById("qbHud");
    if (hud) hud.innerHTML = `❤️ ${quest.hp}/${quest.maxHp} HP &nbsp;·&nbsp; ⚡ XP ${quest.xp} &nbsp;·&nbsp; Lv.${quest.level} &nbsp;·&nbsp; <span style="color:#e5484d">❌ Wrong answer!</span>`;

    if (quest.hp <= 0) {
      quest.battle = null;
      setTimeout(() => {
        quest.lost = true;
        questHideBattle();
        render();
      }, 1000);
    } else {
      // Let player try the same question again after seeing correct answer
      setTimeout(() => questHideBattle(), 1600);
    }
  }
}

function questHideBattle() {
  quest.battle = null;
  const overlay = document.getElementById("questBattleOverlay");
  if (overlay) overlay.innerHTML = "";
  if (quest.active && !quest.won && !quest.lost) {
    cancelAnimationFrame(quest.animFrame);
    quest.animFrame = requestAnimationFrame(questLoop);
  }
}

let questDungeonRef = null;

function questLoop() {
  if (!quest.active || quest.battle || quest.won || quest.lost) return;
  const canvas = document.getElementById("questCanvas");
  if (!canvas) return; // canvas removed (navigated away) — just stop silently
  questDraw(canvas);
  quest.animFrame = requestAnimationFrame(questLoop);
}

function vQuest() {
  if (quest.won) {
    return `
      <section class="panel quest-intro">
        <div class="qi-hero">🏆</div>
        <h2>Congratulations!</h2>
        <p>You defeated all chapter bosses and conquered the MIS Dungeon!<br>
        Final XP: <strong>${quest.xp}</strong> · Level: <strong>${quest.level}</strong></p>
        <button class="btn" data-act="questReset" style="margin-top:16px">🔄 Play Again</button>
      </section>`;
  }
  if (quest.lost) {
    return `
      <section class="panel quest-intro">
        <div class="qi-hero">💀</div>
        <h2>Game Over</h2>
        <p>You ran out of HP! Review the Notes section and try again.</p>
        <button class="btn" data-act="questReset" style="margin-top:16px">🔄 Try Again</button>
      </section>`;
  }
  if (!quest.active) {
    return `
      <section class="panel quest-intro">
        <div class="qi-hero">🗺️</div>
        <h2>MIS Quest — Dungeon Adventure</h2>
        <p class="hint">Walk through <strong>5 chapter rooms</strong>. Step on <strong>❓</strong> tiles to fight quiz battles. Answer correctly → earn XP and level up. Touch <strong>💊</strong> tiles to heal. Defeat the <strong>👾 Final Boss</strong> in Chapter 5 to win!</p>
        <div class="qi-controls">
          <div class="qi-key">⬆⬇⬅➡</div><span>or</span>
          <div class="qi-key">W A S D</div><span>to move</span>
        </div>
        <button class="btn" data-act="questStart" style="margin-top:16px">⚔️ Start Adventure!</button>
      </section>`;
  }

  // Active game — render canvas container
  // The game loop is started by questStart action after render
  return `
    <section class="panel quest-panel" style="padding:0;overflow:hidden">
      <div class="quest-wrap">
        <canvas id="questCanvas"
          width="${Q_COLS * Q_TILE}"
          height="${Q_ROWS * Q_TILE}"
          style="display:block;width:100%;border-radius:0 0 var(--radius,14px) var(--radius,14px);cursor:crosshair;outline:none"
          tabindex="0"></canvas>
        <div id="questBattleOverlay" class="quest-battle-overlay"></div>
      </div>
    </section>`;
}

// ================================================================ END MIS QUEST

const VIEWS = {
  dashboard: vDashboard, announcements: vAnnouncements,
  attendance: vAttendance, notes: vNotes, quizzes: vQuizzes, students: vStudents,
  home: vHome, squizzes: vStudentQuizzes, myattendance: vMyAttendance,
  quest: vQuest,
};

// ================================================================ ACTIONS
const actions = {
  loginTab: (d) => { loginTab = d.tab; render(); },
  logout,
  nav: (d) => {
    // clean up timer and quest when navigating away
    if (d.view !== "squizzes") clearTimer();
    if (d.view !== "quest") {
      cancelAnimationFrame(quest.animFrame);
      const qc = document.getElementById("questCanvas");
      if (qc && qc._cleanup) qc._cleanup();
    }
    view = d.view; ui.taking = null; ui.lastAttempt = null; render(); window.scrollTo(0, 0);
  },

  // attendance
  setStatus: (d) => {
    const cur = rec(ui.selSession, d.st).status;
    setRec(ui.selSession, d.st, { status: cur === d.status ? "" : d.status });
    render();
  },
  markAll: () => { db.students.forEach((s) => setRec(ui.selSession, s.id, { status: "present" })); render(); },
  toggleCheckin: () => { const s = db.sessions.find((x) => x.id === ui.selSession); s.open = !s.open; save(); render(); },
  newCode: () => { const s = db.sessions.find((x) => x.id === ui.selSession); s.code = newCode(); save(); render(); },
  deleteSession: () => {
    const s = db.sessions.find((x) => x.id === ui.selSession);
    if (!confirm(`Delete session "${s.title}" and its attendance records?`)) return;
    db.sessions = db.sessions.filter((x) => x.id !== s.id);
    delete db.attendance[s.id];
    ui.selSession = null; save(); render();
  },
  exportCsv: () => {
    const lines = [["Date", "Session", "Student ID", "Name", "Status", "Note"]];
    sortedSessions().forEach((s) => db.students.forEach((st) => {
      const r = rec(s.id, st.id);
      lines.push([s.date, s.title, st.id, st.name, r.status, r.note]);
    }));
    const csv = lines.map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${COURSE.code}_attendance.csv`;
    a.click();
  },

  // notes
  editNote: (d) => { ui.editingNote = d.id; render(); window.scrollTo(0, 0); },
  cancelEdit: () => { ui.editingNote = null; render(); },
  deleteNote: (d) => {
    if (!confirm("Delete this note?")) return;
    db.notes = db.notes.filter((n) => n.id !== d.id); save(); render();
  },

  // announcements
  editAnn: (d) => { ui.editingAnn = d.id; render(); window.scrollTo(0, 0); },
  cancelAnn: () => { ui.editingAnn = null; render(); },
  deleteAnn: (d) => {
    if (!confirm("Delete this announcement?")) return;
    db.announcements = db.announcements.filter((a) => a.id !== d.id); save(); render();
  },

  // quiz (lecturer)
  newQuiz: () => { ui.draft = { title: "", chapter: "", timeLimitMins: 0, questions: [emptyQuestion()] }; render(); },
  editQuiz: (d) => { ui.draft = JSON.parse(JSON.stringify(db.quizzes.find((q) => q.id === d.id))); render(); window.scrollTo(0, 0); },
  cancelQuiz: () => { ui.draft = null; render(); },
  addQ: () => { ui.draft.questions.push(emptyQuestion()); render(); },
  removeQ: (d) => { ui.draft.questions.splice(+d.i, 1); render(); },
  togglePublish: (d) => { const q = db.quizzes.find((x) => x.id === d.id); q.published = !q.published; save(); render(); },
  showResults: (d) => { ui.resultsQuiz = d.id; render(); },
  closeResults: () => { ui.resultsQuiz = null; render(); },
  deleteQuiz: (d) => {
    if (!confirm("Delete this quiz and all its results?")) return;
    db.quizzes = db.quizzes.filter((q) => q.id !== d.id);
    db.results = db.results.filter((r) => r.quizId !== d.id);
    if (ui.resultsQuiz === d.id) ui.resultsQuiz = null;
    save(); render();
  },

  // students
  removeStudent: (d) => {
    if (!confirm(`Remove ${studentName(d.id)}? Their attendance and quiz results will be deleted.`)) return;
    db.students = db.students.filter((s) => s.id !== d.id);
    Object.values(db.attendance).forEach((a) => delete a[d.id]);
    db.results = db.results.filter((r) => r.studentId !== d.id);
    save(); render();
  },

  // quiz (student)
  startQuiz: (d) => { view = "squizzes"; ui.taking = d.id; ui.lastAttempt = null; clearTimer(); render(); window.scrollTo(0, 0); },
  cancelTake: () => { clearTimer(); ui.taking = null; render(); },
  closeReview: () => { ui.lastAttempt = null; render(); },

  // MIS Quest
  questStart: () => {
    questReset();
    questDungeonRef = buildDungeon();
    quest.active = true;
    render();
    // Wire up after render — canvas now exists in DOM
    requestAnimationFrame(() => {
      const canvas = document.getElementById("questCanvas");
      if (!canvas) return;
      canvas.focus();
      const kd = (e) => {
        if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d","W","A","S","D"].includes(e.key)) {
          e.preventDefault();
          questHandleKey(e, true);
        }
      };
      const ku = (e) => questHandleKey(e, false);
      window.addEventListener("keydown", kd);
      window.addEventListener("keyup", ku);
      canvas._cleanup = () => {
        window.removeEventListener("keydown", kd);
        window.removeEventListener("keyup", ku);
      };
      questLoop();
    });
  },
  questReset: () => {
    const canvas = document.getElementById("questCanvas");
    if (canvas && canvas._cleanup) canvas._cleanup();
    questReset();
    render();
  },
};

const forms = {
  login: doLogin,
  newSession: (f) => {
    const s = { id: uid(), date: f.elements.date.value, title: f.elements.title.value.trim(), code: newCode(), open: true };
    db.sessions.push(s); ui.selSession = s.id; save(); render();
    toast("Session created – check-in is open");
  },
  note: (f) => {
    const data = { chapter: f.elements.chapter.value.trim(), title: f.elements.title.value.trim(), content: f.elements.content.value.trim() };
    if (ui.editingNote) Object.assign(db.notes.find((n) => n.id === ui.editingNote), data);
    else db.notes.push({ id: uid(), created: toISO(new Date()), ...data });
    ui.editingNote = null; save(); render();
    toast("Note saved");
  },
  announcement: (f) => {
    const data = { title: f.elements.title.value.trim(), body: f.elements.body.value.trim() };
    if (ui.editingAnn) {
      Object.assign(db.announcements.find((a) => a.id === ui.editingAnn), data);
    } else {
      db.announcements.push({ id: uid(), createdAt: Date.now(), ...data });
    }
    ui.editingAnn = null; save(); render();
    toast("Announcement posted");
  },
  quiz: () => {
    const d = ui.draft;
    if (!d.title.trim()) { alert("Please enter a quiz title."); return; }
    if (d.id) {
      const i = db.quizzes.findIndex((q) => q.id === d.id);
      db.quizzes[i] = d;
    } else {
      db.quizzes.push({ ...d, id: uid(), published: false });
    }
    ui.draft = null; save(); render();
    toast("Quiz saved – click Publish to make it visible to students");
  },
  addStudent: (f) => {
    const id = f.elements.id.value.trim().toUpperCase(), name = f.elements.name.value.trim();
    if (db.students.some((s) => s.id.toUpperCase() === id)) { alert("That Student ID already exists."); return; }
    db.students.push({ id, name }); save(); render();
    toast("Student added");
  },
  bulkStudents: (f) => {
    let added = 0;
    f.elements.list.value.split("\n").forEach((line) => {
      const [id, ...rest] = line.split(",");
      const name = rest.join(",").trim();
      const sid = (id || "").trim().toUpperCase();
      if (sid && name && !db.students.some((s) => s.id.toUpperCase() === sid)) { db.students.push({ id: sid, name }); added++; }
    });
    save(); render();
    toast(`${added} student(s) imported`);
  },
  checkin: (f) => {
    const code = f.elements.code.value.trim();
    const s = db.sessions.find((x) => x.open && x.code === code);
    if (!s) { alert("Invalid code, or check-in is closed."); return; }
    const cur = rec(s.id, user.id).status;
    if (attended(cur)) { toast("You are already checked in"); return; }
    setRec(s.id, user.id, { status: "present" });
    render();
    toast(`🎉 Checked in: ${s.title}`);
    confetti();
  },
  submitQuiz: (f, autoSubmit = false) => {
    clearTimer();
    const q = db.quizzes.find((x) => x.id === ui.taking);
    // For auto-submit, unanswered questions count as -1 (wrong)
    const answers = q.questions.map((_, i) => {
      const radio = f[`q${i}`];
      if (!radio || radio.value === "") return -1;
      return +radio.value;
    });
    const score = answers.filter((a, i) => a === q.questions[i].answer).length;
    db.results.push({ quizId: q.id, studentId: user.id, score, total: q.questions.length, date: toISO(new Date()) });
    save();
    ui.taking = null;
    ui.lastAttempt = { quizId: q.id, answers, score, total: q.questions.length };
    render(); window.scrollTo(0, 0);
    if (pct(score, q.questions.length) >= 80) confetti();
  },
};

const inputs = {
  attNote: (el) => setRec(ui.selSession, el.dataset.st, { note: el.value }),
  noteSearch: (el) => { ui.noteSearch = el.value; $("#noteList").innerHTML = noteListHTML(user.role === "lecturer"); },
  draftTitle: (el) => (ui.draft.title = el.value),
  draftChapter: (el) => (ui.draft.chapter = el.value),
  draftTimeLimitMins: (el) => (ui.draft.timeLimitMins = Math.max(0, +el.value || 0)),
  draftQ: (el) => (ui.draft.questions[+el.dataset.i].q = el.value),
  draftOpt: (el) => (ui.draft.questions[+el.dataset.i].options[+el.dataset.j] = el.value),
};

const changes = {
  selSession: (el) => { ui.selSession = el.value; render(); },
  noteChapter: (el) => { ui.noteChapter = el.value; $("#noteList").innerHTML = noteListHTML(user.role === "lecturer"); },
  draftAns: (el) => (ui.draft.questions[+el.dataset.i].answer = +el.dataset.j),
};

// ================================================================ GOOSE BOT
// A fully-offline AI-flavoured chatbot for students.
// Knows the course content, the student's own stats, and has a sassy goose personality.

const GOOSE_NAME = "Goose";
const GOOSE_AVT  = "🪿";

// ---- knowledge base: topic → facts from course notes
const GOOSE_KB = [
  {
    keys: ["mis", "management information", "what is mis"],
    answer: "MIS stands for **Management Information System** — a system that collects, processes and presents information to help managers make decisions. It's literally the whole course we're in, so… good luck forgetting that! 🪿",
  },
  {
    keys: ["tps", "transaction processing"],
    answer: "**TPS (Transaction Processing System)** records day-to-day routine transactions — like sales, payroll, reservations. Used by operational staff. Think of it as the boring but super-important backbone of every business. 📋",
  },
  {
    keys: ["dss", "decision support"],
    answer: "**DSS (Decision Support System)** helps managers analyse semi-structured decisions using 'what-if' scenarios. It's like a smart calculator that says 'here are your options, human — choose wisely.' 🤔",
  },
  {
    keys: ["ess", "executive support", "executive information"],
    answer: "**ESS / EIS (Executive Support System)** provides dashboards and trend summaries for top-level management. The big bosses need pretty charts, not raw data. 📊",
  },
  {
    keys: ["data", "information", "knowledge", "data vs information"],
    answer: "Quick recap 🪿:\n• **Data** = raw facts (e.g. '85', 'Ali')\n• **Information** = processed data with meaning (e.g. 'Ali scored 85%')\n• **Knowledge** = understanding gained from information (e.g. 'Ali understands Chapter 1')\nThe exam WILL ask this. I'm just saying. 👀",
  },
  {
    keys: ["components", "hardware", "software", "people", "procedures", "network"],
    answer: "The 6 components of an IS:\n1. **Hardware** – physical devices\n2. **Software** – the programs\n3. **Data** – stored facts\n4. **Procedures** – rules for using the system\n5. **People** – users & IT staff\n6. **Network** – connects everything\n\nMemory trick: **HSDPPN** — 'Has Six Ducks Paddling Past Nights' 🦆",
  },
  {
    keys: ["dbms", "database", "database management"],
    answer: "A **Database** is an organised collection of related data. A **DBMS** is the software to manage it (e.g. MySQL, Oracle). Benefits: less redundancy, better integrity, stronger security, easier sharing. 🗃️",
  },
  {
    keys: ["ecommerce", "e-commerce", "b2c", "b2b", "c2c", "g2c"],
    answer: "E-Commerce models 🛒:\n• **B2C** — Business to Consumer (Shopee, Lazada)\n• **B2B** — Business to Business (supplier → factory)\n• **C2C** — Consumer to Consumer (Carousell)\n• **G2C** — Government to Citizen (online tax filing)\n\nJust remember: who is selling to whom! 🪿",
  },
  {
    keys: ["ethics", "privacy", "security", "threat", "malware", "virus", "phishing"],
    answer: "Chapter 5 vibes 🛡️:\n• **Threats**: viruses, malware, phishing, hacking, human error\n• **Controls**: strong passwords, firewalls, antivirus, encryption, regular backups\n• **Ethics**: privacy, intellectual property, accuracy of data\n\nBasic rule: don't click suspicious links! Unlike a certain goose who clicks everything. 🪿",
  },
  {
    keys: ["quiz", "quiz tip", "how to pass", "study tip", "exam tip"],
    answer: "GOOSE EXAM TIPS 🪿📝:\n1. Read the question TWICE — MIS has tricky wording\n2. TPS = operational, MIS = middle mgmt, DSS = semi-structured, ESS = top-level\n3. Data → Information → Knowledge (always in this order!)\n4. 6 IS components: Hardware, Software, Data, Procedures, People, Network\n5. Breathe. You got this. I believe in you! 🎉",
  },
  {
    keys: ["chapter 1", "chapter one", "intro"],
    answer: "**Chapter 1 – Introduction to Information Systems** covers:\n• What is data, information, knowledge\n• The 6 components of an IS\n• Types of IS (TPS, MIS, DSS, ESS)\n\nPro tip: Chapter 1 is basically the foundation of everything else. Nail this and the rest makes sense! 🏗️",
  },
  {
    keys: ["chapter 2"],
    answer: "**Chapter 2 – IS in Organisations** covers the types of IS in a business hierarchy:\n• TPS at the bottom (operational)\n• MIS in the middle (management)\n• DSS for decisions\n• ESS at the top (executive)\n\nThink of it like a pyramid 🔺 of information needs!",
  },
  {
    keys: ["chapter 3"],
    answer: "**Chapter 3 – Data & Knowledge Management** covers databases, DBMS, data warehouses and data mining.\n\nKey point: a **data warehouse** stores historical data from many sources for analysis. **Data mining** finds hidden patterns in big datasets. 🔍",
  },
  {
    keys: ["chapter 4", "telecom", "internet", "e-business"],
    answer: "**Chapter 4 – Telecommunications, Internet & E-Business** covers networks, the internet, and e-commerce models (B2C, B2B, C2C, G2C).\n\nFun fact: the internet is just a very large network. Groundbreaking, I know. 🌐🪿",
  },
  {
    keys: ["chapter 5"],
    answer: "**Chapter 5 – Ethics, Privacy & Information Security** covers cyber threats, security controls, and ethical issues like privacy and intellectual property.\n\nRemember: with great data comes great responsibility! 🦸",
  },
  {
    keys: ["attendance", "my attendance", "how many", "absent", "present"],
    answer: null, // handled dynamically
  },
  {
    keys: ["score", "my score", "my quiz", "how did i do", "my result"],
    answer: null, // handled dynamically
  },
  {
    keys: ["honk", "goose", "who are you", "what are you", "hello goose", "hi goose"],
    answer: "HONK HONK! 🪿 I'm **Goose**, your friendly (sometimes chaotic) MIS study buddy! I know all about your course content, can check your attendance and quiz scores, and I'm always here to honk helpful facts at you. What do you need? 🪿",
  },
  {
    keys: ["joke", "funny", "make me laugh"],
    answer: null, // handled with random jokes
  },
  {
    keys: ["help", "what can you do", "commands"],
    answer: "Here's what I can help with 🪿:\n• **Course content** — ask about any chapter or concept!\n• **My attendance** — 'what's my attendance?'\n• **My quiz score** — 'how did I do in quizzes?'\n• **Study tips** — 'give me quiz tips'\n• **Jokes** — 'tell me a joke'\n• **Just honk** — literally type 'honk'\n\nI'm basically a very smart goose. 🏆",
  },
];

const GOOSE_JOKES = [
  "Why did the goose join the IT course? Because it heard there was a LOT of **data** to eat! 🪿😂",
  "How does a goose store data? In a **POND** — Persistent Object Networked Database! Okay I made that up. 🦆",
  "What do you call a goose who aces every quiz? An **ace-cident**. The goose didn't even study. 🪿💅",
  "Why did the student fail the MIS exam? They confused TPS with 'Tea Please Sir'. Easy mistake. ☕",
  "HONK HONK! That's goose for 'your code has a bug'. Actually no, I just wanted to honk. 🪿",
  "What's a goose's favourite data structure? A **linked list** — because geese always walk in a line! 🦆🦆🦆",
  "Why did the lecturer cross the road? To get to the other **slide**. 😂🪿",
];

const GOOSE_GREETINGS = [
  "HONK HONK! 🪿 Ready to ace this course?",
  "Oh hello there, human! 🪿 Need some MIS wisdom?",
  "Goose is IN. What can I honk at you today? 🪿",
  "Ahh a student approaches! Fear not — Goose knows all. 🪿✨",
  "HONK! Ready to study? Or at least pretend to? 🪿",
];

const GOOSE_FALLBACK = [
  "Hmm, I'm not sure about that one 🪿… but I'm very confident about everything in Chapters 1–5! Try asking me about a topic.",
  "HONK? I understood some of those words. Try asking about MIS, databases, e-commerce, or quiz tips! 🪿",
  "That's outside my pond 🌊. I'm best with MIS course stuff — chapters, concepts, your attendance and quiz scores!",
  "I'm a goose, not a miracle worker 🪿. Ask me about the course content and I'll honk the answer right back!",
];

// ---- bot state (not in ui to survive re-renders)
const goose = {
  open: false,
  history: [], // [{ from: "user"|"bot", text }]
};

function gooseReply(input) {
  const msg = input.toLowerCase().trim();

  // greetings
  if (/^(hi|hello|hey|sup|yo|hola|honk)\b/.test(msg)) {
    return GOOSE_GREETINGS[Math.floor(Math.random() * GOOSE_GREETINGS.length)];
  }

  // joke
  if (/joke|funny|laugh|hilarious/.test(msg)) {
    return GOOSE_JOKES[Math.floor(Math.random() * GOOSE_JOKES.length)];
  }

  // personal attendance
  if (/attendance|how many.*absent|how many.*present|my rate/.test(msg)) {
    const rate = studentRate(user.id);
    if (rate === null) return "You have no recorded sessions yet, so your attendance is… technically perfect? 🪿 (There's nothing to miss!)";
    const verdict = rate >= 80 ? "🎉 That's above 80% — keep it up!" : "😬 That's below 80%… the warning zone. Time to show up more!";
    return `Your attendance rate is **${rate}%**. ${verdict} 🪿`;
  }

  // personal quiz
  if (/my score|my quiz|how did i do|my result|my average/.test(msg)) {
    const avg = studentQuizAvg(user.id);
    const taken = db.quizzes.filter((q) => bestResult(q.id, user.id)).length;
    const total = db.quizzes.filter((q) => q.published).length;
    if (!taken) return "You haven't attempted any quizzes yet! 🪿 Go try one — I promise it won't hurt. Much.";
    const verdict = avg >= 80 ? "Impressive! 🏆" : avg >= 50 ? "Not bad! Review your notes and try again 📚" : "Yikes — but every expert was once a beginner! 💪";
    return `You've completed **${taken}/${total}** quizzes with an average of **${avg}%**. ${verdict} 🪿`;
  }

  // KB lookup
  for (const entry of GOOSE_KB) {
    if (entry.keys.some((k) => msg.includes(k))) {
      if (entry.answer) return entry.answer;
    }
  }

  // fallback
  return GOOSE_FALLBACK[Math.floor(Math.random() * GOOSE_FALLBACK.length)];
}

function gooseMsgHTML(msg) {
  // bold **text** markdown
  const html = esc(msg).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  return html;
}

function renderGoose() {
  // remove existing widget first
  const old = $("#goose-widget");
  if (old) old.remove();

  if (!user || user.role !== "student") return;

  const widget = document.createElement("div");
  widget.id = "goose-widget";
  widget.innerHTML = `
    <button class="goose-fab" id="gooseFab" title="Chat with Goose Bot">
      <span class="goose-fab-ico">${GOOSE_AVT}</span>
      ${!goose.open && goose.history.length === 0 ? `<span class="goose-ping"></span>` : ""}
    </button>
    ${goose.open ? `
    <div class="goose-panel">
      <div class="goose-header">
        <span class="goose-hd-ico">${GOOSE_AVT}</span>
        <div>
          <strong>${GOOSE_NAME} Bot</strong>
          <small>Your MIS study buddy ✨</small>
        </div>
        <button class="goose-close" id="gooseClose">✕</button>
      </div>
      <div class="goose-body" id="gooseBody">
        ${goose.history.length === 0 ? `
          <div class="goose-bubble bot">
            ${gooseMsgHTML(GOOSE_GREETINGS[0])}<br><br>
            Ask me about <strong>MIS topics</strong>, your <strong>attendance</strong>, <strong>quiz scores</strong>, or just say <strong>honk</strong>! 🪿
          </div>` : ""}
        ${goose.history.map((m) => `<div class="goose-bubble ${m.from}">${gooseMsgHTML(m.text)}</div>`).join("")}
      </div>
      <div class="goose-footer">
        <div class="goose-chips">
          ${["My attendance", "My quiz score", "Quiz tips", "Tell me a joke", "What is MIS?"].map((c) =>
            `<button class="goose-chip" data-goose-chip="${esc(c)}">${c}</button>`).join("")}
        </div>
        <form class="goose-input-row" id="gooseForm">
          <input id="gooseInput" type="text" placeholder="Ask Goose anything…" autocomplete="off" maxlength="200">
          <button type="submit" class="goose-send">🪿</button>
        </form>
      </div>
    </div>` : ""}
  `;
  document.body.appendChild(widget);

  // ---- bind events
  document.getElementById("gooseFab").onclick = () => {
    goose.open = !goose.open;
    renderGoose();
    if (goose.open) setTimeout(() => { const b = document.getElementById("gooseBody"); if (b) b.scrollTop = b.scrollHeight; }, 50);
  };
  if (goose.open) {
    document.getElementById("gooseClose").onclick = () => { goose.open = false; renderGoose(); };
    document.getElementById("gooseForm").onsubmit = (e) => { e.preventDefault(); gooseSend(); };

    document.querySelectorAll("[data-goose-chip]").forEach((btn) => {
      btn.onclick = () => { gooseSend(btn.dataset.gooseChip); };
    });

    const inp = document.getElementById("gooseInput");
    if (inp) inp.focus();
  }
}

function gooseSend(text) {
  const inp = document.getElementById("gooseInput");
  const msg = (text || (inp ? inp.value.trim() : "")).trim();
  if (!msg) return;
  if (inp) inp.value = "";

  goose.history.push({ from: "user", text: msg });
  renderGoose();

  // scroll to bottom, then reply after short delay
  setTimeout(() => {
    const body = document.getElementById("gooseBody");
    if (body) body.scrollTop = body.scrollHeight;
    goose.history.push({ from: "bot", text: gooseReply(msg) });
    renderGoose();
    setTimeout(() => { const b = document.getElementById("gooseBody"); if (b) b.scrollTop = b.scrollHeight; }, 50);
  }, 320);
}

// ---- event delegation (set once on #app)
app.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el.dataset, el); }
});
app.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form]");
  if (f && forms[f.dataset.form]) { e.preventDefault(); forms[f.dataset.form](f); }
});
app.addEventListener("input", (e) => {
  const el = e.target.closest("[data-input]");
  if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el);
});
app.addEventListener("change", (e) => {
  const el = e.target.closest("[data-change]");
  if (el && changes[el.dataset.change]) changes[el.dataset.change](el);
});

// ---- boot
if (FIREBASE_ENABLED) {
  initFirebase();
  render(); renderGoose();
} else {
  loadLocalStorage();
  render(); renderGoose();
}
