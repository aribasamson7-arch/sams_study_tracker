/* =========================================================
   MY STUDY TRACKER - app.js
   ---------------------------------------------------------
   HTML = the structure (what is on the page)
   CSS  = the looks (colours, sizes, layout)
   JS   = the behaviour (what happens when you click, type,
          and how data is saved)

   This file is split into small parts:
     1. Saving & loading data
     2. Small helper functions
     3. Navigation (switching tabs)
     4. Units
     5. Tasks
     6. Study timer & sessions
     7. Grades
    7b. Timetable
     8. Dashboard (+ 8b. Home page)
     9. Backup (export / import / reset)
    10. Study Assistant (floating chat)
    11. Accounts: sign up, log in, profile (many users)
    12. Lively extras (dark mode, pop-up messages, confetti)
    13. Install as an app (PWA)
    14. Reminders (phone notifications, bro-code style 😂)
    15. Notes (lecture notes saved by unit + reader)
   15b. Exams (exam timetable + revision plan)  NEW
    16. Start the app
    17. Fingerprint login
    18. Upload a timetable (the app reads PDFs and photos)
    19. Course & university picker (type "CS", "BHR", "UON"...)
    20. Next class countdown, morning summary, attendance, streaks & badges, exam plan
    21. Share timetable (QR / link), add to calendar, welcome tour
   ========================================================= */


/* ---------------------------------------------------------
   1. SAVING & LOADING DATA
   localStorage is a small storage space inside your browser.
   It keeps data even after you close the page.
   It can only store text, so we turn our data into text
   with JSON.stringify() and back with JSON.parse().

   MANY USERS: every person who signs up on this device gets
   their OWN copy, saved under their username, e.g.
   "studyTrackerData:sam_cs". Nobody else can see it.
   --------------------------------------------------------- */
const STORAGE_KEY = "studyTrackerData";

// Who is logged in right now (their username), or null
let currentUser = null;

// Adds the username to a storage name: "studyTrackerData" -> "studyTrackerData:sam_cs"
function userKey(base) {
  return base + ":" + currentUser;
}

// A brand-new, empty tracker
function emptyData() {
  return { units: [], tasks: [], sessions: [], timetable: [], exams: [], revision: [] };
}

// Ready-made units for Maseno BSc Computer Science, Year 1 (New Syllabus), Semester 1, 2026/2027.
// New users can add these in one tap when they sign up.
function masenoUnits() {
  return [
    { id: makeId(), code: "CIR 101", name: "Discrete Structures I", credits: 3, lecturer: "SMASS", cat: null, exam: null },
    { id: makeId(), code: "CIR 103", name: "Electrical Principles", credits: 3, lecturer: "Mr. Nyabundi", cat: null, exam: null },
    { id: makeId(), code: "CIR 107", name: "Computer Applications", credits: 3, lecturer: "Dr. Vivian", cat: null, exam: null },
    { id: makeId(), code: "CCS 115", name: "Introduction to Networks and Internet Technologies", credits: 3, lecturer: "Dr. Obuhuma", cat: null, exam: null },
    { id: makeId(), code: "CCS 117", name: "Fundamentals of Computing", credits: 3, lecturer: "Mr. Abwao", cat: null, exam: null },
    { id: makeId(), code: "CCS 119", name: "Introduction to Digital Logic", credits: 3, lecturer: "Prof. McOyowo", cat: null, exam: null },
    { id: makeId(), code: "CCS 121", name: "Introduction to Programming", credits: 3, lecturer: "Mr. Adongo", cat: null, exam: null },
    { id: makeId(), code: "MAS 103", name: "Introduction to Probability Theory", credits: 3, lecturer: "SMASS", cat: null, exam: null },
    { id: makeId(), code: "AEN 105", name: "Communication Skills", credits: 3, lecturer: "Online", cat: null, exam: null }
  ];
}
const MASENO_ELEARNING = "https://elearning.maseno.ac.ke/?redirect=0";

// Load the logged-in user's tracker
function loadData() {
  try {
    const saved = localStorage.getItem(userKey(STORAGE_KEY));
    if (saved) {
      const loaded = JSON.parse(saved);
      if (!loaded.timetable) loaded.timetable = [];
      // ... and no exams or revision plan yet
      if (!loaded.exams) loaded.exams = [];
      if (!loaded.revision) loaded.revision = [];
      return loaded;
    }
  } catch (error) {
    console.log("Could not load saved data:", error);
  }
  return emptyData();
}

function saveData() {
  if (!currentUser) return;   // nobody logged in: nothing to save
  try {
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(data));
  } catch (error) {
    console.log("Could not save data:", error);
  }
  schedulePushSync();   // if phone reminders are on, send the new timetable / tasks to the reminder server
}

// "data" holds everything for the logged-in user: units, tasks, study sessions and timetable.
let data = emptyData();


/* ---------------------------------------------------------
   2. SMALL HELPER FUNCTIONS
   --------------------------------------------------------- */

// Makes a random unique id like "lq3x9a2k" so each item can be found later.
function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Shortcut: $("unitForm") is the same as document.getElementById("unitForm")
function $(id) {
  return document.getElementById(id);
}

// Stops people typing HTML code into inputs and breaking the page.
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Today's date as "2026-11-28" (the format <input type="date"> uses).
function todayString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

// How many days from today until a date (negative = it already passed).
function daysUntil(dateString) {
  const oneDay = 1000 * 60 * 60 * 24;
  const target = new Date(dateString + "T00:00:00");
  const today = new Date(todayString() + "T00:00:00");
  return Math.round((target - today) / oneDay);
}

// Find a unit's code using its id. Example: "CCS 101"
function unitCode(unitId) {
  const unit = data.units.find(function (u) { return u.id === unitId; });
  return unit ? unit.code : "General";
}

// Fill every dropdown that has class="unit-select" with your units.
function fillUnitDropdowns() {
  const dropdowns = document.querySelectorAll(".unit-select");
  dropdowns.forEach(function (select) {
    const previous = select.value;
    let options = '<option value="">General / no unit</option>';
    data.units.forEach(function (unit) {
      options += '<option value="' + unit.id + '">' + escapeHTML(unit.code + " – " + unit.name) + "</option>";
    });
    select.innerHTML = options;
    select.value = previous; // keep what was selected before
  });
}


/* ---------------------------------------------------------
   3. NAVIGATION
   All five sections are in index.html, but only the one
   with class "active" is visible (see .section in CSS).
   Clicking a nav button moves the "active" class.
   --------------------------------------------------------- */
function setupNavigation() {
  const buttons = document.querySelectorAll("button.nav-btn[data-section]"); // only buttons that open a page
  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      // remove "active" from every button and every section
      buttons.forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".section").forEach(function (s) { s.classList.remove("active"); });

      // add "active" to the clicked button and its section
      button.classList.add("active");
      $(button.dataset.section).classList.add("active");

      // update the top line, e.g. "Study Tracker > Timetable"
      $("crumb").textContent = button.textContent.trim();
      // show "← Home" on every page except Home itself
      $("backHome").hidden = button.dataset.section === "home";
      window.scrollTo(0, 0);

      renderAll(); // refresh so numbers are up to date
    });
  });
}


/* ---------------------------------------------------------
   4. UNITS
   --------------------------------------------------------- */
function renderUnits() {
  if (data.units.length === 0) {
    $("unitTable").innerHTML = '<tr><td colspan="5" class="hint">No units yet. Add your first unit above.</td></tr>';
    return;
  }
  let rows = "";
  data.units.forEach(function (unit) {
    rows += "<tr>" +
      "<td><strong>" + escapeHTML(unit.code) + "</strong></td>" +
      // a unit with no name (e.g. from an uploaded timetable) gets a "Name missing" label
      "<td>" + (hasRealName(unit) ? escapeHTML(unit.name) : '<span class="badge soon">Name missing · tap ✎</span>') + "</td>" +
      "<td>" + unit.credits + "</td>" +
      "<td>" + escapeHTML(unit.lecturer || "–") + "</td>" +
      '<td style="white-space:nowrap"><button class="icon-btn edit" title="Edit" onclick="startEditUnit(\'' + unit.id + '\')">✎</button>' +
      '<button class="icon-btn" title="Delete" onclick="deleteUnit(\'' + unit.id + '\')">✕</button></td>' +
      "</tr>";
  });
  $("unitTable").innerHTML = rows;
}

function deleteUnit(id) {
  if (!confirm("Delete this unit? Its tasks and study sessions will stay but show as 'General'.")) return;
  data.units = data.units.filter(function (u) { return u.id !== id; });
  saveData();
  renderAll();
}

// --- Adding and editing units ---
let editingUnitId = null;   // null = adding a new unit; an id = editing that unit

function setupUnitForm() {
  $("unitForm").addEventListener("submit", function (event) {
    event.preventDefault(); // stop the page from reloading
    const code = normalizeCode($("unitCode").value);
    const details = {
      code: code,
      name: $("unitName").value.trim(),
      credits: Number($("unitCredits").value),
      lecturer: $("unitLecturer").value.trim()
    };
    // two units can't have the same code
    const same = findUnitByCode(code);
    if (same && same.id !== editingUnitId) {
      alert("You already have a unit with the code " + same.code + ". Tap ✎ next to it to change it.");
      return;
    }
    if (editingUnitId) {
      const unit = data.units.find(function (u) { return u.id === editingUnitId; });
      const oldCode = unit.code;
      Object.assign(unit, details);                       // copy the new details into the unit
      if (oldCode !== code) renameUnitCode(oldCode, code); // new code: update timetable and notes too
      toast("Unit updated ✓");
    } else {
      details.id = makeId();
      details.cat = null;
      details.exam = null;
      data.units.push(details);
      toast("Unit added ✓");
    }
    saveData();
    stopEditUnit();
    renderAll();
  });
  $("unitCancel").addEventListener("click", stopEditUnit);
}

// Put a unit's details into the form so you can change them
function startEditUnit(id) {
  const unit = data.units.find(function (u) { return u.id === id; });
  editingUnitId = id;
  $("unitCode").value = unit.code;
  $("unitName").value = hasRealName(unit) ? unit.name : "";   // placeholder names start empty
  $("unitCredits").value = unit.credits;
  $("unitLecturer").value = unit.lecturer || "";
  $("unitFormTitle").textContent = "Edit " + unit.code;
  $("unitSubmit").textContent = "Save changes";
  $("unitCancel").hidden = false;
  $("unitForm").scrollIntoView({ behavior: "smooth", block: "center" });
  $("unitName").focus();
}

// Go back to "add a new unit" mode and clear the form
function stopEditUnit() {
  editingUnitId = null;
  $("unitForm").reset();
  $("unitCredits").value = 3;
  $("unitFormTitle").textContent = "Add a unit";
  $("unitSubmit").textContent = "Add unit";
  $("unitCancel").hidden = true;
}


/* ---------------------------------------------------------
   5. TASKS (assignments, CATs, exams...)
   --------------------------------------------------------- */

// The exact moment a task is due, as a Date.
// Older tasks saved without a time count as due at the end of that day (23:59).
function taskDeadline(task) {
  return new Date(task.due + "T" + (task.time || "23:59") + ":00");
}

// Used to sort tasks: earliest day AND time first
function taskSortKey(task) {
  return task.due + " " + (task.time || "23:59");
}

// The day and time in words, e.g. "Thursday 11 Dec · 2:00 PM"
function taskWhen(task) {
  const day = new Date(task.due + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
  return day + (task.time ? " · " + formatTime(task.time) : "");
}

// Minutes from now until the task is due (negative = already passed)
function minutesUntilTask(task) {
  return Math.round((taskDeadline(task) - new Date()) / 60000);
}

// Returns a coloured label: "Overdue", "In 2 h 15 min", "Tomorrow 8:00 AM", "In 3 days"...
function dueBadge(task) {
  if (task.done) return '<span class="badge">Done</span>';
  const days = daysUntil(task.due);
  const minsLeft = minutesUntilTask(task);
  if (minsLeft < 0) return '<span class="badge overdue">Overdue</span>';
  if (days === 0) {
    if (!task.time) return '<span class="badge soon">Due today</span>';
    const h = Math.floor(minsLeft / 60), mm = minsLeft % 60;
    return '<span class="badge soon">In ' + (h ? h + " h " : "") + mm + " min</span>";
  }
  if (days === 1) return '<span class="badge soon">Tomorrow' + (task.time ? " " + formatTime(task.time) : "") + "</span>";
  if (days <= 3) return '<span class="badge soon">In ' + days + " day" + (days === 1 ? "" : "s") + "</span>";
  return '<span class="badge">In ' + days + " days</span>";
}

function renderTasks() {
  const showDone = $("showDone").checked;

  // copy the list, hide completed ones (unless ticked), sort by due date
  const tasks = data.tasks
    .filter(function (t) { return showDone || !t.done; })
    .sort(function (a, b) { return taskSortKey(a).localeCompare(taskSortKey(b)); });

  if (tasks.length === 0) {
    $("taskList").innerHTML = '<li class="empty">Nothing here. Nice work!</li>';
    return;
  }

  let html = "";
  tasks.forEach(function (task) {
    html += '<li class="' + (task.done ? "done" : "") + '">' +
      '<input type="checkbox" ' + (task.done ? "checked" : "") + ' onchange="toggleTask(\'' + task.id + '\')">' +
      '<div class="grow"><div class="title">' + escapeHTML(task.title) + "</div>" +
      '<div class="meta">' + escapeHTML(unitCode(task.unitId)) + " · " + task.type + " · 📅 " + taskWhen(task) + "</div></div>" +
      dueBadge(task) +
      '<button class="icon-btn" title="Delete" onclick="deleteTask(\'' + task.id + '\')">✕</button>' +
      "</li>";
  });
  $("taskList").innerHTML = html;
}

function toggleTask(id) {
  const task = data.tasks.find(function (t) { return t.id === id; });
  task.done = !task.done; // flip true <-> false
  saveData();
  renderAll();
  if (task.done) {
    confetti();
    toast("Nice work! Task done 🎉");
  }
}

function deleteTask(id) {
  data.tasks = data.tasks.filter(function (t) { return t.id !== id; });
  saveData();
  renderAll();
}

function setupTaskForm() {
  $("taskForm").addEventListener("submit", function (event) {
    event.preventDefault();
    data.tasks.push({
      id: makeId(),
      title: $("taskTitle").value.trim(),
      unitId: $("taskUnit").value,
      type: $("taskType").value,
      due: $("taskDue").value,
      time: $("taskTime").value,     // e.g. "14:00"
      done: false
    });
    saveData();
    $("taskTitle").value = "";
    $("taskTime").value = "";
    renderAll();
    toast("Task added ✓");
  });
  $("showDone").addEventListener("change", renderTasks);
}


/* ---------------------------------------------------------
   6. STUDY TIMER & SESSIONS
   setInterval() runs a function again and again (here every
   second) so the clock counts down.
   --------------------------------------------------------- */
let timerMinutes = 25;     // chosen length
let secondsLeft = 25 * 60; // what the clock shows
let timerId = null;        // null = not running

function showTime() {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const text = String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  $("timerDisplay").textContent = text;
  document.title = timerId ? text + " · Studying" : "My Study Tracker";
}

function startOrPauseTimer() {
  if (timerId) {
    // it is running -> pause it
    clearInterval(timerId);
    timerId = null;
    $("timerStart").textContent = "Resume";
  } else {
    // it is stopped -> start it
    const endTime = Date.now() + secondsLeft * 1000;
    timerId = setInterval(function () {
      secondsLeft = Math.max(0, Math.round((endTime - Date.now()) / 1000));
      showTime();
      if (secondsLeft === 0) finishTimer();
    }, 1000);
    $("timerStart").textContent = "Pause";
  }
  showTime();
}

function resetTimer() {
  clearInterval(timerId);
  timerId = null;
  secondsLeft = timerMinutes * 60;
  $("timerStart").textContent = "Start";
  showTime();
}

function finishTimer() {
  addSession($("timerUnit").value, timerMinutes, todayString());
  resetTimer();
  alert("Well done! " + timerMinutes + " minutes saved. Take a short break.");
}

function addSession(unitId, minutes, date) {
  // remember the time too (for the 🦉 Night owl and 🐦 Early bird badges), but only for today's sessions
  data.sessions.push({ id: makeId(), unitId: unitId, minutes: minutes, date: date, time: date === todayString() ? nowTime() : null });
  saveData();
  renderAll();
  checkBadges();
}

function deleteSession(id) {
  data.sessions = data.sessions.filter(function (s) { return s.id !== id; });
  saveData();
  renderAll();
}

function renderSessions() {
  // newest first, only show the latest 8
  const recent = data.sessions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 8);
  if (recent.length === 0) {
    $("sessionList").innerHTML = '<li class="empty">No study sessions yet.</li>';
    return;
  }
  let html = "";
  recent.forEach(function (s) {
    html += '<li><div class="grow">' + escapeHTML(unitCode(s.unitId)) +
      '<div class="meta">' + s.date + "</div></div>" +
      '<span class="badge">' + s.minutes + " min</span>" +
      '<button class="icon-btn" title="Delete" onclick="deleteSession(\'' + s.id + '\')">✕</button></li>';
  });
  $("sessionList").innerHTML = html;
}

function setupTimer() {
  $("timerStart").addEventListener("click", startOrPauseTimer);
  $("timerReset").addEventListener("click", resetTimer);

  // the 25 / 45 / 60 minute buttons
  document.querySelectorAll(".timer-presets button").forEach(function (button) {
    button.addEventListener("click", function () {
      timerMinutes = Number(button.dataset.min);
      resetTimer();
    });
  });

  $("logDate").value = todayString();
  $("logForm").addEventListener("submit", function (event) {
    event.preventDefault();
    addSession($("logUnit").value, Number($("logMinutes").value), $("logDate").value);
    $("logMinutes").value = "";
    toast("Study session saved ✓");
  });
  showTime();
}


/* ---------------------------------------------------------
   7. GRADES
   Common Kenyan university grading:
     70-100 = A, 60-69 = B, 50-59 = C, 40-49 = D, below 40 = E (fail)
   Change these numbers if your handbook says otherwise.
   --------------------------------------------------------- */
function letterGrade(mark) {
  if (mark >= 70) return "A";
  if (mark >= 60) return "B";
  if (mark >= 50) return "C";
  if (mark >= 40) return "D";
  return "E";
}

function degreeClass(average) {
  if (average >= 70) return "First Class Honours";
  if (average >= 60) return "Second Class Upper";
  if (average >= 50) return "Second Class Lower";
  if (average >= 40) return "Pass";
  return "Fail";
}

// Average of all units that have BOTH marks, weighted by credit hours.
function calculateAverage() {
  let totalPoints = 0;
  let totalCredits = 0;
  data.units.forEach(function (u) {
    if (u.cat !== null && u.exam !== null) {
      totalPoints += (u.cat + u.exam) * u.credits;
      totalCredits += u.credits;
    }
  });
  if (totalCredits === 0) return null;
  return totalPoints / totalCredits;
}

function renderGrades() {
  if (data.units.length === 0) {
    $("gradeTable").innerHTML = '<tr><td colspan="5" class="hint">Add units first.</td></tr>';
  } else {
    let rows = "";
    data.units.forEach(function (u) {
      const hasBoth = u.cat !== null && u.exam !== null;
      const total = hasBoth ? u.cat + u.exam : null;
      const grade = hasBoth ? letterGrade(total) : "–";
      rows += "<tr>" +
        "<td><strong>" + escapeHTML(u.code) + "</strong><div class='hint'>" + escapeHTML(u.name) + "</div></td>" +
        '<td><input type="number" min="0" max="30" value="' + (u.cat ?? "") + '" onchange="setMark(\'' + u.id + '\', \'cat\', this.value, 30)"></td>' +
        '<td><input type="number" min="0" max="70" value="' + (u.exam ?? "") + '" onchange="setMark(\'' + u.id + '\', \'exam\', this.value, 70)"></td>' +
        "<td>" + (total ?? "–") + "</td>" +
        '<td class="grade-' + grade + '">' + grade + "</td>" +
        "</tr>";
    });
    $("gradeTable").innerHTML = rows;
  }

  const avg = calculateAverage();
  $("gradeSummary").innerHTML = avg === null
    ? "Enter both marks for at least one unit to see your average."
    : "Weighted average: <strong>" + avg.toFixed(1) + "%</strong> (" + letterGrade(avg) + ") · On track for: <strong>" + degreeClass(avg) + "</strong>";

  renderGpaChart();
}

// Grade points for GPA: A = 4, B = 3, C = 2, D = 1, E = 0
function gradePoints(mark) {
  if (mark >= 70) return 4;
  if (mark >= 60) return 3;
  if (mark >= 50) return 2;
  if (mark >= 40) return 1;
  return 0;
}

// GPA out of 4.0, weighted by credit hours (only units with both marks)
function calculateGPA() {
  let points = 0;
  let credits = 0;
  data.units.forEach(function (u) {
    if (u.cat !== null && u.exam !== null) {
      points += gradePoints(u.cat + u.exam) * u.credits;
      credits += u.credits;
    }
  });
  return credits === 0 ? null : points / credits;
}

// The bar chart: one bar per unit, length = total mark out of 100
function renderGpaChart() {
  const gpa = calculateGPA();
  $("gpaNum").textContent = gpa === null ? "–" : gpa.toFixed(2);

  const gradeLines = [40, 50, 60, 70];   // where D, C, B and A start
  // the grade letter sits in the middle of its band: E is 0-40, D is 40-50 ... A is 70-100
  const bandLabels = [[20, "E"], [45, "D"], [55, "C"], [65, "B"], [85, "A"]];

  // labels along the top
  let html = '<div class="gpa-scale">';
  bandLabels.forEach(function (band) {
    html += '<span style="left:' + band[0] + '%">' + band[1] + "</span>";
  });
  html += "</div>";

  // one row per unit
  data.units.forEach(function (u) {
    const hasBoth = u.cat !== null && u.exam !== null;
    const total = hasBoth ? u.cat + u.exam : null;
    const detail = hasBoth
      ? u.code + " · " + u.name + " · CAT " + u.cat + "/30 + Exam " + u.exam + "/70 = " + total + " (" + letterGrade(total) + ", " + gradePoints(total) + (gradePoints(total) === 1 ? " point)" : " points)")
      : u.code + " · " + u.name + " · no marks yet. Add them in the table above.";

    html += '<div class="gpa-row" tabindex="0" data-detail="' + escapeHTML(detail) + '">' +
      '<span class="gpa-unit">' + escapeHTML(u.code) + "</span>" +
      '<div class="gpa-track">';
    gradeLines.forEach(function (value) {
      html += '<span class="gpa-line" style="left:' + value + '%"></span>';
    });
    html += hasBoth
      ? '<span class="gpa-bar" style="width:' + total + '%"></span>'
      : '<span class="gpa-empty">No marks yet</span>';
    html += "</div>" +
      '<span class="gpa-value">' + (hasBoth ? total + " " + letterGrade(total) : "–") + "</span>" +
      "</div>";
  });
  html += '<p class="gpa-detail" id="gpaDetail">Tap a bar to see the details.</p>';
  $("gpaChart").innerHTML = html;

  // tapping or hovering a row shows its details underneath the chart
  document.querySelectorAll(".gpa-row").forEach(function (row) {
    function showDetail() {
      document.querySelectorAll(".gpa-row").forEach(function (r) { r.classList.remove("picked"); });
      row.classList.add("picked");
      $("gpaDetail").textContent = row.dataset.detail;
    }
    row.addEventListener("click", showDetail);
    row.addEventListener("mouseenter", showDetail);
    row.addEventListener("focus", showDetail);
  });
}

// Called when you type a mark. Keeps it between 0 and the maximum.
function setMark(unitId, field, value, max) {
  const unit = data.units.find(function (u) { return u.id === unitId; });
  if (value === "") {
    unit[field] = null;
  } else {
    unit[field] = Math.min(max, Math.max(0, Number(value)));
  }
  saveData();
  renderAll();
}


/* ---------------------------------------------------------
   7b. TIMETABLE (editable)
   Your classes are saved in data.timetable, so you can add,
   edit and delete them on the Timetable page.
   Times use the 24-hour clock ("15:00" = 3 PM) because that
   makes them easy to compare.
   --------------------------------------------------------- */

// The Maseno BSc CS Year 1, Semester 1 timetable. New users can add it in one tap when they sign up.
function getDefaultTimetable() {
  return [
    { id: makeId(), day: "Monday",    unit: "CCS 115", room: "TB2",         start: "09:00", end: "12:00" },
    { id: makeId(), day: "Monday",    unit: "MAS 103", room: "TB2",         start: "15:00", end: "17:00" },
    { id: makeId(), day: "Tuesday",   unit: "CCS 119", room: "TB2",         start: "10:00", end: "12:00" },
    { id: makeId(), day: "Tuesday",   unit: "CIR 103", room: "NL2",         start: "12:00", end: "15:00" },
    { id: makeId(), day: "Wednesday", unit: "CCS 121", room: "LAB 1, 3, 4", start: "08:00", end: "10:00" },
    { id: makeId(), day: "Wednesday", unit: "CIR 107", room: "LAB 5",       start: "13:00", end: "15:00" },
    { id: makeId(), day: "Thursday",  unit: "CCS 119", room: "TB2",         start: "10:00", end: "11:00" },
    { id: makeId(), day: "Friday",    unit: "CIR 107", room: "Online",      start: "07:00", end: "09:00" },
    { id: makeId(), day: "Friday",    unit: "CIR 101", room: "Online",      start: "10:00", end: "12:00" }
  ];
}

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

// Today's name, e.g. "Tuesday". getDay() gives 0 for Sunday, 1 for Monday...
function todayName() {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return names[new Date().getDay()];
}

// The time right now as "HH:MM", e.g. "14:05"
function nowTime() {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

// Turns "15:00" into "3:00 PM"
function formatTime(time) {
  const parts = time.split(":");      // "15:00" -> ["15", "00"]
  const hour = Number(parts[0]);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return hour12 + ":" + parts[1] + " " + ampm;
}

// Full unit name from a code, e.g. "CCS 121" -> "Introduction to Programming"
function unitName(code) {
  const unit = data.units.find(function (u) { return u.code === code; });
  return unit ? unit.name : "";
}

// All classes on one day, earliest first
function classesOn(day) {
  return data.timetable
    .filter(function (c) { return c.day === day; })
    .sort(function (a, b) { return a.start.localeCompare(b.start); });
}

// "past" = already ended, "now" = happening now, "" = later
function classStatus(c) {
  const now = nowTime();
  if (now >= c.end) return "past";
  if (now >= c.start) return "now";
  return "";
}

// The HTML for one class box. showActions = true adds the edit (✎) and delete (✕) buttons.
function classHTML(c, status, showActions) {
  const actions = showActions
    ? '<div class="class-actions">' +
        '<button class="icon-btn edit" title="Edit" onclick="startEditClass(\'' + c.id + '\')">✎</button>' +
        '<button class="icon-btn" title="Delete" onclick="deleteClass(\'' + c.id + '\')">✕</button>' +
      "</div>"
    : "";
  return '<div class="class-item ' + status + '">' + actions +
    '<div class="class-time">' + formatTime(c.start) + " – " + formatTime(c.end) + "</div>" +
    "<strong>" + escapeHTML(c.unit) + "</strong>" +
    (status === "now" ? ' <span class="badge soon">Now</span>' : "") +
    '<div class="meta">' + (realUnitName(c.unit)
      ? escapeHTML(realUnitName(c.unit))
      : (showActions ? '<span class="missing">No unit name yet · tap ✎ to add it</span>' : "")) + "</div>" +
    '<span class="badge' + (c.room === "Online" ? " online" : "") + '">' + escapeHTML(c.room) + "</span>" +
    "</div>";
}

// The Timetable tab: one card per weekday
function renderTimetable() {
  const today = todayName();
  // show Saturday too, but only if you have a Saturday class
  const days = classesOn("Saturday").length > 0 ? WEEK_DAYS.concat(["Saturday"]) : WEEK_DAYS;
  let html = "";
  days.forEach(function (day) {
    const isToday = day === today;
    html += '<div class="card day' + (isToday ? " today" : "") + '">';
    html += "<h3>" + day + (isToday ? ' <span class="badge">Today</span>' : "") + "</h3>";
    const classes = classesOn(day);
    if (classes.length === 0) html += '<p class="hint">No classes</p>';
    classes.forEach(function (c) {
      html += classHTML(c, isToday ? classStatus(c) : "", true);
    });
    html += "</div>";
  });
  $("weekGrid").innerHTML = html;
  fillTimetableUnits();
  // "Restore original timetable" only makes sense for people who used the Maseno preset
  $("ttRestoreRow").hidden = data.preset !== "maseno";
}

// Suggest your saved unit codes while you type in the timetable form
function fillTimetableUnits() {
  $("ttUnitList").innerHTML = data.units.map(function (u) {
    return '<option value="' + escapeHTML(u.code) + '">' + escapeHTML(hasRealName(u) ? u.name : "") + "</option>";
  }).join("");
}

// Units added from an uploaded timetable used to get a placeholder name. Those count as "no name".
function hasRealName(unit) {
  return !!(unit && unit.name && !/\(add the full name on the Units page\)$/.test(unit.name));
}

// A unit's real name from its code ("" if it has none yet)
function realUnitName(code) {
  const unit = findUnitByCode(code);
  return hasRealName(unit) ? unit.name : "";
}

// Tidy a unit code: " ccs121 " -> "CCS 121"
function normalizeCode(text) {
  return String(text || "").toUpperCase().replace(/\s+/g, " ").trim().replace(/^([A-Z]+)\s*(\d)/, "$1 $2");
}

// Find a unit by its code ("CCS121", "ccs 121" and "CCS 121" all match)
function findUnitByCode(code) {
  const key = normalizeCode(code).replace(/\s/g, "");
  return data.units.find(function (u) { return normalizeCode(u.code).replace(/\s/g, "") === key; });
}

// Get the unit with this code, or add it if it is new. A name you give replaces the old name.
function ensureUnit(code, name) {
  code = normalizeCode(code);
  name = String(name || "").trim();
  let unit = findUnitByCode(code);
  if (unit) {
    if (name && name !== unit.name) unit.name = name;   // a name you type replaces the old (or missing) one
  } else {
    unit = { id: makeId(), code: code, name: name, credits: 3, lecturer: "", cat: null, exam: null };
    data.units.push(unit);
  }
  return unit;
}

// A unit got a new code: move its classes, attendance and saved notes to the new code.
// (Tasks, study sessions and marks use the unit's id, so they follow automatically.)
function renameUnitCode(oldCode, newCode) {
  data.timetable.forEach(function (c) { if (c.unit === oldCode) c.unit = newCode; });
  Object.keys(data.attendance || {}).forEach(function (key) {
    if (data.attendance[key].unit === oldCode) data.attendance[key].unit = newCode;
  });
  data.exams.forEach(function (e) { if (e.unit === oldCode) e.unit = newCode; });
  data.revision.forEach(function (r) { if (r.unit === oldCode) r.unit = newCode; });
  getAllNotes().then(function (notes) {
    notes.forEach(function (n) {
      if (n.unit === oldCode) { n.unit = newCode; putNote(n); }
    });
  }).catch(function () {});
}

// --- Adding, editing and deleting classes ---
let editingClassId = null;   // null = adding a new class; an id = editing that class

function setupTimetableForm() {
  $("classForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const start = $("ttStart").value;
    const end = $("ttEnd").value;
    if (end <= start) {
      alert("The end time must be after the start time.");
      return;
    }
    const code = normalizeCode($("ttUnit").value);
    const name = $("ttUnitName").value.trim();
    const wasEditing = editingClassId !== null;
    let renamed = false;

    // Editing + "change this unit's code everywhere" ticked: rename the whole unit
    if (wasEditing && $("ttRenameAll").checked) {
      const c = data.timetable.find(function (x) { return x.id === editingClassId; });
      const oldUnit = findUnitByCode(c.unit);
      if (oldUnit && normalizeCode(oldUnit.code) !== code) {
        const other = findUnitByCode(code);
        if (other && other !== oldUnit) {
          alert("You already have a unit with the code " + other.code + ". Untick the box to move just this class to it.");
          return;
        }
        const oldCode = oldUnit.code;
        oldUnit.code = code;
        renameUnitCode(oldCode, code);
        renamed = true;
      }
    }

    const unit = ensureUnit(code, name);   // adds the unit if the code is new, saves the name
    const details = {
      day: $("ttDay").value,
      unit: unit.code,
      room: $("ttRoom").value.trim(),
      start: start,
      end: end
    };
    if (editingClassId) {
      // update the class we are editing
      const c = data.timetable.find(function (x) { return x.id === editingClassId; });
      Object.assign(c, details);   // copies the new details into the class
    } else {
      // add a new class
      details.id = makeId();
      data.timetable.push(details);
    }
    saveData();
    stopEditClass();
    showTtOption("add");
    renderAll();
    toast(renamed ? "Unit code changed everywhere ✓" : wasEditing ? "Class updated ✓" : "Class added ✓");
  });

  // While you type a code you already have, fill in its name for you
  $("ttUnit").addEventListener("input", function () {
    const unit = findUnitByCode(this.value);
    const nameBox = $("ttUnitName");
    if (unit && (nameBox.value === "" || nameBox.dataset.auto === "yes")) {
      nameBox.value = hasRealName(unit) ? unit.name : "";
      nameBox.dataset.auto = "yes";
    } else if (!unit && nameBox.dataset.auto === "yes") {
      nameBox.value = "";
    }
  });
  $("ttUnitName").addEventListener("input", function () { this.dataset.auto = "no"; });

  $("ttCancel").addEventListener("click", function () {
    stopEditClass();
    showTtOption("add");
  });

  $("ttRestore").addEventListener("click", function () {
    if (!confirm("Replace your timetable with the original Semester 1 timetable?")) return;
    data.timetable = getDefaultTimetable();
    saveData();
    stopEditClass();
    renderAll();
    toast("Original timetable restored");
  });

  // the three option buttons: Upload / Add / Edit
  document.querySelectorAll(".tt-option").forEach(function (button) {
    button.addEventListener("click", function () {
      if (button.dataset.tt !== "edit") stopEditClass();
      showTtOption(button.dataset.tt);
    });
  });

  // download the timetable as a CSV file (opens in Excel), to edit and upload again
  $("ttDownload").addEventListener("click", function () {
    const file = new Blob([timetableCSV()], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "my-timetable.csv";
    link.click();
  });
}

// Show the panel for one option: "upload", "add" or "edit"
function showTtOption(which) {
  document.querySelectorAll(".tt-option").forEach(function (b) {
    b.classList.toggle("active", b.dataset.tt === which);
  });
  $("ttUploadPanel").hidden = which !== "upload";
  // "Edit" shows the form only once you have tapped ✎ on a class
  $("classForm").hidden = which === "upload" || (which === "edit" && editingClassId === null);
  if (which === "edit" && editingClassId === null) {
    $("weekGrid").scrollIntoView({ behavior: "smooth", block: "start" });
    $("weekGrid").classList.add("edit-hint");            // the ✎ buttons pulse
    setTimeout(function () { $("weekGrid").classList.remove("edit-hint"); }, 3500);
    toast("Tap ✎ on the class you want to change");
  }
}

// Put a class's details into the form so you can change them
function startEditClass(id) {
  const c = data.timetable.find(function (x) { return x.id === id; });
  editingClassId = id;
  $("ttDay").value = c.day;
  $("ttUnit").value = c.unit;
  $("ttUnitName").value = realUnitName(c.unit);
  $("ttUnitName").dataset.auto = "yes";
  $("ttRoom").value = c.room;
  $("ttStart").value = c.start;
  $("ttEnd").value = c.end;
  $("ttRenameAll").checked = false;
  $("ttRenameRow").hidden = false;
  $("ttFormNote").textContent = "Change anything you like. The unit name is saved for this unit everywhere. A new code moves only this class, unless you tick the box.";
  $("ttSubmit").textContent = "Save changes";
  $("ttCancel").hidden = false;
  $("formTitle").textContent = "Edit class: " + c.unit + " on " + c.day;
  showTtOption("edit");
  $("classForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

// Go back to "add a new class" mode and clear the form
function stopEditClass() {
  editingClassId = null;
  $("classForm").reset();
  $("ttUnitName").dataset.auto = "";
  $("ttRenameRow").hidden = true;
  $("ttFormNote").textContent = "A new unit code adds a new unit. The name you type is saved for that unit everywhere.";
  $("ttSubmit").textContent = "Add class";
  $("ttCancel").hidden = true;
  $("formTitle").textContent = "Add a class";
}

// Your timetable as a CSV file (opens in Excel), to edit and upload again
function timetableCSV() {
  const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
  const lines = [["Day", "Unit code", "Unit name", "Start", "End", "Venue"].map(q).join(",")];
  data.timetable.slice()
    .sort(function (a, b) { return order.indexOf(a.day) - order.indexOf(b.day) || a.start.localeCompare(b.start); })
    .forEach(function (c) { lines.push([c.day, c.unit, realUnitName(c.unit), c.start, c.end, c.room].map(q).join(",")); });
  return "﻿" + lines.join("\r\n");    // ﻿ tells Excel the file is UTF-8
}


function deleteClass(id) {
  if (!confirm("Delete this class from your timetable?")) return;
  data.timetable = data.timetable.filter(function (x) { return x.id !== id; });
  if (editingClassId === id) stopEditClass();
  saveData();
  renderAll();
  toast("Class deleted");
}

// The "Today's classes" card on the Dashboard
function renderTodayClasses() {
  const today = todayName();
  const classes = classesOn(today);
  $("todayTitle").textContent = "Today's classes (" + today + ")";

  if (today === "Saturday" || today === "Sunday") {
    $("todayClasses").innerHTML = '<p class="hint">No classes this weekend. Good time to revise.</p>';
  } else if (classes.length === 0) {
    $("todayClasses").innerHTML = '<p class="hint">No classes today.</p>';
  } else {
    let html = '<div class="today-list">';
    classes.forEach(function (c) { html += classHTML(c, classStatus(c)); });
    $("todayClasses").innerHTML = html + "</div>";
  }
}


/* ---------------------------------------------------------
   8. DASHBOARD
   --------------------------------------------------------- */
const quotes = [
  "Small progress every day adds up to big results.",
  "Code a little, test a little, learn a lot.",
  "First, solve the problem. Then, write the code.",
  "Discipline beats motivation. Show up anyway.",
  "Every expert was once a beginner.",
  "Don't watch the clock; do what it does. Keep going."
];

function renderDashboard() {
  // a different quote each day
  const dayNumber = Math.floor(Date.now() / 86400000);
  $("quote").textContent = "“" + quotes[dayNumber % quotes.length] + "”";

  // last 7 days of study sessions
  const weekSessions = data.sessions.filter(function (s) {
    const d = daysUntil(s.date);
    return d <= 0 && d > -7;
  });
  let weekMinutes = 0;
  weekSessions.forEach(function (s) { weekMinutes += s.minutes; });

  const pending = data.tasks.filter(function (t) { return !t.done; });
  const avg = calculateAverage();

  // the four number cards
  $("statUnits").textContent = data.units.length;
  $("statTasks").textContent = pending.length;
  $("statHours").textContent = (weekMinutes / 60).toFixed(1);
  $("statAvg").textContent = avg === null ? "–" : avg.toFixed(0) + "%";
  $("statClass").textContent = avg === null ? "Average mark" : "Average · " + degreeClass(avg);

  // next 5 deadlines
  const upcoming = pending.slice().sort(function (a, b) { return taskSortKey(a).localeCompare(taskSortKey(b)); }).slice(0, 5);
  if (upcoming.length === 0) {
    $("upcomingList").innerHTML = '<li class="empty">No pending tasks. Well done.</li>';
  } else {
    let html = "";
    upcoming.forEach(function (t) {
      html += '<li><div class="grow">' + escapeHTML(t.title) +
        '<div class="meta">' + escapeHTML(unitCode(t.unitId)) + " · " + t.type + " · " + taskWhen(t) + "</div></div>" + dueBadge(t) + "</li>";
    });
    $("upcomingList").innerHTML = html;
  }

  // simple bar chart: minutes per unit this week
  const minutesPerUnit = {};
  weekSessions.forEach(function (s) {
    const code = unitCode(s.unitId);
    minutesPerUnit[code] = (minutesPerUnit[code] || 0) + s.minutes;
  });
  const codes = Object.keys(minutesPerUnit);
  if (codes.length === 0) {
    $("hoursChart").innerHTML = '<p class="hint">Use the Study Timer and your progress will show here.</p>';
  } else {
    const most = Math.max.apply(null, Object.values(minutesPerUnit));
    let bars = "";
    codes.forEach(function (code) {
      const mins = minutesPerUnit[code];
      bars += '<div class="bar-row"><div class="bar-label"><span>' + escapeHTML(code) + "</span><span>" + (mins / 60).toFixed(1) + " h</span></div>" +
        '<div class="bar-track"><div class="bar-fill" style="width:' + (mins / most * 100) + '%"></div></div></div>';
    });
    $("hoursChart").innerHTML = bars;
  }
}


/* ---------------------------------------------------------
   8b. HOME PAGE
   The first page after you log in: a greeting and one tile
   for every page. Each tile shows a small live hint.
   --------------------------------------------------------- */
function renderHome() {
  const welcome = welcomeMessage();
  const account = currentAccount();
  // "Good morning, Sam" (first name only)
  $("homeGreeting").textContent = welcome.text + (account && account.name ? ", " + account.name.split(" ")[0] : "");
  $("homeEmoji").textContent = welcome.emoji;
  $("homeDate").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // Units
  $("tileUnits").textContent = data.units.length + " units this semester";

  // Timetable: the next class
  const next = findNextClass();
  $("tileTimetable").textContent = next
    ? "Next: " + next.cls.unit + " · " + (next.when === "today" ? "today" : next.when.replace("on ", "")) + " " + formatTime(next.cls.start)
    : "Add your classes";

  // Tasks: how many are pending and how many are due within 3 days
  const pending = data.tasks.filter(function (t) { return !t.done; });
  const soon = pending.filter(function (t) { return daysUntil(t.due) <= 3; });
  $("tileTasks").textContent = pending.length === 0
    ? "All done 🎉"
    : pending.length + " pending" + (soon.length ? " · " + soon.length + " due soon" : "");

  // Study timer: hours in the last 7 days
  let minutes = 0;
  data.sessions.forEach(function (s) {
    const d = daysUntil(s.date);
    if (d <= 0 && d > -7) minutes += s.minutes;
  });
  const streak = studyStreak();
  $("tileTimer").textContent = (minutes / 60).toFixed(1) + " h this week" + (streak > 0 ? " · 🔥 " + streak + "-day streak" : "");

  // Grades: the average
  const avg = calculateAverage();
  // Exams: the next exam, or how to start
  const nextExam = sortedExams().filter(examComplete).find(function (e) { return examEndTime(e) > new Date(); });
  $("tileExams").textContent = nextExam
    ? "Next: " + nextExam.unit + " · " + (daysUntil(nextExam.date) === 0 ? "today" : examShortDate(nextExam.date)) + " " + formatTime(nextExam.start)
    : data.exams.length ? "All exams done 🎉" : "Upload your exam timetable";

  $("tileGrades").textContent = avg === null ? "Add your marks" : "Average " + avg.toFixed(0) + "% (" + letterGrade(avg) + ")";
}

function setupHome() {
  // give each tile a number so they pop in one after another (see .tile in CSS)
  document.querySelectorAll(".tile").forEach(function (tile, i) {
    tile.style.setProperty("--i", i);
  });

  // the ⚙️ My profile tile opens the profile window
  $("profileTile").addEventListener("click", openProfile);

  // "← Home" button and the "Study Tracker" text in the top line both go Home
  $("backHome").addEventListener("click", function () { goTo("home"); });
  document.querySelector(".crumb-root").addEventListener("click", function () { goTo("home"); });
}


/* ---------------------------------------------------------
   9. BACKUP: export / import / reset
   --------------------------------------------------------- */
function setupBackup() {
  // Download all your data as a .json file
  $("exportBtn").addEventListener("click", function () {
    const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "study-tracker-backup-" + todayString() + ".json";
    link.click();
  });

  // Load a .json backup file
  $("importFile").addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const imported = JSON.parse(reader.result);
        if (!imported.units || !imported.tasks || !imported.sessions) throw new Error("wrong file");
        if (!imported.timetable) imported.timetable = [];
        if (!imported.exams) imported.exams = [];
        if (!imported.revision) imported.revision = [];
        data = imported;
        saveData();
        renderAll();
        alert("Backup loaded!");
      } catch (error) {
        alert("That file is not a valid backup.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  });

  // Delete everything and start fresh
  $("resetBtn").addEventListener("click", function () {
    if (!confirm("This deletes ALL your units, tasks, sessions, timetable and marks. Continue?")) return;
    data = emptyData();
    saveData();
    renderAll();
  });
}


/* ---------------------------------------------------------
   10. STUDY ASSISTANT (floating chat)
   This is NOT a real AI. It reads your question, looks for
   key words ("next class", "due", "average"...) and answers
   from YOUR data. For anything else it offers a button that
   opens Claude (a real AI) with your question already typed.
   --------------------------------------------------------- */

// Study tips the assistant can give
const studyTips = [
  "Use the Pomodoro method: 25 minutes of focus, then a 5 minute break. Start the Study Timer now!",
  "After each lecture, write a 5-line summary from memory. It shows you what you didn't understand.",
  "For programming (CCS 121), type the code yourself. Don't just read it. Small daily practice beats cramming.",
  "Revise the hardest unit first, when your brain is fresh.",
  "Teach a topic to a classmate. If you can explain it simply, you understand it.",
  "Do past CAT and exam papers under a timer. It's the best practice for the real thing.",
  "Put your phone in another room while studying. Even seeing it pulls your attention."
];

// Show one message in the chat window. who = "bot" or "user"
function addMessage(who, text) {
  const bubble = document.createElement("div");
  bubble.className = "msg " + who;
  bubble.textContent = text;          // textContent is safe: it never runs code
  $("chatMessages").appendChild(bubble);
  $("chatMessages").scrollTop = $("chatMessages").scrollHeight; // scroll to the newest message
  return bubble;
}

// Add a link button under a bot message (opens in a new tab)
function addLinkButton(bubble, label, url) {
  const link = document.createElement("a");
  link.className = "btn";
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = label;
  bubble.appendChild(document.createElement("br"));
  bubble.appendChild(link);
}

// One class as a sentence, e.g. "CCS 121 (Introduction to Programming), 8:00 AM - 10:00 AM in LAB 1, 3, 4"
function describeClass(c) {
  const name = unitName(c.unit);
  return c.unit + (name ? " (" + name + ")" : "") + ", " + formatTime(c.start) + " - " + formatTime(c.end) + " in " + c.room;
}

// Find the next class from now (today or the coming days)
function findNextClass() {
  const allDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const todayIndex = new Date().getDay();
  for (let i = 0; i < 7; i++) {
    const day = allDays[(todayIndex + i) % 7];
    let classes = classesOn(day);
    if (i === 0) {
      // today: only classes that haven't ended yet
      classes = classes.filter(function (c) { return classStatus(c) !== "past"; });
    }
    if (classes.length > 0) {
      return { when: i === 0 ? "today" : i === 1 ? "tomorrow (" + day + ")" : "on " + day, cls: classes[0], daysAhead: i };
    }
  }
  return null;
}

// Work out an answer. Returns { text: "...", link: {label, url} (optional) }
function getAnswer(question) {
  const q = question.toLowerCase();

  // Did they mention a unit code like "ccs 121" or "cir101"?
  const unit = data.units.find(function (u) {
    return q.replace(/\s/g, "").includes(u.code.toLowerCase().replace(/\s/g, ""));
  });
  if (unit) {
    const lessons = data.timetable.filter(function (c) { return c.unit === unit.code; });
    let text = unit.code + ": " + unit.name + "\nLecturer: " + (unit.lecturer || "not set");
    text += lessons.length
      ? "\nClasses:\n" + lessons.map(function (c) { return "• " + c.day + ", " + formatTime(c.start) + " - " + formatTime(c.end) + " in " + c.room; }).join("\n")
      : "\nNo classes for this unit in your timetable.";
    const unitExam = (data.exams || []).find(function (e) { return e.unit === unit.code && examComplete(e); });
    if (unitExam) text += "\nExam: " + longDate(unitExam.date) + " at " + formatTime(unitExam.start) + (unitExam.venue ? " in " + unitExam.venue : "");
    if (unit.cat !== null && unit.exam !== null) text += "\nYour mark: " + (unit.cat + unit.exam) + " (" + letterGrade(unit.cat + unit.exam) + ")";
    return { text: text };
  }

  if (/^(hi|hello|hey|niaje|sasa|mambo)\b/.test(q)) {
    return { text: "Hi! 👋 I can tell you your next class, your next exam, what's due, your average, your hours studied, or info about a unit (try \"CCS 121\")." };
  }

  // NEW: questions about exams and revision
  if (/\bexams?\b|revis|paper/.test(q)) {
    const exams = sortedExams().filter(examComplete);
    if (exams.length === 0) return { text: "You haven't saved your exam timetable yet. Open the Exams page 📝 and upload it: I'll pick out your units." };
    const coming = exams.filter(function (e) { return examEndTime(e) > new Date(); });
    if (coming.length === 0) return { text: "You've finished all your exams 🎉 Rest well!" };
    const next = coming[0];
    const mins = Math.round((examStartTime(next) - new Date()) / 60000);
    let text = "Your next exam is " + next.unit + " (" + (unitName(next.unit) || "") + ")\n📅 " + longDate(next.date) + " at " + formatTime(next.start) +
      (next.venue ? " in " + next.venue : "") + (mins > 0 ? "\n⏳ In " + countdown(mins) : "\nIt's happening now. Good luck! 🍀");
    if (coming.length > 1) text += "\n\nAfter that:\n" + coming.slice(1, 5).map(function (e) { return "• " + e.unit + ": " + examShortDate(e.date) + " " + formatTime(e.start); }).join("\n");
    const rev = data.revision.filter(function (r) { return !r.done && r.date >= todayString(); }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); })[0];
    if (rev) text += "\n\nNext revision: " + rev.unit + ", " + examShortDate(rev.date) + " at " + formatTime(rev.start);
    return { text: text };
  }

  if (q.includes("tomorrow")) {
    const allDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const tomorrow = allDays[(new Date().getDay() + 1) % 7];
    const classes = classesOn(tomorrow);
    return { text: classes.length
      ? "Tomorrow (" + tomorrow + ") you have:\n" + classes.map(function (c) { return "• " + describeClass(c); }).join("\n")
      : "No classes tomorrow (" + tomorrow + "). 🎉" };
  }

  if (q.includes("today")) {
    const classes = classesOn(todayName());
    return { text: classes.length
      ? "Today (" + todayName() + ") you have:\n" + classes.map(function (c) { return "• " + describeClass(c); }).join("\n")
      : "No classes today." };
  }

  if (q.includes("next") || q.includes("class") || q.includes("lecture") || q.includes("venue")) {
    const next = findNextClass();
    if (!next) return { text: "I couldn't find any classes in your timetable." };
    if (next.when === "today" && classStatus(next.cls) === "now") {
      return { text: "You have a class right now:\n" + describeClass(next.cls) };
    }
    return { text: "Your next class is " + next.when + ":\n" + describeClass(next.cls) };
  }

  if (q.includes("due") || q.includes("task") || q.includes("assignment") || /\bcats?\b/.test(q) || q.includes("deadline") || /\bexams?\b/.test(q)) {
    const pending = data.tasks
      .filter(function (t) { return !t.done; })
      .sort(function (a, b) { return taskSortKey(a).localeCompare(taskSortKey(b)); });
    if (pending.length === 0) return { text: "Nothing is due. Add assignments and CATs in the Tasks page so I can remind you." };
    return { text: "You have " + pending.length + " pending:\n" + pending.slice(0, 5).map(function (t) {
      const when = minutesUntilTask(t) < 0 ? "OVERDUE (was " + taskWhen(t) + ")" : taskWhen(t);
      return "• " + t.title + " (" + unitCode(t.unitId) + "): " + when;
    }).join("\n") };
  }

  if (q.includes("average") || q.includes("grade") || q.includes("gpa") || q.includes("mark")) {
    const avg = calculateAverage();
    return { text: avg === null
      ? "You haven't entered any marks yet. Add your CAT and exam marks in the Grades page."
      : "Your weighted average is " + avg.toFixed(1) + "% (" + letterGrade(avg) + "). You're on track for " + degreeClass(avg) + "." };
  }

  if (q.includes("hour") || q.includes("studied") || q.includes("progress")) {
    let minutes = 0;
    data.sessions.forEach(function (s) {
      const d = daysUntil(s.date);
      if (d <= 0 && d > -7) minutes += s.minutes;
    });
    return { text: "In the last 7 days you studied " + (minutes / 60).toFixed(1) + " hours." + (minutes < 300 ? " Try to reach at least 5 hours this week!" : " Great work! 💪") };
  }

  if (q.includes("tip") || q.includes("motivat") || q.includes("advice") || q.includes("how to study")) {
    return { text: studyTips[Math.floor(Math.random() * studyTips.length)] };
  }

  if (q.includes("elearning") || q.includes("notes")) {
    const account = currentAccount();
    if (account && account.elearning) {
      return { text: "Your saved notes are on the Notes page 📂 (tap Notes in the menu). New notes and CAT updates from lecturers are on eLearning.", link: { label: "Open eLearning ↗", url: account.elearning } };
    }
    return { text: "Your saved notes are on the Notes page 📂 (tap Notes in the menu). Tip: add your eLearning link in ⚙️ My profile to open it from here." };
  }

  if (q.includes("help") || q.includes("what can you")) {
    return { text: "Try asking:\n• What is my next class?\n• What do I have tomorrow?\n• What is due?\n• When is my next exam?\n• What is my average?\n• How many hours did I study?\n• CCS 121\n• Give me a study tip" };
  }

  // Anything else: offer to ask a real AI (Claude) in a new tab
  return {
    text: "I only know about your timetable, tasks and grades. For other questions (like explaining a topic), ask Claude:",
    link: { label: "Ask Claude ↗", url: "https://claude.ai/new?q=" + encodeURIComponent(question) }
  };
}

// Handle one question: show it, then show the answer
function askAssistant(question) {
  question = question.trim();
  if (!question) return;
  addMessage("user", question);
  const answer = getAnswer(question);
  const bubble = addMessage("bot", answer.text);
  if (answer.link) addLinkButton(bubble, answer.link.label, answer.link.url);
  $("chatMessages").scrollTop = $("chatMessages").scrollHeight; // make sure the newest message is visible
}

function setupChat() {
  // open / close the chat window
  $("chatToggle").addEventListener("click", function () {
    $("chatPanel").hidden = !$("chatPanel").hidden;
    if (!$("chatPanel").hidden) $("chatInput").focus();
  });
  $("chatClose").addEventListener("click", function () { $("chatPanel").hidden = true; });

  // typing a question and pressing Send (or Enter)
  $("chatForm").addEventListener("submit", function (event) {
    event.preventDefault();
    askAssistant($("chatInput").value);
    $("chatInput").value = "";
  });

  // the quick question buttons
  document.querySelectorAll(".chip-btn").forEach(function (button) {
    button.addEventListener("click", function () { askAssistant(button.dataset.q); });
  });

  addMessage("bot", "Hi! I'm your study assistant. Ask me about your classes, tasks or grades, or tap a button below.");
}


/* ---------------------------------------------------------
   11. ACCOUNTS: SIGN UP, LOG IN, PROFILE
   Anyone can open the website and create their OWN account.
   Each account has its own units, timetable, tasks, marks,
   notes and reminders, saved on that person's device.

   IMPORTANT: no password is written in this code. Only a
   scrambled version (a "hash") is saved, on the device.
   This is a privacy screen for the device, not bank-level
   security. Nothing is ever sent to a server.
   --------------------------------------------------------- */
const ACCOUNTS_KEY = "studyTrackerAccounts";   // the list of accounts on this device
const LAST_USER_KEY = "studyTrackerLastUser";   // who logged in last (to fill in the username)
const SESSION_KEY = "studyTrackerLoggedIn";     // who is logged in until the app is closed

// The greeting changes with the time of day
function welcomeMessage() {
  const hour = new Date().getHours();
  if (hour < 5)  return { text: "Why are you up so late?", emoji: "🦉", sub: "Night owl mode. Don't forget to sleep!" };
  if (hour < 12) return { text: "Good morning", emoji: "☀️", sub: "A fresh day to learn something new." };
  if (hour < 17) return { text: "Good afternoon", emoji: "📚", sub: "Keep the momentum going." };
  if (hour < 22) return { text: "Good evening", emoji: "🌙", sub: "A good time to review today's lessons." };
  return { text: "Why are you up so late?", emoji: "🦉", sub: "Night owl mode. Don't forget to sleep!" };
}

// --- The list of accounts: [{ user, hash, name, university, course, year, semester, elearning, whatsapp }] ---
function getAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []; } catch (error) { return []; }
}
function saveAccounts(list) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list)); } catch (error) {}
}
// Usernames are not case-sensitive: "Sam_CS" and "sam_cs" are the same person
function findAccount(user) {
  const wanted = String(user || "").trim().toLowerCase();
  return getAccounts().find(function (a) { return a.user.toLowerCase() === wanted; }) || null;
}
function currentAccount() {
  return currentUser ? findAccount(currentUser) : null;
}
function updateAccount(user, changes) {
  const list = getAccounts();
  const account = list.find(function (a) { return a.user === user; });
  Object.assign(account, changes);
  saveAccounts(list);
}

// Turn text into a scrambled "hash" (SHA-256). The same text always gives the
// same hash, but you can't turn the hash back into the password.
// "async" / "await" mean: wait for the browser to finish the calculation.
async function hashText(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map(function (b) { return b.toString(16).padStart(2, "0"); })
    .join("");
}

// The clock on the welcome screen, e.g. "Tuesday 1 December · 12:30 PM"
function updateLoginClock() {
  const now = new Date();
  $("loginClock").textContent =
    now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) + " · " +
    now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

// --- The old version had ONE account. Move it (and its data) into the new accounts list. Runs once. ---
function migrateOldVersion() {
  try {
    const old = JSON.parse(localStorage.getItem("studyTrackerAccount"));
    if (!old || getAccounts().length > 0) return;
    saveAccounts([{
      user: old.user, hash: old.hash, name: old.user,
      university: "Maseno University", course: "BSc Computer Science", year: "1",
      semester: "Semester 1 · 2026/2027", elearning: MASENO_ELEARNING, whatsapp: "",
      created: new Date().toISOString()
    }]);
    const moves = { studyTrackerData: STORAGE_KEY, studyTrackerFingerprint: "studyTrackerFingerprint", studyTrackerReminders: "studyTrackerReminders" };
    Object.keys(moves).forEach(function (oldKey) {
      const value = localStorage.getItem(oldKey);
      if (value === null) return;
      let newValue = value;
      if (oldKey === "studyTrackerData") {           // remember it came from the Maseno preset
        const d = JSON.parse(value); d.preset = "maseno"; newValue = JSON.stringify(d);
      }
      localStorage.setItem(moves[oldKey] + ":" + old.user, newValue);
      localStorage.removeItem(oldKey);
    });
    localStorage.setItem("studyTrackerFirstUser", old.user);   // old notes belong to this user
    localStorage.setItem(LAST_USER_KEY, old.user);
    localStorage.removeItem("studyTrackerAccount");
    // someone who was logged in stays logged in
    if (sessionStorage.getItem(SESSION_KEY) === "yes") sessionStorage.setItem(SESSION_KEY, old.user);
  } catch (error) {
    console.log("Moving old data failed:", error);
  }
}

// --- Log a user in: load THEIR data and show the app ---
function startSession(user) {
  currentUser = user;
  data = loadData();
  try {
    sessionStorage.setItem(SESSION_KEY, user);
    localStorage.setItem(LAST_USER_KEY, user);
  } catch (error) {}
  applyProfile();
  showReminderState();
  showFingerState();
  checkReminders();
}

// Hide the login screen and show the app
function enterApp(message) {
  $("loginScreen").classList.add("leaving");            // fade out (see .leaving in CSS)
  setTimeout(function () { $("loginScreen").hidden = true; }, 400);
  document.body.classList.remove("locked");
  $("app").hidden = false;
  goTo("home");
  renderAll();
  if (message) toast(message);
}

// --- Switch between the parts of the welcome card: "login", "signup" or "reset" ---
function showLoginPart(part) {
  $("loginBox").hidden = part !== "login";
  $("signupBox").hidden = part !== "signup";
  $("resetBox").hidden = part !== "reset";
  $("loginCard").classList.toggle("wide", part === "signup");
  $("loginError").textContent = "";
  if (part === "signup") startSignup();
}

function setupLogin() {
  // Greeting + live clock
  const welcome = welcomeMessage();
  $("loginGreeting").textContent = welcome.text;
  $("loginEmoji").textContent = welcome.emoji;
  $("loginSub").textContent = welcome.sub;
  updateLoginClock();
  setInterval(updateLoginClock, 1000);

  // Show / hide the password
  $("showPass").addEventListener("click", function () {
    const hidden = $("loginPass").type === "password";
    $("loginPass").type = hidden ? "text" : "password";
    this.textContent = hidden ? "Hide" : "Show";
  });

  // Log in
  $("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    $("loginError").textContent = "";
    if (!window.crypto || !crypto.subtle) {
      $("loginError").textContent = "Your browser can't do this here. Open the site from its https:// link in Chrome or Edge.";
      return;
    }
    const account = findAccount($("loginUser").value);
    const hash = account ? await hashText(account.user + ":" + $("loginPass").value) : "";
    if (account && hash === account.hash) {
      startSession(account.user);
      enterApp("Welcome back, " + (account.name || account.user).split(" ")[0] + "! 👋");
      afterEnter();
    } else {
      $("loginError").textContent = account ? "Wrong password. Try again." : "No account with that username on this device. Tap \"Create an account\".";
      $("loginPass").value = "";
      $("loginCard").classList.remove("shake");
      void $("loginCard").offsetWidth;          // restart the shake animation
      $("loginCard").classList.add("shake");
    }
  });

  // Typing a username: show the 👆 button if THAT user has fingerprint login
  $("loginUser").addEventListener("input", function () { showFingerButton(false); });

  // Sign up / back to log in
  $("showSignup").addEventListener("click", function () { showLoginPart("signup"); });
  $("suCancel").addEventListener("click", function () { showLoginPart("login"); });
  setupSignup();

  // Forgot password: choose a new one for the username in the box (data is kept)
  $("forgotBtn").addEventListener("click", function () {
    const account = findAccount($("loginUser").value);
    if (!account) {
      $("loginError").textContent = "Type your username first, then tap \"Forgot password?\".";
      return;
    }
    $("resetUser").textContent = account.user;
    $("resetPass").value = ""; $("resetPass2").value = ""; $("resetError").textContent = "";
    showLoginPart("reset");
  });
  $("resetCancel").addEventListener("click", function () { showLoginPart("login"); });
  $("resetBox").addEventListener("submit", async function (event) {
    event.preventDefault();
    const user = $("resetUser").textContent;
    const pass = $("resetPass").value;
    if (pass.length < 6) { $("resetError").textContent = "Please use at least 6 characters."; return; }
    if (pass !== $("resetPass2").value) { $("resetError").textContent = "The two passwords are different."; return; }
    updateAccount(user, { hash: await hashText(user + ":" + pass) });
    showLoginPart("login");
    $("loginPass").value = "";
    toast("New password saved ✓ Log in with it now.");
  });

  // Already logged in during this visit? Go straight to the app.
  let sessionUser = null;
  try { sessionUser = sessionStorage.getItem(SESSION_KEY); } catch (error) {}
  const sessionAccount = findAccount(sessionUser);
  if (sessionAccount) {
    startSession(sessionAccount.user);
    $("loginScreen").hidden = true;
    document.body.classList.remove("locked");
    $("app").hidden = false;
    renderAll();
    afterEnter();
    return;
  }

  // Nobody has an account on this device yet? Start with sign up.
  if (getAccounts().length === 0) {
    showLoginPart("signup");
  } else {
    let last = null;
    try { last = localStorage.getItem(LAST_USER_KEY); } catch (error) {}
    const lastAccount = findAccount(last);
    if (lastAccount) $("loginUser").value = lastAccount.user;
    showLoginPart("login");
  }
}

function logout() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch (error) {}
  location.reload();   // reload the page: the welcome screen appears again
}

function setupLogout() {
  $("logoutBtn").addEventListener("click", logout);   // the menu button
  $("logoutTile").addEventListener("click", logout);  // the tile on the Home page
}


/* ---------------------------------------------------------
   11b. SIGN UP (4 steps)
   1 you  ->  2 your studies  ->  3 your units  ->  4 your timetable
   --------------------------------------------------------- */
let signupStep = 1;
let signupUnits = [];      // units added during sign-up
let signupClasses = [];    // classes added during sign-up
let signupPreset = false;  // true if they tapped the Maseno preset

function startSignup() {
  signupStep = 1;
  signupUnits = [];
  signupClasses = [];
  signupPreset = false;
  ["suName", "suGender", "suUser", "suPass", "suPass2", "suUni", "suCourse", "suSemester", "suElearning", "suWhatsapp"].forEach(function (id) { $(id).value = ""; });
  $("suYear").value = "1";
  $("suPreset").classList.remove("picked");
  showSignupStep();
}

function showSignupStep() {
  document.querySelectorAll(".signup-step").forEach(function (step) {
    step.hidden = Number(step.dataset.step) !== signupStep;
  });
  // the 4 little bars at the top: fill up to the current step
  document.querySelectorAll(".steps span").forEach(function (bar, i) {
    bar.classList.toggle("done", i < signupStep);
  });
  $("stepLabel").textContent = "Step " + signupStep + " of 4";
  $("suBack").style.visibility = signupStep === 1 ? "hidden" : "visible";
  $("suNext").textContent = signupStep === 4 ? "Finish 🎉" : (signupStep >= 3 ? "Next (or skip) →" : "Next →");
  $("signupError").textContent = "";
  if (signupStep === 3) renderSignupUnits();
  if (signupStep === 4) renderSignupClasses();
}

// Check the current step before moving on. Returns an error message, or "" if all is fine.
async function checkSignupStep() {
  if (signupStep === 1) {
    const user = $("suUser").value.trim();
    if (!$("suName").value.trim()) return "Please type your name.";
    if (!$("suGender").value) return "Please choose your gender (or \"Prefer not to say\").";
    if (!/^[A-Za-z0-9_.-]{3,20}$/.test(user)) return "Username: 3 to 20 letters or numbers (you can also use _ . -), no spaces.";
    if (findAccount(user)) return "That username is already taken on this device. Try another one.";
    if ($("suPass").value.length < 6) return "Password: at least 6 characters.";
    if ($("suPass").value !== $("suPass2").value) return "The two passwords are different.";
    if (!window.crypto || !crypto.subtle) return "Your browser can't do this here. Open the site from its https:// link in Chrome or Edge.";
  }
  if (signupStep === 2) {
    if (!$("suUni").value.trim() || !$("suCourse").value.trim()) return "Please fill in your university and course.";
    const links = [$("suElearning").value.trim(), $("suWhatsapp").value.trim()];
    if (links.some(function (l) { return l && !/^https?:\/\//.test(l); })) return "Links must start with https://";
  }
  return "";
}

// Step 3: the units list
function renderSignupUnits() {
  $("suUnitList").innerHTML = signupUnits.length === 0
    ? '<li class="empty">No units yet</li>'
    : signupUnits.map(function (u, i) {
        return '<li><div class="grow"><strong>' + escapeHTML(u.code) + "</strong> " + escapeHTML(u.name) + "</div>" +
          '<button type="button" class="icon-btn" data-remove-unit="' + i + '" title="Remove">✕</button></li>';
      }).join("");
}

// Step 4: the classes list (+ fill the unit dropdown)
function renderSignupClasses() {
  $("suClassUnit").innerHTML = signupUnits.length === 0
    ? '<option value="">Add units first (step 3)</option>'
    : signupUnits.map(function (u) { return '<option value="' + escapeHTML(u.code) + '">' + escapeHTML(u.code) + "</option>"; }).join("");
  const sorted = signupClasses.slice().sort(function (a, b) {
    return WEEK_DAYS.concat(["Saturday"]).indexOf(a.day) - WEEK_DAYS.concat(["Saturday"]).indexOf(b.day) || a.start.localeCompare(b.start);
  });
  $("suClassList").innerHTML = sorted.length === 0
    ? '<li class="empty">No classes yet</li>'
    : sorted.map(function (c) {
        return '<li><div class="grow"><strong>' + escapeHTML(c.unit) + "</strong> · " + c.day.slice(0, 3) + " " + formatTime(c.start) + "–" + formatTime(c.end) +
          ' <span class="meta">' + escapeHTML(c.room) + "</span></div>" +
          '<button type="button" class="icon-btn" data-remove-class="' + c.id + '" title="Remove">✕</button></li>';
      }).join("");
}

function setupSignup() {
  $("suNext").addEventListener("click", async function () {
    const problem = await checkSignupStep();
    if (problem) { $("signupError").textContent = problem; return; }
    if (signupStep < 4) { signupStep++; showSignupStep(); return; }
    finishSignup();
  });
  $("suBack").addEventListener("click", function () {
    if (signupStep > 1) { signupStep--; showSignupStep(); }
  });

  // Maseno preset: all 9 units + the class timetable in one tap
  $("suPreset").addEventListener("click", function () {
    signupPreset = true;
    signupUnits = masenoUnits();
    signupClasses = getDefaultTimetable();
    this.classList.add("picked");
    if (!$("suElearning").value) $("suElearning").value = MASENO_ELEARNING;
    renderSignupUnits();
    toast("9 units + timetable added ✓");
  });

  // Add a unit by hand
  $("suUnitAdd").addEventListener("click", function () {
    const code = $("suUnitCode").value.trim().toUpperCase();
    const name = $("suUnitName").value.trim();
    if (!code || !name) { $("signupError").textContent = "Type the unit code and name, then tap Add."; return; }
    if (signupUnits.some(function (u) { return u.code === code; })) { $("signupError").textContent = code + " is already in your list."; return; }
    signupUnits.push({ id: makeId(), code: code, name: name, credits: 3, lecturer: "", cat: null, exam: null });
    $("suUnitCode").value = ""; $("suUnitName").value = ""; $("signupError").textContent = "";
    $("suUnitCode").focus();
    renderSignupUnits();
  });
  $("suUnitList").addEventListener("click", function (event) {
    const button = event.target.closest("[data-remove-unit]");
    if (!button) return;
    const removed = signupUnits.splice(Number(button.dataset.removeUnit), 1)[0];
    signupClasses = signupClasses.filter(function (c) { return c.unit !== removed.code; });   // its classes go too
    renderSignupUnits();
  });

  // Add a class by hand
  $("suClassAdd").addEventListener("click", function () {
    const c = { id: makeId(), day: $("suDay").value, unit: $("suClassUnit").value, room: $("suRoom").value.trim(), start: $("suStart").value, end: $("suEnd").value };
    if (!c.unit) { $("signupError").textContent = "Add your units first (go back to step 3)."; return; }
    if (!c.room || !c.start || !c.end) { $("signupError").textContent = "Fill in the venue, start time and end time."; return; }
    if (c.end <= c.start) { $("signupError").textContent = "The end time must be after the start time."; return; }
    signupClasses.push(c);
    $("suRoom").value = ""; $("signupError").textContent = "";
    renderSignupClasses();
  });
  $("suClassList").addEventListener("click", function (event) {
    const button = event.target.closest("[data-remove-class]");
    if (!button) return;
    signupClasses = signupClasses.filter(function (c) { return c.id !== button.dataset.removeClass; });
    renderSignupClasses();
  });
}

// Save the new account and its tracker, then go in
async function finishSignup() {
  const user = $("suUser").value.trim();
  const list = getAccounts();
  list.push({
    user: user,
    hash: await hashText(user + ":" + $("suPass").value),
    name: $("suName").value.trim(),
    gender: $("suGender").value,
    university: $("suUni").value.trim(),
    course: $("suCourse").value.trim(),
    year: $("suYear").value,
    semester: $("suSemester").value.trim(),
    elearning: $("suElearning").value.trim(),
    whatsapp: $("suWhatsapp").value.trim(),
    created: new Date().toISOString()
  });
  saveAccounts(list);

  currentUser = user;
  data = emptyData();
  data.units = signupUnits;
  data.timetable = signupClasses;
  if (signupPreset) data.preset = "maseno";
  saveData();

  startSession(user);
  enterApp("Welcome, " + $("suName").value.trim().split(" ")[0] + "! Your tracker is ready 🎉");
  confetti();
  afterEnter();
}


/* ---------------------------------------------------------
   11c. MY PROFILE
   Shows who is logged in (sidebar + top line), and lets them
   change their details, links, or delete their account.
   --------------------------------------------------------- */
function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join("") || "?";
}

// Put the logged-in user's details on the page
function applyProfile() {
  const a = currentAccount();
  if (!a) return;
  $("profileAvatar").textContent = initials(a.name || a.user);
  $("profileName").textContent = a.name || a.user;
  $("profileSub").textContent = [a.course, a.year ? "Year " + a.year : "", a.university].filter(Boolean).join(" · ");
  $("semesterLabel").textContent = a.semester || "";
  $("semesterLabel").hidden = !a.semester;
  $("tileProfile").textContent = a.university || "Your details & links";

  // eLearning and WhatsApp buttons only appear if this user added a link
  [["elearningLink", a.elearning], ["elearningTile", a.elearning], ["elearningBtn", a.elearning],
   ["whatsappLink", a.whatsapp], ["whatsappTile", a.whatsapp]].forEach(function (pair) {
    $(pair[0]).href = pair[1] || "#";
    $(pair[0]).hidden = !pair[1];
  });
  $("elearningCard").hidden = !a.elearning;
}

function openProfile() {
  const a = currentAccount();
  if (!a) return;
  $("pfUser").textContent = a.user;
  $("pfName").value = a.name || "";
  $("pfGender").value = a.gender || "other";
  $("pfUni").value = a.university || "";
  $("pfCourse").value = a.course || "";
  $("pfYear").value = a.year || "1";
  $("pfSemester").value = a.semester || "";
  $("pfElearning").value = a.elearning || "";
  $("pfWhatsapp").value = a.whatsapp || "";
  $("profileModal").hidden = false;
}

function setupProfile() {
  $("profileBtn").addEventListener("click", openProfile);
  $("profileClose").addEventListener("click", function () { $("profileModal").hidden = true; });
  $("profileModal").addEventListener("click", function (event) { if (event.target === this) this.hidden = true; });

  $("profileForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const elearning = $("pfElearning").value.trim();
    const whatsapp = $("pfWhatsapp").value.trim();
    if ([elearning, whatsapp].some(function (l) { return l && !/^https?:\/\//.test(l); })) {
      alert("Links must start with https://");
      return;
    }
    updateAccount(currentUser, {
      name: $("pfName").value.trim(),
      gender: $("pfGender").value,
      university: $("pfUni").value.trim(),
      course: $("pfCourse").value.trim(),
      year: $("pfYear").value,
      semester: $("pfSemester").value.trim(),
      elearning: elearning,
      whatsapp: whatsapp
    });
    applyProfile();
    renderHome();
    $("profileModal").hidden = true;
    toast("Profile saved ✓");
    schedulePushSync();   // the reminder server gets your new name / gender
  });

  // Delete my account: removes the login AND all of this user's data from this device
  $("pfDelete").addEventListener("click", async function () {
    if (!confirm("Delete your account and ALL your data (units, tasks, marks, notes) from this device? This can't be undone.")) return;
    if (prompt('To confirm, type your username: ' + currentUser) !== currentUser) { alert("Not deleted. The username didn't match."); return; }
    try {
      const notes = await getAllNotes();
      for (const n of notes) await removeNote(n.id);
    } catch (error) {}
    [STORAGE_KEY, "studyTrackerFingerprint", "studyTrackerReminders"].forEach(function (base) {
      try { localStorage.removeItem(userKey(base)); } catch (error) {}
    });
    saveAccounts(getAccounts().filter(function (a) { return a.user !== currentUser; }));
    try { localStorage.removeItem(LAST_USER_KEY); } catch (error) {}
    logout();
  });
}


/* ---------------------------------------------------------
   12. LIVELY EXTRAS
   Dark mode, pop-up messages (toasts), confetti, and the
   clickable stat cards on the Dashboard.
   --------------------------------------------------------- */

// --- Light / dark mode ---
// Light / dark mode has 3 settings (saved in this browser):
//   "auto"  = follow the phone or computer (the default)
//   "light" = always light
//   "dark"  = always dark
// The theme button goes Auto -> Light -> Dark -> Auto ...
const THEME_KEY = "studyTrackerThemeMode";
const phoneDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

function getThemeMode() {
  try { return localStorage.getItem(THEME_KEY) || "auto"; } catch (error) { return "auto"; }
}

// Is the page dark right now? (in "auto" we ask the phone)
function isDarkNow(mode) {
  return mode === "dark" || (mode === "auto" && phoneDark !== null && phoneDark.matches);
}

function setTheme(mode) {
  try { localStorage.setItem(THEME_KEY, mode); } catch (error) {}
  applyTheme();
}

function applyTheme() {
  const mode = getThemeMode();
  const dark = isDarkNow(mode);
  if (dark) {
    document.documentElement.dataset.theme = "dark";   // CSS: html[data-theme="dark"]
  } else {
    delete document.documentElement.dataset.theme;
  }
  // the colour of the phone's top status bar follows light / dark mode
  document.querySelector('meta[name="theme-color"]').content = dark ? "#121a11" : "#ffffff";
  // every theme button shows the CURRENT setting
  const look = {
    auto:  { icon: "🌓", word: "Auto",  tip: "Following your phone's dark mode. Tap for always light." },
    light: { icon: "☀️", word: "Light", tip: "Always light. Tap for always dark." },
    dark:  { icon: "🌙", word: "Dark",  tip: "Always dark. Tap to follow your phone again." }
  }[mode] || { icon: "🌓", word: "Auto", tip: "" };
  document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
    // the icon and the word are in separate <span>s so phones can show just the icon
    button.innerHTML = '<span class="theme-icon">' + look.icon + '</span><span class="theme-label">' + look.word + "</span>";
    button.title = look.tip;
    button.setAttribute("aria-label", "Theme: " + look.word + ". " + look.tip);
  });
}

function setupTheme() {
  try { localStorage.removeItem("studyTrackerTheme"); } catch (error) {}   // the old light/dark setting
  applyTheme();
  document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
    button.addEventListener("click", function () {
      const next = { auto: "light", light: "dark", dark: "auto" }[getThemeMode()] || "auto";
      setTheme(next);
      toast(next === "auto" ? "🌓 Following your phone's dark mode" : next === "light" ? "☀️ Always light" : "🌙 Always dark");
    });
  });
  // When the phone switches between light and dark (e.g. at sunset), switch too
  if (phoneDark) {
    const onChange = function () { if (getThemeMode() === "auto") applyTheme(); };
    if (phoneDark.addEventListener) phoneDark.addEventListener("change", onChange);
    else if (phoneDark.addListener) phoneDark.addListener(onChange);   // older iPhones
  }
}

// --- Toast: a small message that pops up for 2 seconds ---
let toastTimer = null;
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { $("toast").classList.remove("show"); }, 2200);
}

// --- Confetti: 40 small coloured pieces that fall down the screen ---
function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colours = ["#8fd36b", "#1f6b14", "#f4c46a", "#dcebb8", "#4a90e2", "#ff8a7a"];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colours[i % colours.length];
    piece.style.animationDuration = 1.2 + Math.random() * 1 + "s";
    piece.style.animationDelay = Math.random() * 0.3 + "s";
    document.body.appendChild(piece);
    setTimeout(function () { piece.remove(); }, 2600);
  }
}

// --- Clicking a Home tile or a Dashboard stat card (anything with data-go) opens its page ---
function goTo(section) {
  document.querySelector('button.nav-btn[data-section="' + section + '"]').click();
}
function setupStatCards() {
  document.querySelectorAll("[data-go]").forEach(function (card) {
    card.addEventListener("click", function () { goTo(card.dataset.go); });
  });
}


/* ---------------------------------------------------------
   13. INSTALL AS AN APP (PWA = Progressive Web App)
   - registers sw.js (saves the app's files so it works offline)
   - shows "📲 Install app" buttons until the app is installed
   --------------------------------------------------------- */
let installPrompt = null;   // Chrome gives us this when the app can be installed

// true when you are using the installed app (not a browser tab)
function isInstalledApp() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function showInstallButtons(show) {
  document.querySelectorAll(".install-trigger").forEach(function (button) { button.hidden = !show; });
}

function setupInstall() {
  // 1. Register the service worker (only works on https:// websites, like GitHub Pages)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(function (error) {
      console.log("Service worker not registered:", error);
    });
  }

  // 2. Already installed? Then no install buttons.
  if (isInstalledApp()) return;
  showInstallButtons(true);

  // 3. Chrome / Edge / Samsung Internet tell us when the app can be installed
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();      // don't show the browser's own small banner...
    installPrompt = event;       // ...keep it for when you press our button
    showInstallButtons(true);
  });

  // 4. Pressing an "Install app" button
  document.querySelectorAll(".install-trigger").forEach(function (button) {
    button.addEventListener("click", async function () {
      if (installPrompt) {
        installPrompt.prompt();                        // the phone asks "Install Study Tracker?"
        const choice = await installPrompt.userChoice;
        if (choice.outcome === "accepted") toast("Installing… look for the icon on your home screen 🎉");
        installPrompt = null;
      } else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
        alert("On iPhone: open this site in Safari, tap the Share button (square with an arrow), then 'Add to Home Screen'.");
      } else {
        alert("To install: open this site in Chrome, tap the ⋮ menu (top right), then 'Install app' or 'Add to Home screen'.");
      }
    });
  });

  // 5. Installed! Hide the buttons.
  window.addEventListener("appinstalled", function () {
    showInstallButtons(false);
    toast("App installed! Open it from your home screen 🎉");
  });
}


/* ---------------------------------------------------------
   14. REMINDERS (phone notifications)
   - 30 minutes before every class
   - on the day before, and the day of, a CAT / exam / assignment
   - when something is overdue (once a day)
   The app checks every minute while it is open or running in
   the background. Edit the messages below as you like!
   {unit} {time} {room} {mins} {task} are filled in for you.
   --------------------------------------------------------- */
const REMIND_KEY = "studyTrackerReminders";    // "on" when reminders are turned on
const NOTIFIED_KEY = "studyTrackerNotified";   // remembers which reminders were already sent

// Messages for "Male". Further down: sisMessages ("Female") and bossMessages ("Prefer not to say").
const broMessages = {
  // 1 hour before the exact time of a CAT / exam / assignment
  taskHourBefore: [
    "⏰ Bro {task} ({unit}) is at {time}. That's {mins} mins from now! Drop everything and GO 🏃‍♂️💨",
    "Msee!! {task} for {unit} at {time} 😳 Only {mins} mins left. Pens, ID, brain. Let's GOOO 🔥"
  ],
  // any class
  classSoon: [
    "Yo bro 😂 {unit} starts at {time} in {room}. That's {mins} mins! Get your lazy ass up and MOVE 🏃‍♂️💨",
    "Msee wake the fuckin' up 😤 {unit} in {mins} mins ({time}, {room}). Lecturer ain't waiting for you!",
    "Buda, {unit} ni saa {time} pale {room} 📍 Stop scrolling TikTok and go 😂",
    "Damn bro ⏰ {unit} at {time} in {room}. Brush your teeth, you still smell like yesterday 😂"
  ],
  // classes before 9am
  earlyClass: [
    "Bro I KNOW it's early 😩 but {unit} starts {time} in {room}. Wake the hell up, {mins} mins left!!",
    "RISE AND GRIND msee ☀️ {unit} at {time} in {room}. Blanket won't give you a degree 😂",
    "Oya oya get up!! 🛏️❌ {unit} at {time}, {room}. If you snooze one more time, I'm telling your mum 😂"
  ],
  // classes from 4pm
  eveningClass: [
    "Evening class bro 🌆 {unit} at {time} in {room}. Leave the plot NOW, no excuses 😂",
    "Maze, the day ain't over 😂 {unit} at {time} in {room}. Drop the PS controller and go 🎮❌",
    "Yo! {unit} in {mins} mins ({time}, {room}). Supper can wait, your GPA can't 😂🍛"
  ],
  catToday: [
    "🚨 CAT ALERT 🚨 {task} ({unit}) is TODAY bro. Hope you read something 😂📚",
    "Msee it's D-DAY 💀 {task} for {unit} is TODAY. Pens ready, brain on, let's GOOO 🔥"
  ],
  catTomorrow: [
    "Bro {task} ({unit}) is TOMORROW 😳 Open those notes tonight or cry tomorrow 😭",
    "Heads up buda 📢 {task} for {unit} is tomorrow. No Netflix tonight, deal? 😂"
  ],
  assignmentToday: [
    "Yo! {task} ({unit}) is due TODAY. Submit that thing before the lecturer roasts you 🔥",
    "Damn bro ⏳ {task} for {unit} is due TODAY. Finish it, don't copy-paste from your friend 😂"
  ],
  assignmentTomorrow: [
    "Bro {task} ({unit}) is due TOMORROW. Don't be that guy submitting at 11:59pm 😂",
    "Msee, {task} for {unit} is due tomorrow 📄 Start NOW, future you will thank you 🙏"
  ],
  // NEW: exams and revision
  examsStart: [
    "Msee, exams start in {days} days 😳 {count} papers. Time to close TikTok and open the notes 📚",
    "Heads up bro 📢 {days} days to exams. Every hour you revise now = less panic later 💪"
  ],
  examTomorrow: [
    "Bro {unit} exam is TOMORROW at {time} 😳 Revise tonight, sleep early, no all-nighters 😂",
    "Buda, {unit} paper kesho saa {time} 📝 Pack your pen, ID and exam card tonight!"
  ],
  examToday: [
    "🚨 EXAM DAY 🚨 {unit} at {time} in {room}. Eat something, breathe, you got this 🔥",
    "It's D-DAY msee 💀 {unit} at {time}, {room}. Pens ready, brain on, let's GOOO 🔥"
  ],
  examHour: [
    "⏰ {unit} exam in {mins} mins at {room}! Drop everything and GO 🏃‍♂️💨 Don't forget your exam card",
    "Bro!! {unit} starts {time} 😳 {mins} mins left. Leave NOW and find your seat in {room} 🪑"
  ],
  // NEW: the daily exam countdown notification
  countdown: [
    "Every day counts msee 📚 One topic today, one tomorrow. Let's go!",
    "Bro, the clock is ticking ⏳ Open those notes, close TikTok 😂",
    "Small steps daily = big marks later 💪 What are you revising today?",
    "Hakuna kulala 😤 Revise a little now, relax after the exams 🎉"
  ],
  revisionNow: [
    "📖 Revision time bro: {unit} at {time} ({mins} mins). Phone on silent, notes out 😤",
    "Msee, {unit} revision in {mins} mins 📚 Future you will thank you 🙏"
  ],
  overdue: [
    "Damn bro 💀 {task} ({unit}) is OVERDUE. Go beg the lecturer 😂🙏",
    "Ayaya 😬 {task} for {unit} is late. Submit it ASAP before it becomes a ZERO!"
  ]
};

// Messages for "Female"
const sisMessages = {
  taskHourBefore: ["⏰ Sis {task} ({unit}) is at {time}. That's {mins} mins from now! Grab your bag and GO 🏃‍♀️💨"],
  classSoon: [
    "Sis 😂 {unit} starts at {time} in {room}. That's {mins} mins! Get up and MOVE 🏃‍♀️💨",
    "Sis wake the fuckin' up 😤 {unit} in {mins} mins ({time}, {room}). The lecturer isn't waiting for anyone!",
    "Mrembo, {unit} ni saa {time} pale {room} 📍 Put the phone down and go 😂",
    "Girl ⏰ {unit} at {time} in {room}. Grab your bag, you've got {mins} mins 😂"
  ],
  earlyClass: [
    "Sis I KNOW it's early 😩 but {unit} starts {time} in {room}. Wake up, {mins} mins left!!",
    "RISE AND SHINE queen ☀️ {unit} at {time} in {room}. The blanket won't give you a degree 😂"
  ],
  eveningClass: [
    "Evening class sis 🌆 {unit} at {time} in {room}. Leave the hostel NOW, no excuses 😂",
    "Girl, the day ain't over 😂 {unit} at {time} in {room}. Pause the series and go 📺❌"
  ],
  catToday: ["🚨 CAT ALERT 🚨 {task} ({unit}) is TODAY sis. You've got this 💪📚"],
  catTomorrow: ["Sis {task} ({unit}) is TOMORROW 😳 Open those notes tonight or cry tomorrow 😭", "Heads up queen 📢 {task} for {unit} is tomorrow. No Netflix tonight, deal? 😂"],
  assignmentToday: ["Sis! {task} ({unit}) is due TODAY. Submit it before the lecturer roasts you 🔥"],
  assignmentTomorrow: ["Sis {task} ({unit}) is due TOMORROW. Don't be the one submitting at 11:59pm 😂"],
  overdue: ["Ayaya sis 😬 {task} ({unit}) is OVERDUE. Submit it ASAP before it becomes a ZERO!"],
  // NEW: exams and revision
  examsStart: ["Sis, exams start in {days} days 😳 {count} papers. Time to open those notes, queen 📚"],
  examTomorrow: ["Sis {unit} exam is TOMORROW at {time} 😳 Revise tonight, sleep early 💤", "Mrembo, {unit} paper kesho saa {time} 📝 Pack your pen, ID and exam card tonight!"],
  examToday: ["🚨 EXAM DAY 🚨 {unit} at {time} in {room}. Eat something, breathe, you've got this queen 👑🔥"],
  examHour: ["⏰ Sis {unit} exam in {mins} mins at {room}! Grab your bag and GO 🏃‍♀️💨 Don't forget your exam card"],
  countdown: ["Every day counts sis 📚 One topic today, one tomorrow 💪", "Small steps daily = big marks later queen 👑 What are you revising today?"],
  revisionNow: ["📖 Revision time sis: {unit} at {time} ({mins} mins). Phone on silent, notes out 💅"]
};

// Messages for "Prefer not to say"
const bossMessages = {
  taskHourBefore: ["⏰ {task} ({unit}) is at {time}, boss. {mins} mins to go. Time to move 🏃💨"],
  classSoon: [
    "Hey boss ⏰ {unit} starts at {time} in {room}. {mins} mins to go, let's move 🏃💨",
    "Champ! {unit} in {mins} mins ({time}, {room}). The lecturer isn't waiting for anyone 😤",
    "Yo! {unit} ni saa {time} pale {room} 📍 Stop scrolling and go 😂"
  ],
  earlyClass: ["I KNOW it's early 😩 but {unit} starts {time} in {room}. Up you get, {mins} mins left!!"],
  eveningClass: ["Evening class 🌆 {unit} at {time} in {room}. Time to head out, no excuses 😂"],
  catToday: ["🚨 CAT ALERT 🚨 {task} ({unit}) is TODAY, champ. You've got this 💪"],
  catTomorrow: ["Heads up champ 📢 {task} ({unit}) is TOMORROW. Open those notes tonight 📚"],
  assignmentToday: ["{task} ({unit}) is due TODAY, boss. Submit it before the deadline 🔥"],
  assignmentTomorrow: ["{task} ({unit}) is due TOMORROW. Don't leave it for 11:59pm 😂"],
  overdue: ["😬 {task} ({unit}) is OVERDUE. Submit it ASAP before it becomes a ZERO!"],
  // NEW: exams and revision
  examsStart: ["Heads up champ 📢 exams start in {days} days ({count} papers). Time to revise 📚"],
  examTomorrow: ["{unit} exam is TOMORROW at {time}, boss 😳 Revise tonight, sleep early 💤"],
  examToday: ["🚨 EXAM DAY 🚨 {unit} at {time} in {room}. Breathe, champ, you've got this 🔥"],
  examHour: ["⏰ {unit} exam in {mins} mins at {room}! Time to move 🏃💨 Don't forget your exam card"],
  countdown: ["Every day counts, champ 📚 One topic today, one tomorrow 💪", "Small steps daily = big marks later 💪 What are you revising today?"],
  revisionNow: ["📖 Revision time: {unit} at {time} ({mins} mins). Phone on silent, notes out 📚"]
};

// The right set of messages for the logged-in user's gender
function myMessages() {
  const a = currentAccount();
  const gender = a && a.gender;
  return gender === "male" ? broMessages : gender === "female" ? sisMessages : bossMessages;
}

// pick a random message from a list
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// put the real details into a message: "{unit}" -> "CCS 121"
function fillIn(text, values) {
  return text.replace(/\{(\w+)\}/g, function (match, key) {
    return values[key] !== undefined ? values[key] : match;
  });
}

// "08:30" -> 510 (minutes since midnight), easy to subtract
function minutesOfDay(time) {
  const parts = time.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function remindersOn() {
  if (!currentUser) return false;
  try { return localStorage.getItem(userKey(REMIND_KEY)) === "on"; } catch (error) { return false; }
}

// remember which reminders were sent, so each one comes only ONCE
function alreadySent(key) {
  try { return key in JSON.parse(localStorage.getItem(NOTIFIED_KEY) || "{}"); } catch (error) { return false; }
}
function markSent(key) {
  try {
    const sent = JSON.parse(localStorage.getItem(NOTIFIED_KEY) || "{}");
    sent[key] = todayString();
    // forget reminders older than 3 days, so the list doesn't grow forever
    Object.keys(sent).forEach(function (k) { if (daysUntil(sent[k]) < -3) delete sent[k]; });
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(sent));
  } catch (error) {}
}

// Show a notification on the phone (and a pop-up message inside the app)
// extra (optional): more notification options, e.g. { tag: "exam-countdown", silent: true }
async function sendNotification(title, body, extra) {
  extra = extra || {};
  if (!extra.silent) toast(title);
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options = {
    body: body,
    icon: "images/icon-192.png",
    badge: "images/icon-192.png",
    vibrate: [200, 100, 200, 100, 300],   // buzz buzz buzzzz
    tag: title                            // the same reminder twice replaces itself instead of stacking
  };
  Object.assign(options, extra);
  if (options.silent) delete options.vibrate;   // quiet updates don't buzz
  try {
    // phones need the service worker to show notifications
    const registration = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
      return;
    }
  } catch (error) {}
  try { new Notification(title, options); } catch (error) {}   // laptops can show them directly
}

// Runs every minute: is anything coming up?
function checkReminders() {
  if (!currentUser || !remindersOn()) return;   // only for the logged-in user
  if (pushOn()) return;                          // the reminder server sends them instead (section 22)
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const today = todayString();

  // 1. Classes starting in the next 30 minutes
  classesOn(todayName()).forEach(function (c) {
    const minsLeft = minutesOfDay(c.start) - nowMinutes;
    if (minsLeft <= 0 || minsLeft > 30) return;
    const key = "class:" + c.id + ":" + today;
    if (alreadySent(key)) return;
    markSent(key);
    const hour = Number(c.start.split(":")[0]);
    const list = hour < 9 ? myMessages().earlyClass : hour >= 16 ? myMessages().eveningClass : myMessages().classSoon;
    sendNotification(
      "⏰ " + c.unit + " in " + minsLeft + " min · " + formatTime(c.start),
      fillIn(pick(list), { unit: c.unit, time: formatTime(c.start), room: c.room, mins: minsLeft })
    );
  });

  // NEW: exams (a week before, the day before, the morning of, 1 hour before) and revision sessions
  checkExamReminders(now);

  // 2. CATs, exams and assignments (from 7am, not in the middle of the night 😂)
  if (now.getHours() < 7) return;

  // 3. ☀️ Morning summary: once a day, between 7am and 11am
  if (now.getHours() < 11 && !alreadySent("summary:" + today)) {
    markSent("summary:" + today);
    sendNotification(morningSummaryTitle(), morningSummary());
  }
  data.tasks.filter(function (t) { return !t.done; }).forEach(function (t) {
    const days = daysUntil(t.due);
    const minsLeft = minutesUntilTask(t);
    const isCat = /cat|exam/i.test(t.type);
    const at = t.time ? " at " + formatTime(t.time) : "";   // " at 2:00 PM"

    // a) one hour before the exact time
    if (t.time && minsLeft > 0 && minsLeft <= 60) {
      const hourKey = "task:" + t.id + ":hour";
      if (!alreadySent(hourKey)) {
        markSent(hourKey);
        sendNotification(
          "⏰ " + t.title + " in " + minsLeft + " min · " + formatTime(t.time),
          fillIn(pick(myMessages().taskHourBefore), { task: t.title, unit: unitCode(t.unitId), time: formatTime(t.time), mins: minsLeft })
        );
      }
    }

    // b) the day before, the morning of, and once a day when overdue
    let list, when;
    if (minsLeft < 0)    { list = myMessages().overdue; when = "OVERDUE"; }
    else if (days === 0) { list = isCat ? myMessages().catToday : myMessages().assignmentToday; when = "TODAY" + at; }
    else if (days === 1) { list = isCat ? myMessages().catTomorrow : myMessages().assignmentTomorrow; when = "tomorrow" + at; }
    else return;          // more than a day away: no reminder yet
    const key = "task:" + t.id + ":" + when.split(" ")[0] + ":" + today;
    if (alreadySent(key)) return;
    markSent(key);
    sendNotification(
      (isCat ? "📝 " : "📚 ") + t.title + " · " + when,
      fillIn(pick(list), { task: t.title, unit: unitCode(t.unitId) }) + (at ? "\n📅 " + taskWhen(t) : "")
    );
  });
}

function showReminderState() {
  const on = remindersOn() && "Notification" in window && Notification.permission === "granted";
  $("remindOn").hidden = on;
  $("remindStatus").hidden = !on;
  $("remindMode").textContent = pushOn() ? " · 📲 even when the app is closed" : (pushServerUrl() ? " · only while the app is open" : "");
  $("remindPush").hidden = !(on && pushServerUrl() && !pushOn());
  if ($("examCountdownToggle")) showCountdownToggle();
}

function setupReminders() {
  // "Turn on reminders": the phone asks "Allow notifications?"
  $("remindOn").addEventListener("click", async function () {
    if (!("Notification" in window)) {
      alert("This browser can't show notifications. On iPhone, install the app first (Share → Add to Home Screen), then open it from the home screen.");
      return;
    }
    const answer = await Notification.requestPermission();
    if (answer !== "granted") {
      alert("Notifications are blocked 😢 To allow them: tap the 🔒 or ⋮ next to the address → Site settings → Notifications → Allow. Then press the button again.");
      return;
    }
    try { localStorage.setItem(userKey(REMIND_KEY), "on"); } catch (error) {}
    // with a reminder server: also get reminders when the app is closed
    const closedToo = pushServerUrl() ? await turnOnPush() : false;
    showReminderState();
    const pal = { male: "bro", female: "sis" }[(currentAccount() || {}).gender] || "boss";
    sendNotification("🔔 Reminders are ON", "Aight " + pal + ", I got you 😎 I'll remind you 30 mins before every class, and about CATs and assignments" +
      (closedToo ? ", even when the app is closed. " : ". ") + "No more excuses 😂");
    checkReminders();
  });

  // "Send a test": shows what a class reminder looks like
  $("remindTest").addEventListener("click", async function () {
    if (pushOn()) {   // ask the reminder server to send one (tests the whole chain)
      toast("Asking the reminder server… 📡");
      const result = await pushRequest("/test", { id: pushId() });
      toast(result && result.ok ? "Sent from the server ✓ It should pop up in a few seconds" : "😕 The server couldn't reach your phone. Try turning reminders off and on again.");
      return;
    }
    const next = findNextClass();
    const c = next ? next.cls : { unit: "CCS 121", start: "08:00", room: "LAB 1, 3, 4" };
    sendNotification(
      "⏰ TEST · " + c.unit + " at " + formatTime(c.start),
      fillIn(pick(myMessages().classSoon), { unit: c.unit, time: formatTime(c.start), room: c.room, mins: 30 })
    );
  });

  $("remindPush").addEventListener("click", async function () {
    if (await turnOnPush()) toast("📲 Done! Reminders now come even when the app is closed");
    showReminderState();
  });

  $("remindOff").addEventListener("click", function () {
    try { localStorage.setItem(userKey(REMIND_KEY), "off"); } catch (error) {}
    turnOffPush();
    showReminderState();
    toast("Reminders off. Don't blame me if you miss class 😂");
  });

  showReminderState();
  checkReminders();
  setInterval(checkReminders, 60 * 1000);   // check every minute
  // also check straight away when you come back to the app
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkReminders(); });
}


/* ---------------------------------------------------------
   15. NOTES (lecture notes saved by unit)
   PDFs and photos are too big for localStorage (only ~5 MB),
   so they go into IndexedDB: the browser's storage for big
   files. Each note is saved like this:
     { id, unit: "CCS 121", name, type, size, added, file }
   Everything stays on THIS device (it is not uploaded anywhere).
   --------------------------------------------------------- */
const NOTES_DB = "studyTrackerNotes";
let chosenNoteUnit = null;     // the unit picked in the "Add notes" pop-up
let openNotesUnit = null;      // the unit whose notes are shown on the Notes page

// --- Small helpers to talk to IndexedDB (they return Promises) ---
function openNotesDB() {
  return new Promise(function (resolve, reject) {
    const request = indexedDB.open(NOTES_DB, 1);
    // runs the very first time: create the "notes" storage
    request.onupgradeneeded = function () {
      request.result.createObjectStore("notes", { keyPath: "id" });
    };
    request.onsuccess = function () { resolve(request.result); };
    request.onerror = function () { reject(request.error); };
  });
}

// mode = "readonly" (just reading) or "readwrite" (saving / deleting)
async function notesDo(mode, action) {
  const db = await openNotesDB();
  return new Promise(function (resolve, reject) {
    const store = db.transaction("notes", mode).objectStore("notes");
    const request = action(store);
    request.onsuccess = function () { resolve(request.result); };
    request.onerror = function () { reject(request.error); };
  });
}

// Only the logged-in user's notes. (Notes saved before accounts existed belong to the first user.)
async function getAllNotes() {
  const all = await notesDo("readonly", function (store) { return store.getAll(); });
  let oldOwner = null;
  try { oldOwner = localStorage.getItem("studyTrackerFirstUser"); } catch (error) {}
  return all.filter(function (n) { return (n.owner || oldOwner) === currentUser; });
}
function getNote(id)   { return notesDo("readonly", function (store) { return store.get(id); }); }
function putNote(note) { return notesDo("readwrite", function (store) { return store.put(note); }); }
function removeNote(id) { return notesDo("readwrite", function (store) { return store.delete(id); }); }

// "2400000" -> "2.3 MB"
function prettySize(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

// an icon for each kind of file
function fileIcon(type, name) {
  if (type === "application/pdf" || /\.pdf$/i.test(name)) return "📄";
  if (type.startsWith("image/")) return "🖼️";
  if (/\.pptx?$/i.test(name)) return "📊";
  return "📝";
}

// --- The Notes page ---
async function renderNotes() {
  let notes = [];
  try { notes = await getAllNotes(); } catch (error) { console.log("Notes storage not available:", error); }

  // how many files per unit
  const counts = {};
  notes.forEach(function (n) { counts[n.unit] = (counts[n.unit] || 0) + 1; });
  $("tileNotes").textContent = notes.length ? notes.length + " file" + (notes.length === 1 ? "" : "s") + " saved" : "Lecture notes by unit";

  // Part 1: the unit cards
  let html = "";
  data.units.forEach(function (u) {
    const count = counts[u.code] || 0;
    html += '<button type="button" class="unit-card' + (count ? "" : " empty-unit") + '" data-unit="' + escapeHTML(u.code) + '">' +
      "<strong>" + escapeHTML(u.code) + "</strong>" +
      '<span class="meta">' + escapeHTML(u.name) + "</span>" +
      '<span class="count">' + (count ? "📂 " + count + " file" + (count === 1 ? "" : "s") : "No notes yet") + "</span>" +
      "</button>";
  });
  $("notesUnitGrid").innerHTML = html;
  document.querySelectorAll("#notesUnitGrid .unit-card").forEach(function (card) {
    card.addEventListener("click", function () { showUnitNotes(card.dataset.unit); });
  });

  // Part 2: the list for the chosen unit
  $("notesUnitsView").hidden = openNotesUnit !== null;
  $("notesListView").hidden = openNotesUnit === null;
  if (openNotesUnit) {
    const list = notes
      .filter(function (n) { return n.unit === openNotesUnit; })
      .sort(function (a, b) { return b.added.localeCompare(a.added); });   // newest first
    $("notesListTitle").textContent = openNotesUnit + " notes";
    $("notesListSub").textContent = unitName(openNotesUnit) + " · " + list.length + " file" + (list.length === 1 ? "" : "s");
    if (list.length === 0) {
      $("notesList").innerHTML = '<li class="empty">No notes for this unit yet. Tap "➕ Add notes" above.</li>';
    } else {
      let items = "";
      list.forEach(function (n) {
        items += '<li class="note-row" data-id="' + n.id + '">' +
          '<span class="note-icon">' + fileIcon(n.type, n.name) + "</span>" +
          '<div class="grow"><div class="title">' + escapeHTML(n.name) + "</div>" +
          '<div class="meta">' + prettySize(n.size) + " · added " + n.added.slice(0, 10) + "</div></div>" +
          '<button class="icon-btn" title="Delete" data-delete="' + n.id + '">✕</button>' +
          "</li>";
      });
      $("notesList").innerHTML = items;
    }
  }

  // how much space the notes use
  if (navigator.storage && navigator.storage.estimate) {
    const estimate = await navigator.storage.estimate();
    $("notesStorage").textContent = notes.length ? "Using " + prettySize(estimate.usage || 0) + " on this device" : "";
  }
}

function showUnitNotes(code) {
  openNotesUnit = code;
  renderNotes();
  window.scrollTo(0, 0);
}

// --- The "Add notes" pop-up ---
function openAddNotes(presetUnit) {
  chosenNoteUnit = null;
  $("noteFiles").value = "";
  $("noteChosenFiles").innerHTML = "";
  $("noteSave").disabled = true;

  // Step 1: a button for every unit
  let html = "";
  data.units.forEach(function (u) {
    html += '<button type="button" class="unit-card" data-unit="' + escapeHTML(u.code) + '">' +
      "<strong>" + escapeHTML(u.code) + "</strong>" +
      '<span class="meta">' + escapeHTML(u.name) + "</span></button>";
  });
  $("noteUnitChoices").innerHTML = html;
  document.querySelectorAll("#noteUnitChoices .unit-card").forEach(function (card) {
    card.addEventListener("click", function () { chooseNoteUnit(card.dataset.unit); });
  });

  $("noteModal").hidden = false;
  if (presetUnit) chooseNoteUnit(presetUnit);      // already inside a unit? skip step 1
  else { $("noteStep1").hidden = false; $("noteStep2").hidden = true; }
}

// Step 2: the unit is chosen, now pick the files
function chooseNoteUnit(code) {
  chosenNoteUnit = code;
  $("noteChosenUnit").textContent = code;
  $("noteChosenName").textContent = unitName(code);
  $("noteStep1").hidden = true;
  $("noteStep2").hidden = false;
}

function closeAddNotes() { $("noteModal").hidden = true; }

async function saveChosenNotes() {
  const files = Array.from($("noteFiles").files);
  if (!chosenNoteUnit || files.length === 0) return;
  $("noteSave").disabled = true;
  $("noteSave").textContent = "Saving…";
  try {
    // ask the browser to keep our files safe (not delete them when space is low)
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
    for (const file of files) {
      await putNote({
        id: makeId(),
        owner: currentUser,         // whose notes these are
        unit: chosenNoteUnit,
        name: file.name,
        type: file.type || "",
        size: file.size,
        added: new Date().toISOString(),
        file: file                  // the actual PDF / photo
      });
    }
    closeAddNotes();
    toast("Saved " + files.length + " file" + (files.length === 1 ? "" : "s") + " to " + chosenNoteUnit + " ✓");
    showUnitNotes(chosenNoteUnit);
  } catch (error) {
    alert("Couldn't save the notes 😢 Your phone may be out of storage space. (" + error.message + ")");
  }
  $("noteSave").textContent = "Save notes";
}

// --- The reader: shows PDFs and photos inside the app ---
let viewerUrl = null;
let viewerZoom = 100;     // percent

async function openNote(id) {
  const note = await getNote(id);
  if (!note) return;
  viewerUrl = URL.createObjectURL(note.file);     // a temporary link to the saved file
  $("viewerTitle").textContent = note.name;
  $("viewerDownload").href = viewerUrl;
  $("viewerDownload").download = note.name;
  viewerZoom = 100;
  $("noteViewer").hidden = false;
  document.body.style.overflow = "hidden";
  const body = $("viewerBody");

  if (note.type.startsWith("image/")) {
    body.innerHTML = '<div class="viewer-pages"><img alt=""></div>';
    body.querySelector("img").src = viewerUrl;
  } else if (note.type === "application/pdf" || /\.pdf$/i.test(note.name)) {
    body.innerHTML = '<div class="viewer-pages"></div><p class="viewer-message" id="pdfStatus">Opening PDF…</p>';
    try {
      await showPdf(note.file, body.querySelector(".viewer-pages"));
    } catch (error) {
      $("pdfStatus").innerHTML = "Couldn't open this PDF here 😢 (" + escapeHTML(error.message) + ").<br>" +
        '<a class="btn" href="' + viewerUrl + '" download="' + escapeHTML(note.name) + '">Open it on your phone ⬇️</a>';
    }
  } else {
    body.innerHTML = '<div class="viewer-message"><p>Word and PowerPoint files can\'t be shown inside the app.</p>' +
      '<a class="btn" href="' + viewerUrl + '" download="' + escapeHTML(note.name) + '">Open with another app ⬇️</a></div>';
  }
}

function closeNote() {
  $("noteViewer").hidden = true;
  $("viewerBody").innerHTML = "";
  document.body.style.overflow = "";
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);   // free the memory
  viewerUrl = null;
}

function setZoom(change) {
  viewerZoom = Math.min(300, Math.max(60, viewerZoom + change));
  const pages = document.querySelector(".viewer-pages");
  if (pages) pages.style.maxWidth = viewerZoom === 100 ? "" : (900 * viewerZoom / 100) + "px";
  if (pages) pages.style.width = viewerZoom + "%";
}

// PDF.js is a free library (by Mozilla) that draws PDF pages. We only load it when needed.
const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = PDFJS_URL;
    script.onload = function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
      resolve(window.pdfjsLib);
    };
    script.onerror = function () { reject(new Error("no internet to load the PDF reader the first time")); };
    document.head.appendChild(script);
  });
}

async function showPdf(file, container) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    if ($("noteViewer").hidden) return;              // reader was closed: stop drawing
    $("pdfStatus").textContent = "Loading page " + pageNumber + " of " + pdf.numPages + "…";
    const page = await pdf.getPage(pageNumber);
    // draw sharp on phones: scale to the screen width x pixel density
    const width = Math.min(container.clientWidth || 800, 900);
    const scale = (width / page.getViewport({ scale: 1 }).width) * (window.devicePixelRatio || 1);
    const viewport = page.getViewport({ scale: scale });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    container.appendChild(canvas);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: viewport }).promise;
  }
  $("pdfStatus").textContent = pdf.numPages + " page" + (pdf.numPages === 1 ? "" : "s") + " · happy reading 📖";
}

function setupNotes() {
  // "➕ Add notes": if a unit is open, add straight to it; otherwise ask which unit
  $("addNoteBtn").addEventListener("click", function () { openAddNotes(openNotesUnit); });
  $("noteModalClose").addEventListener("click", closeAddNotes);
  $("noteModal").addEventListener("click", function (event) { if (event.target === this) closeAddNotes(); });
  $("noteChangeUnit").addEventListener("click", function () {
    $("noteStep1").hidden = false;
    $("noteStep2").hidden = true;
  });

  // show the chosen files before saving
  $("noteFiles").addEventListener("change", function () {
    const files = Array.from(this.files);
    $("noteChosenFiles").innerHTML = files.map(function (f) {
      return '<li><span class="note-icon">' + fileIcon(f.type, f.name) + '</span><div class="grow"><div class="title">' +
        escapeHTML(f.name) + '</div><div class="meta">' + prettySize(f.size) + "</div></div></li>";
    }).join("");
    $("noteSave").disabled = files.length === 0;
  });
  $("noteSave").addEventListener("click", saveChosenNotes);

  $("notesBack").addEventListener("click", function () { openNotesUnit = null; renderNotes(); });

  // tap a note to read it, ✕ to delete it
  $("notesList").addEventListener("click", async function (event) {
    const del = event.target.closest("[data-delete]");
    if (del) {
      if (!confirm("Delete this file from your notes?")) return;
      await removeNote(del.dataset.delete);
      toast("Note deleted");
      renderNotes();
      return;
    }
    const row = event.target.closest(".note-row");
    if (row) openNote(row.dataset.id);
  });

  // the reader's buttons
  $("viewerClose").addEventListener("click", closeNote);
  $("zoomIn").addEventListener("click", function () { setZoom(25); });
  $("zoomOut").addEventListener("click", function () { setZoom(-25); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") { closeNote(); closeAddNotes(); }
  });
}


/* ---------------------------------------------------------
   15b. EXAMS (NEW): exam timetable + revision plan
   How it works:
   1. You upload the university exam timetable (PDF, Excel,
      CSV) or paste its text.
   2. The app turns it into rows of boxes ("cells"), finds
      every unit code, and keeps ONLY the units on your Units
      page. Everything else in the file is ignored.
   3. For each of your exams it works out the date, the time
      and the venue, and shows you a short, simple timetable.
   4. Reminders (section 14): a week and 3 days before exams
      start, the day before each paper, the morning of it,
      1 hour before it, and 10 minutes before each revision
      session.
   5. Revision plan: sessions on the days before each exam,
      made for you or added by hand.
   Saved in data.exams and data.revision.
   --------------------------------------------------------- */

let examImport = [];        // the exams found in the uploaded file, waiting for you to check them
let editingExamId = null;   // null = adding a new exam; an id = editing that exam
let examFromPdf = false;    // PDF boxes are measured in points, Excel boxes in columns

// ---------- Reading dates ----------

// Make "2027-01-12" from numbers, or "" if that date doesn't exist (e.g. 31 February)
function isoDate(y, m, d) {
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return "";
  return y + "-" + pad2(m) + "-" + pad2(d);
}

// "2027-01-12" plus 3 days -> "2027-01-15"
function addDays(iso, days) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return isoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// A date with no year ("Mon 12th Jan"): this year, or next year if that date has already passed
function withYear(m, d) {
  const year = new Date().getFullYear();
  const thisYear = isoDate(year, m, d);
  if (thisYear && daysUntil(thisYear) >= -60) return thisYear;
  return isoDate(year + 1, m, d) || thisYear;
}

const MONTH_WORD = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const DATE_RES = [
  /\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/,                                                         // 2027-01-12
  /\b(\d{1,2})([\/.\-])(\d{1,2})\2(\d{4}|\d{2})\b/,                                              // 12/01/2027, 12.1.27
  new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?" + MONTH_WORD + ",?\\s*(\\d{4})?", "i"), // 12th January 2027
  new RegExp("\\b" + MONTH_WORD + "\\s+(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?,?\\s*(\\d{4})?", "i")      // January 12, 2027
];
const MONTH_LIST = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// Find a date anywhere in a piece of text. Returns "2027-01-12", or "" if there is none.
// 12/01/2027 is read as 12 January (day first, like in Kenya).
function parseExamDate(text) {
  text = String(text || "");
  let m = text.match(DATE_RES[0]);
  if (m) return isoDate(Number(m[1]), Number(m[2]), Number(m[3]));
  m = text.match(DATE_RES[1]);
  if (m) {
    let day = Number(m[1]), month = Number(m[3]);
    const year = m[4].length === 2 ? 2000 + Number(m[4]) : Number(m[4]);
    if (month > 12 && day <= 12) { const swap = day; day = month; month = swap; }   // 1/25/2027 (month first)
    return isoDate(year, month, day);
  }
  m = text.match(DATE_RES[2]);
  if (m) {
    const month = MONTH_LIST.indexOf(m[2].toLowerCase()) + 1;
    return m[3] ? isoDate(Number(m[3]), month, Number(m[1])) : withYear(month, Number(m[1]));
  }
  m = text.match(DATE_RES[3]);
  if (m) {
    const month = MONTH_LIST.indexOf(m[1].toLowerCase()) + 1;
    return m[3] ? isoDate(Number(m[3]), month, Number(m[2])) : withYear(month, Number(m[2]));
  }
  return "";
}

// Take the dates out of a text, so "12-01-2027" isn't read as a time like "12 to 1"
function removeDates(text) {
  DATE_RES.forEach(function (re) {
    text = text.replace(new RegExp(re.source, "gi"), function (found) { return parseExamDate(found) ? " " : found; });
  });
  return text;
}

// ---------- Reading times ----------

const TIME_PART = "\\d{1,2}(?:[:.]\\d{2})?\\s*(?:[ap]\\.?\\s?m\\.?)?";
const RANGE_RE = new RegExp("\\b(" + TIME_PART + ")\\s*(?:-|–|—|to)\\s*(" + TIME_PART + ")", "i");
const ONE_TIME_RE = /\b(\d{1,2}[:.]\d{2}\s*(?:[ap]\.?\s?m\.?)?|\d{1,2}\s*[ap]\.?\s?m\.?)/i;
// every unit code in a text (made when needed: CODE_RE is defined further down the file)
function codeReAll() { return new RegExp(CODE_RE.source, "g"); }

// "9.00 a.m." -> "9.00am" (the form parseTime understands)
function tidyTime(text) {
  return text.replace(/\s+/g, "").replace(/([ap])\.?m\.?/i, "$1m");
}

// Find an exam time in a text: "9.00-11.00am" -> { start: "09:00", end: "11:00" }.
// Only a start time ("9:00 AM")? The exam is taken as 2 hours long (guessed: true).
function findExamTime(text) {
  text = removeDates(String(text || "")).replace(codeReAll(), " ").replace(/noon/gi, "pm");
  const m = text.match(RANGE_RE);
  if (m && /[:.]|[ap]\.?\s?m/i.test(m[0])) {
    const range = parseRange(tidyTime(m[1]) + "-" + tidyTime(m[2]));
    if (range) return { start: range.start, end: range.end, guessed: false };
  }
  const one = text.match(ONE_TIME_RE);
  if (one) {
    const start = parseTime(tidyTime(one[1]));
    if (start) {
      const endMins = Math.min(minutesOfDay(start) + 120, 23 * 60 + 59);
      return { start: start, end: pad2(Math.floor(endMins / 60)) + ":" + pad2(endMins % 60), guessed: true };
    }
  }
  return null;
}

// Every unit code in a text: "CCS 121/CIR 101" -> ["CCS 121", "CIR 101"]
function codesIn(text) {
  const codes = [];
  String(text || "").replace(codeReAll(), function (all, letters, digits) {
    codes.push(normalizeCode(letters + " " + digits));
    return all;
  });
  return codes;
}

// The box in a list that is nearest to a position (x)
function nearest(list, x) {
  let best = null;
  list.forEach(function (item) {
    if (!best || Math.abs(item.x - x) < Math.abs(best.x - x)) best = item;
  });
  return best;
}

// The venue of an exam: from a "Venue" column, or the short text left in the same box ("CCS 121 LH 1" -> "LH 1")
function findVenue(cells, cell, venueX, unit) {
  if (venueX !== null) {
    const v = nearest(cells, venueX);
    const close = Math.abs(v.x - venueX) <= (examFromPdf ? 40 : 0.5);
    if (v && v !== cell && close && !codesIn(v.text).length) return v.text.trim();
  }
  let rest = removeDates(cell.text).replace(codeReAll(), " ");
  const time = rest.match(RANGE_RE);
  if (time) rest = rest.replace(time[0], " ");
  rest = rest.replace(ONE_TIME_RE, " ")
    .replace(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?/gi, " ")
    .replace(/\b(venue|room|time|date|session)\b:?/gi, " ");
  if (unit.name) rest = rest.split(unit.name).join(" ");
  rest = rest.replace(/[()[\],;:\/&|]+/g, " ").replace(/^[\s\-–.]+|[\s\-–.]+$/g, "").replace(/\s+/g, " ").trim();
  if (rest.length >= 2 && rest.length <= 25) return rest;
  // Still nothing? A short box of its own in the same row that looks like a venue ("LAB 5", "HALL B", "ONLINE")
  const other = cells.filter(function (o) {
    const t = o.text.trim();
    return o !== cell && t.length <= 15 && !codesIn(t).length && !parseExamDate(t) && !findExamTime(t) &&
      !/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?$/i.test(t) && (/\d/.test(t) || t === t.toUpperCase());
  });
  return other.length ? other[other.length - 1].text.trim() : "";
}

// ---------- The "brain": find YOUR exams in the rows of the file ----------
// rows = a list of rows; each row is a list of boxes: { text: "CCS 121", x: position }
// A row with "reset: true" means a new sheet starts (forget the date and time above it).
function findMyExams(rows) {
  const found = [];
  let date = "", time = null, slots = [], dateSlots = [], venueX = null;

  // PDF only: the lines of one table row form a "block". If a block has exactly one date,
  // every line in it gets that date, even lines ABOVE the date (the date box may be centred).
  const blockDates = {};
  rows.forEach(function (cells) {
    if (cells.block === undefined) return;
    const ds = cells.map(function (c) { return parseExamDate(c.text); }).filter(Boolean);
    if (ds.length !== 1) return;
    const list = blockDates[cells.block] = blockDates[cells.block] || [];
    if (list.indexOf(ds[0]) === -1) list.push(ds[0]);
  });
  function blockDate(cells) {
    const list = blockDates[cells.block];
    return list && list.length === 1 ? list[0] : "";
  }

  rows.forEach(function (cells) {
    if (cells.reset) { date = ""; time = null; slots = []; dateSlots = []; venueX = null; return; }
    const hasCode = cells.some(function (c) { return codesIn(c.text).length > 0; });

    // the dates and times written in this row
    const dates = [], times = [];
    cells.forEach(function (c) {
      const d = parseExamDate(c.text);
      if (d) dates.push({ x: c.x, date: d });
      const t = findExamTime(c.text);
      if (t) times.push({ x: c.x, time: t });
    });

    // A heading row with no unit codes:
    //   - 2 or more times  = a grid with the exam times along the top
    //   - 2 or more dates  = a grid with the dates along the top
    //   - a "Venue" box    = a list with a venue column
    if (!hasCode) {
      if (times.length >= 2 && dates.length < 2) { slots = times; return; }
      if (dates.length >= 2) { dateSlots = dates; return; }
      const venueCell = cells.find(function (c) { return /^(exam\s*)?(venue|room|hall|location)s?\b/i.test(c.text.trim()); });
      if (venueCell) venueX = venueCell.x;
    }

    // The date / time in this row also count for the rows below it (a merged box covers many rows)
    const rowDate = dates.length ? dates[0].date : "";
    if (rowDate) {
      if (rowDate !== date) time = null;   // a new day: forget the old time
      date = rowDate;
    }
    let rowTime = null;
    const ranges = times.filter(function (t) { return !t.time.guessed; });
    const singles = times.filter(function (t) { return t.time.guessed; });
    if (ranges.length) rowTime = ranges[0].time;
    else if (singles.length >= 2 && singles[1].time.start > singles[0].time.start) {
      rowTime = { start: singles[0].time.start, end: singles[1].time.start, guessed: false };  // "Start" and "End" columns
    } else if (singles.length) rowTime = singles[0].time;
    if (rowTime) time = rowTime;

    // Now the unit codes. Keep only YOUR units.
    cells.forEach(function (c) {
      codesIn(c.text).forEach(function (code) {
        const unit = findUnitByCode(code);
        if (!unit) return;
        const slot = !rowTime && slots.length ? nearest(slots, c.x) : null;
        const dateSlot = !rowDate && dateSlots.length ? nearest(dateSlots, c.x) : null;
        const t = rowTime || (slot && slot.time) || time;
        found.push({
          unit: unit.code,
          date: rowDate || (dateSlot && dateSlot.date) || blockDate(cells) || date,
          start: t ? t.start : "",
          end: t ? t.end : "",
          guessed: t ? t.guessed : false,
          venue: findVenue(cells, c, venueX, unit)
        });
      });
    });
  });
  return tidyFoundExams(found);
}

// The same exam found twice (e.g. two venues): keep one. Drop a copy with no date/time if a full one exists.
function tidyFoundExams(found) {
  const out = [];
  found.forEach(function (e) {
    const same = out.find(function (o) { return o.unit === e.unit && o.date === e.date && o.start === e.start; });
    if (!same) { out.push(e); return; }
    if (e.venue && same.venue.split(" / ").indexOf(e.venue) === -1) same.venue = same.venue ? same.venue + " / " + e.venue : e.venue;
  });
  return out.filter(function (e) {
    return !out.some(function (o) {
      return o !== e && o.unit === e.unit && ((!e.date && o.date) || (e.date === o.date && !e.start && o.start));
    });
  }).sort(function (a, b) { return examSortKey(a).localeCompare(examSortKey(b)); });
}

// ---------- Turning a file into rows of boxes ----------

// PDF: PDF.js gives every bit of text with its position. Text at the same height = one row;
// a big gap between two bits of text = a new box.
async function pdfToRows(file) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const rows = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items
      .filter(function (i) { return i.str && i.str.trim(); })
      .map(function (i) {
        return { text: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || 10 };
      })
      .sort(function (a, b) { return b.y - a.y || a.x - b.x; });
    const lines = [];
    items.forEach(function (it) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= Math.max(2, it.h * 0.4)) last.items.push(it);
      else lines.push({ y: it.y, items: [it] });
    });
    // Lines close together belong to the same table row; a bigger gap starts a new row ("block")
    const gaps = [];
    for (let i = 1; i < lines.length; i++) gaps.push(lines[i - 1].y - lines[i].y);
    const lineGap = gaps.length ? gaps.slice().sort(function (a, b) { return a - b; })[Math.floor(gaps.length / 4)] : 0;
    let block = 0;
    lines.forEach(function (line, i) {
      if (i > 0 && gaps[i - 1] > lineGap * 1.4) block++;
      const cells = [];
      let cell = null;
      line.items.sort(function (a, b) { return a.x - b.x; }).forEach(function (it) {
        if (cell && it.x - cell.right <= Math.max(4, it.h * 0.8)) {
          cell.text += (it.x - cell.right > 1 ? " " : "") + it.text;
          cell.right = Math.max(cell.right, it.x + it.w);
        } else {
          cell = { text: it.text, left: it.x, right: it.x + it.w };
          cells.push(cell);
        }
      });
      // a box's position = its middle (headings are usually centred over their column)
      const row = cells.map(function (c) { return { text: c.text.trim(), x: (c.left + c.right) / 2 }; });
      row.block = p * 10000 + block;
      rows.push(row);
    });
  }
  return rows;
}

// Excel: read every box of every sheet. Dates are worked out from Excel's own date numbers.
function excelCellText(XLSX, cell) {
  if (cell.t === "n" && cell.z && XLSX.SSF.is_date(cell.z)) {
    const day = Math.floor(cell.v);
    const mins = Math.round((cell.v - day) * 1440);
    const time = pad2(Math.floor(mins / 60) % 24) + ":" + pad2(mins % 60);
    if (day < 1) return time;                                                  // only a time
    const iso = new Date(Math.round((day - 25569) * 86400000)).toISOString().slice(0, 10);
    return mins ? iso + " " + time : iso;
  }
  return String(cell.w != null ? cell.w : cell.v);
}

async function excelToRows(file) {
  const XLSX = await loadXlsx();
  const book = XLSX.read(await file.arrayBuffer(), { type: "array", cellNF: true });
  const rows = [];
  book.SheetNames.forEach(function (name) {
    const sheet = book.Sheets[name];
    if (!sheet["!ref"]) return;
    // merged boxes: copy the first box into all of them
    (sheet["!merges"] || []).forEach(function (mg) {
      const first = sheet[XLSX.utils.encode_cell(mg.s)];
      if (!first) return;
      for (let r = mg.s.r; r <= mg.e.r; r++) {
        for (let c = mg.s.c; c <= mg.e.c; c++) {
          const ref = XLSX.utils.encode_cell({ r: r, c: c });
          if (!sheet[ref]) sheet[ref] = Object.assign({}, first);
        }
      }
    });
    const reset = [];
    reset.reset = true;
    rows.push(reset);
    const range = XLSX.utils.decode_range(sheet["!ref"]);
    for (let r = range.s.r; r <= range.e.r; r++) {
      const cells = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r: r, c: c })];
        if (!cell || cell.v == null) continue;
        const text = excelCellText(XLSX, cell).trim();
        if (text) cells.push({ text: text, x: c });
      }
      if (cells.length) rows.push(cells);
    }
  });
  return rows;
}

// Text (pasted, .txt or .csv): one line = one row. Boxes are split by tabs, "|" or 2+ spaces.
function textToRows(text, isCsv) {
  const lines = isCsv ? parseCSV(text) : String(text).replace(/\r/g, "").split("\n").map(function (line) {
    return line.split(/\t|\s\|\s|\s{2,}/);
  });
  return lines.map(function (parts) {
    return parts.map(function (t, i) { return { text: String(t).trim(), x: i }; }).filter(function (c) { return c.text; });
  }).filter(function (cells) { return cells.length; });
}

async function readExamFile(file) {
  examFromPdf = /\.pdf$/i.test(file.name);
  if (examFromPdf) return pdfToRows(file);
  if (/\.xlsx?$/i.test(file.name)) return excelToRows(file);
  return textToRows(await file.text(), /\.csv$/i.test(file.name));
}

// ---------- Helpers for the exams you saved ----------

function examSortKey(e) { return (e.date || "9999-99-99") + " " + (e.start || "99:99"); }
function sortedExams() {
  if (!data) return [];
  if (!data.exams) data.exams = [];          // data from before the Exams page
  if (!data.revision) data.revision = [];
  return data.exams.slice().sort(function (a, b) { return examSortKey(a).localeCompare(examSortKey(b)); }); }
function examComplete(e) { return Boolean(e.date && e.start && e.end); }
function examStartTime(e) { return new Date(e.date + "T" + e.start + ":00"); }
function examEndTime(e) { return new Date(e.date + "T" + (e.end || e.start) + ":00"); }

// "Monday 12 January" / "Mon 12 Jan"
function longDate(iso) { return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }); }
function examShortDate(iso) { return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); }

// 4000 minutes -> "2 days 18 h"
function countdown(mins) {
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  if (d >= 2) return d + " days" + (h ? " " + h + " h" : "");
  if (d === 1) return "1 day" + (h ? " " + h + " h" : "");
  if (h) return h + " h" + (m ? " " + m + " min" : "");
  return m + " min";
}

// "Today", "Tomorrow", "In 5 days", "Done"
function dayBadge(iso) {
  const d = daysUntil(iso);
  if (d < 0) return '<span class="badge">Done</span>';
  if (d === 0) return '<span class="badge exam">Today</span>';
  if (d === 1) return '<span class="badge soon">Tomorrow</span>';
  return '<span class="badge' + (d <= 3 ? " soon" : "") + '">In ' + d + " days</span>";
}

// Two of your exams at the same time?
function examsClash(a, b) {
  return a !== b && examComplete(a) && examComplete(b) && a.date === b.date && a.start < b.end && b.start < a.end;
}

// Units on your Units page that have no exam yet
function unitsWithoutExam(exams) {
  return data.units.filter(function (u) {
    return !exams.some(function (e) { return normalizeCode(e.unit) === normalizeCode(u.code); });
  }).map(function (u) { return u.code; });
}

// ---------- Showing what was found, so you can check it ----------

function showExamPreview(rows, sourceName) {
  if (data.units.length === 0) {
    $("examPreview").innerHTML = '<div class="card"><p class="tt-warn">Add your units on the Units page first: the app uses them to find your exams.</p></div>';
    return;
  }
  examImport = findMyExams(rows);
  const anyText = rows.some(function (r) { return r.length; });
  if (examImport.length === 0) {
    $("examPreview").innerHTML = '<div class="card"><p class="tt-warn">' + (anyText
      ? "None of your units (" + escapeHTML(data.units.map(function (u) { return u.code; }).join(", ")) + ") were found in " + escapeHTML(sourceName) + ". Check that it is the right timetable, or add your exams with \"Add an exam\"."
      : escapeHTML(sourceName) + " has no text the app can read (it is probably a scanned picture). Use \"Paste the text\" or \"Add an exam\".") + "</p></div>";
    return;
  }

  const missing = unitsWithoutExam(examImport);
  const clashes = examImport.filter(function (e) { return examImport.some(function (o) { return examsClash(e, o); }); });
  const twice = examImport.filter(function (e) { return examImport.filter(function (o) { return o.unit === e.unit; }).length > 1; });
  let rowsHtml = "";
  examImport.forEach(function (e, i) {
    rowsHtml += '<tr data-i="' + i + '"><td><input type="checkbox" checked aria-label="Keep this exam"></td>' +
      "<td>" + (e.date ? examShortDate(e.date) : '<span class="missing">no date</span>') + "</td>" +
      "<td>" + (e.start ? formatTime(e.start) + " – " + formatTime(e.end) + (e.guessed ? ' <span class="missing">(end guessed)</span>' : "") : '<span class="missing">no time</span>') + "</td>" +
      "<td><strong>" + escapeHTML(e.unit) + "</strong> " + escapeHTML(unitName(e.unit) || "") + "</td>" +
      "<td>" + (e.venue ? escapeHTML(e.venue) : '<span class="missing">–</span>') + "</td></tr>";
  });
  $("examPreview").innerHTML = '<div class="card tt-preview">' +
    "<h3>Found " + examImport.length + " of your exams in " + escapeHTML(sourceName) + " 🎯</h3>" +
    '<p class="hint">Only the units on your Units page are kept. Check them against the original, and untick any that are wrong.</p>' +
    '<div class="scroll"><table class="table"><thead><tr><th></th><th>Date</th><th>Time</th><th>Unit</th><th>Venue</th></tr></thead><tbody id="examPreviewRows">' + rowsHtml + "</tbody></table></div>" +
    (missing.length ? '<p class="tt-warn">Not found in the file: <strong>' + escapeHTML(missing.join(", ")) + "</strong>. Look for them in the original timetable and add them with \"Add an exam\".</p>" : '<p class="hint">✅ Every one of your units was found.</p>') +
    (twice.length ? '<p class="tt-warn">Some units appear more than once (' + escapeHTML(twice.map(function (e) { return e.unit; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).join(", ")) + "). Untick the ones that are not for your class.</p>" : "") +
    (clashes.length ? '<p class="tt-warn">⚠️ Clash: ' + escapeHTML(clashes.map(function (e) { return e.unit + " (" + examShortDate(e.date) + " " + formatTime(e.start) + ")"; }).join(", ")) + " are at the same time. Tell your department early.</p>" : "") +
    '<div class="modal-buttons">' +
      '<button type="button" class="btn" id="examImportSave">Save as my exam timetable</button>' +
      '<button type="button" class="btn ghost" id="examImportAdd">Add to my exam timetable</button>' +
      '<button type="button" class="btn ghost" id="examImportCancel">Cancel</button>' +
    "</div></div>";

  $("examPreviewRows").addEventListener("change", function (event) {
    const row = event.target.closest("tr");
    if (row) row.classList.toggle("off", !event.target.checked);
  });
  $("examImportSave").addEventListener("click", function () { applyExamImport(true); });
  $("examImportAdd").addEventListener("click", function () { applyExamImport(false); });
  $("examImportCancel").addEventListener("click", function () { examImport = []; $("examPreview").innerHTML = ""; });
  $("examPreview").scrollIntoView({ behavior: "smooth", block: "start" });
}

function applyExamImport(replace) {
  const keep = [];
  document.querySelectorAll("#examPreviewRows tr").forEach(function (row) {
    if (row.querySelector("input").checked) keep.push(examImport[Number(row.dataset.i)]);
  });
  if (keep.length === 0) { alert("Tick at least one exam to save."); return; }
  if (replace && data.exams.length && !confirm("Replace your " + data.exams.length + " saved exams with these " + keep.length + "?")) return;
  if (replace) data.exams = [];
  let added = 0;
  keep.forEach(function (e) {
    const exists = data.exams.some(function (x) { return x.unit === e.unit && x.date === e.date && x.start === e.start; });
    if (exists) return;
    data.exams.push({ id: makeId(), unit: e.unit, date: e.date, start: e.start, end: e.end, venue: e.venue || "" });
    added++;
  });
  saveData();
  examImport = [];
  $("examPreview").innerHTML = "";
  renderAll();
  toast("Saved " + added + " exam" + (added === 1 ? "" : "s") + " ✓");
  $("examTimetableList").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Your simple exam timetable ----------

function renderExamTimetable() {
  const exams = sortedExams();
  const now = new Date();
  const ready = exams.filter(examComplete);

  // 1. The "next exam" card
  const next = ready.find(function (e) { return examEndTime(e) > now; });
  const doneCount = ready.filter(function (e) { return examEndTime(e) <= now; }).length;
  if (exams.length === 0) {
    $("examNext").innerHTML = '<div><div class="label">Exam timetable</div><div class="big">No exams yet</div>' +
      '<div class="meta">Upload the exam timetable below and the app will pick out your ' + data.units.length + " units.</div></div>";
  } else if (!next) {
    $("examNext").innerHTML = '<div><div class="label">All done</div><div class="big">You finished your exams 🎉</div>' +
      '<div class="meta">Enjoy the break. Remember to enter your marks on the Grades page when results come out.</div></div>';
  } else {
    const writing = examStartTime(next) <= now;
    $("examNext").innerHTML = "<div>" +
      '<div class="label">' + (writing ? "Happening now" : "Next exam") + "</div>" +
      '<div class="big">' + escapeHTML(next.unit) + " · " + escapeHTML(unitName(next.unit) || "") + "</div>" +
      '<div class="meta">📅 ' + longDate(next.date) + " · ⏰ " + formatTime(next.start) + " – " + formatTime(next.end) + (next.venue ? " · 📍 " + escapeHTML(next.venue) : "") + "</div></div>" +
      '<div class="exam-count">' + countdownHTML(writing ? examEndTime(next) : examStartTime(next)) + '<span class="sub">' + (writing ? "left in the exam · good luck! 🍀" : "to go") + "</span></div>" +
      '<div class="exam-progress"><div class="bar-label"><span>' + doneCount + " of " + ready.length + ' papers done</span></div><div class="bar-track"><div class="bar-fill" style="width:' + (ready.length ? doneCount / ready.length * 100 : 0) + '%"></div></div></div>';
  }

  // 2. The list, one block per day
  if (exams.length === 0) {
    $("examTimetableList").innerHTML = '<div class="exam-empty"><span class="big-icon">📝</span>Your exams will show here, one day at a time.</div>';
  } else {
    let html = "";
    let lastDate = null;
    let previousDate = todayString();
    exams.forEach(function (e) {
      const complete = examComplete(e);
      const groupDate = e.date || "";
      if (groupDate !== lastDate) {
        if (lastDate !== null) html += "</div>";
        html += '<div class="exam-day"><div class="exam-date">' + (groupDate ? longDate(groupDate) + " " + dayBadge(groupDate) : "Needs a date or time ✎") + "</div>";
        lastDate = groupDate;
      }
      const status = !complete ? "fix" : examEndTime(e) <= now ? "done" : examStartTime(e) <= now ? "now" : "";
      const clash = exams.some(function (o) { return examsClash(e, o); });
      let free = "";
      if (complete && status === "" && e.date >= previousDate) {
        const days = Math.round((new Date(e.date + "T00:00:00") - new Date(previousDate + "T00:00:00")) / 86400000) - (previousDate === todayString() ? 0 : 1);
        free = days <= 0 ? "No free day before it" : days + " free day" + (days === 1 ? "" : "s") + " to revise";
      }
      if (complete) previousDate = e.date;
      html += '<div class="ex-item ' + status + '">' +
        '<div class="exam-time">' + (e.start ? formatTime(e.start) + "<span>to " + formatTime(e.end) + "</span>" : '<span class="missing">no time</span>') + "</div>" +
        '<div class="grow"><strong>' + escapeHTML(e.unit) + "</strong> " + escapeHTML(unitName(e.unit) || "") +
          '<div class="meta">' + (e.venue ? "📍 " + escapeHTML(e.venue) : "📍 Venue not set") + (free ? " · " + free : "") + "</div></div>" +
        (clash ? '<span class="badge overdue">Clash!</span>' : "") +
        (status === "now" ? '<span class="badge exam">Now</span>' : "") +
        '<div class="row-actions"><button class="icon-btn edit" title="Edit" onclick="startEditExam(\'' + e.id + '\')">✎</button>' +
        '<button class="icon-btn" title="Delete" onclick="deleteExam(\'' + e.id + '\')">✕</button></div></div>';
    });
    html += "</div>";
    const missing = unitsWithoutExam(exams);
    if (missing.length) html += '<p class="hint">No exam saved yet for: ' + escapeHTML(missing.join(", ")) + '. If they have exams, add them with "Add an exam".</p>';
    $("examTimetableList").innerHTML = html;
  }

  renderRevision();
  tickCountdowns();
}

// ---------- Live countdown (NEW) ----------
// countdownHTML() makes the 4 boxes: days, hours, mins, secs. tickCountdowns() runs every
// second and only changes the numbers, so the page doesn't jump.
function countdownHTML(target) {
  return '<div class="cd" data-to="' + target.getTime() + '">' + ["days", "hours", "mins", "secs"].map(function (u) {
    return '<div class="cd-box"><span class="cd-num" data-u="' + u + '">–</span><span class="cd-unit">' + u + "</span></div>";
  }).join("") + "</div>";
}

// redraw = true only from the once-a-second timer, so a redraw can never start another redraw
function tickCountdowns(redraw) {
  let ended = false;
  document.querySelectorAll(".cd[data-to]").forEach(function (el) {
    const s = Math.max(0, Math.floor((Number(el.dataset.to) - Date.now()) / 1000));
    if (s === 0) ended = true;
    const value = { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), mins: Math.floor((s % 3600) / 60), secs: s % 60 };
    el.querySelectorAll(".cd-num").forEach(function (n) {
      const text = n.dataset.u === "days" ? String(value.days) : pad2(value[n.dataset.u]);
      if (n.textContent !== text) n.textContent = text;
    });
  });
  // the exam started (or finished): redraw, so the countdown moves on
  if (ended && redraw) { renderExamTimetable(); renderExamBanners(); }
}

// The countdown banner on the Home page and the Dashboard
function renderExamBanners() {
  const now = new Date();
  const exams = sortedExams().filter(examComplete);
  const next = exams.find(function (e) { return examEndTime(e) > now; });
  let html = "";
  if (next) {
    const writing = examStartTime(next) <= now;
    const left = exams.filter(function (e) { return examEndTime(e) > now; }).length;
    const noneDone = exams.every(function (e) { return examEndTime(e) > now; });
    const label = writing ? "✍️ Writing now · time left" : noneDone ? "📝 Exams start in" : "📝 Next exam in";
    html = '<span class="eb-text"><span class="eb-label">' + label + "</span>" +
      '<span class="eb-unit">' + escapeHTML(next.unit) + (unitName(next.unit) ? " · " + escapeHTML(unitName(next.unit)) : "") + "</span>" +
      '<span class="eb-meta">' + examShortDate(next.date) + " · " + formatTime(next.start) + (next.venue ? " · " + escapeHTML(next.venue) : "") +
      " · " + left + " paper" + (left === 1 ? "" : "s") + " left</span></span>" +
      countdownHTML(writing ? examEndTime(next) : examStartTime(next));
  }
  ["homeExamCountdown", "dashExamCountdown"].forEach(function (id) {
    $(id).hidden = !next;
    $(id).innerHTML = html;
  });
  tickCountdowns();
}

function deleteExam(id) {
  if (!confirm("Delete this exam from your exam timetable?")) return;
  data.exams = data.exams.filter(function (e) { return e.id !== id; });
  if (editingExamId === id) stopEditExam();
  saveData();
  renderAll();
  toast("Exam deleted");
}

// Show the panel for one option: "upload", "paste" or "add"
function showExamOption(which) {
  document.querySelectorAll(".ex-option").forEach(function (b) { b.classList.toggle("active", b.dataset.ex === which); });
  $("exUploadPanel").hidden = which !== "upload";
  $("exPastePanel").hidden = which !== "paste";
  $("examForm").hidden = which !== "add";
}

function startEditExam(id) {
  const e = data.exams.find(function (x) { return x.id === id; });
  editingExamId = id;
  showExamOption("add");
  $("examUnit").value = e.unit;
  $("examDate").value = e.date || "";
  $("examStart").value = e.start || "";
  $("examEnd").value = e.end || "";
  $("examVenue").value = e.venue || "";
  $("examFormTitle").textContent = "Edit " + e.unit + " exam";
  $("examSubmit").textContent = "Save changes";
  $("examCancel").hidden = false;
  $("examForm").scrollIntoView({ behavior: "smooth", block: "center" });
}

function stopEditExam() {
  editingExamId = null;
  $("examForm").reset();
  $("examFormTitle").textContent = "Add an exam";
  $("examSubmit").textContent = "Add exam";
  $("examCancel").hidden = true;
}

// ---------- Download, print and calendar ----------

function downloadFile(name, type, content) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: type }));
  link.download = name;
  link.click();
}

function examCSV() {
  const q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
  const lines = [["Date", "Day", "Start", "End", "Unit code", "Unit name", "Venue"].map(q).join(",")];
  sortedExams().forEach(function (e) {
    const day = e.date ? new Date(e.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "long" }) : "";
    lines.push([e.date, day, e.start, e.end, e.unit, unitName(e.unit), e.venue].map(q).join(","));
  });
  return "\ufeff" + lines.join("\r\n");
}

// A calendar file (.ics). Opening it adds every exam and revision session to your phone's
// calendar, with alarms. Those alarms work even when this app is closed.
function examCalendar() {
  const esc = function (t) { return String(t || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); };
  const when = function (date, time) { return date.replace(/-/g, "") + "T" + time.replace(":", "") + "00"; };
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Study Tracker//Exams//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:My exams"];
  function alarm(trigger, text) { lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:" + trigger, "DESCRIPTION:" + esc(text), "END:VALARM"); }
  data.exams.filter(examComplete).forEach(function (e) {
    lines.push("BEGIN:VEVENT", "UID:exam-" + e.id + "@study-tracker", "DTSTAMP:" + stamp,
      "DTSTART:" + when(e.date, e.start), "DTEND:" + when(e.date, e.end),
      "SUMMARY:" + esc("📝 EXAM: " + e.unit + " " + (unitName(e.unit) || "")), "LOCATION:" + esc(e.venue));
    alarm("-P1D", e.unit + " exam tomorrow");
    alarm("-PT1H", e.unit + " exam in 1 hour");
    lines.push("END:VEVENT");
  });
  data.revision.filter(function (r) { return !r.done && r.date >= todayString(); }).forEach(function (r) {
    lines.push("BEGIN:VEVENT", "UID:revision-" + r.id + "@study-tracker", "DTSTAMP:" + stamp,
      "DTSTART:" + when(r.date, r.start), "DTEND:" + when(r.date, r.end),
      "SUMMARY:" + esc("📖 Revise " + r.unit + " " + (unitName(r.unit) || "")));
    alarm("-PT10M", "Revision: " + r.unit);
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// A clean page with just your exams, ready to print or save as PDF
function printExams() {
  const exams = sortedExams();
  if (!exams.length) { toast("No exams to print yet"); return; }
  let rows = "";
  exams.forEach(function (e) {
    rows += "<tr><td>" + (e.date ? longDate(e.date) : "–") + "</td><td>" + (e.start ? formatTime(e.start) + " – " + formatTime(e.end) : "–") +
      "</td><td><b>" + escapeHTML(e.unit) + "</b></td><td>" + escapeHTML(unitName(e.unit) || "") + "</td><td>" + escapeHTML(e.venue || "–") + "</td></tr>";
  });
  const page = window.open("", "_blank");
  if (!page) { alert("Your browser blocked the print window. Use ⬇️ Download instead."); return; }
  page.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>My exam timetable</title><style>' +
    "body{font-family:system-ui,Arial,sans-serif;margin:32px;color:#1f2a1c}h1{color:#1f6b14;margin:0 0 4px}p{color:#5f6a58;margin:0 0 20px}" +
    "table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px;border-bottom:1px solid #ccc}th{font-size:13px;color:#5f6a58}" +
    "</style></head><body><h1>My exam timetable</h1><p>" + data.units.length + " units · made with Study Tracker</p>" +
    "<table><thead><tr><th>Date</th><th>Time</th><th>Code</th><th>Unit</th><th>Venue</th></tr></thead><tbody>" + rows + "</tbody></table></body></html>");
  page.document.close();
  page.focus();
  page.print();
}

// ---------- Revision plan ----------

function minutesToTime(mins) { return pad2(Math.floor(mins / 60)) + ":" + pad2(mins % 60); }

// The first free time on a day for a revision session, or null if the day is full
function freeRevisionSlot(day, opts) {
  const busy = data.revision.filter(function (r) { return r.date === day; })
    .concat(data.exams.filter(function (e) { return e.date === day && examComplete(e); }));
  const sessionsThatDay = data.revision.filter(function (r) { return r.date === day; }).length;
  if (sessionsThatDay >= opts.perDay) return null;
  const nowMins = day === todayString() ? new Date().getHours() * 60 + new Date().getMinutes() : -1;
  for (let i = 0; i < 8; i++) {
    const start = minutesOfDay(opts.time) + i * (opts.length + 30);   // 30 minute break between sessions
    const end = start + opts.length;
    if (end > 22 * 60) return null;                                      // nothing after 10 PM
    if (start <= nowMins) continue;                                      // already passed today
    const clash = busy.some(function (b) { return start < minutesOfDay(b.end) && minutesOfDay(b.start) < end; });
    if (!clash) return { start: minutesToTime(start), end: minutesToTime(end) };
  }
  return null;
}

// Make the plan: for each exam (earliest first), walk back from the day before it and
// put one session per day until the unit has enough sessions.
function makeExamRevisionPlan(opts) {
  const exams = sortedExams().filter(function (e) { return examComplete(e) && examStartTime(e) > new Date() && e.date > opts.from; });
  if (exams.length === 0) { alert("There are no upcoming exams after " + examShortDate(opts.from) + " to plan for."); return; }
  const autoLeft = data.revision.filter(function (r) { return r.auto && !r.done; }).length;
  if (autoLeft && !confirm("Make a new plan? Your " + autoLeft + " planned sessions that are not ticked will be replaced. Sessions you added yourself stay.")) return;
  data.revision = data.revision.filter(function (r) { return r.done || !r.auto; });   // keep ticked and your own

  const short = [];
  let made = 0;
  exams.forEach(function (exam) {
    const have = data.revision.filter(function (r) { return r.unit === exam.unit && r.date >= opts.from && r.date < exam.date; }).length;
    let need = opts.perUnit - have;
    for (let day = addDays(exam.date, -1); need > 0 && day >= opts.from; day = addDays(day, -1)) {
      if (data.revision.some(function (r) { return r.date === day && r.unit === exam.unit; })) continue;   // one per unit per day
      const slot = freeRevisionSlot(day, opts);
      if (!slot) continue;
      data.revision.push({ id: makeId(), unit: exam.unit, date: day, start: slot.start, end: slot.end, done: false, auto: true });
      need--;
      made++;
    }
    if (need > 0) short.push(exam.unit + " (" + need + " missing)");
  });
  saveData();
  renderAll();
  toast("Revision plan ready: " + made + " sessions ✓");
  if (short.length) alert("Not enough free days for: " + short.join(", ") + ".\nStart earlier, or allow more sessions a day.");
}

// The exam a revision session is for
function examForUnit(code) {
  return sortedExams().find(function (e) { return e.unit === code && examComplete(e) && examEndTime(e) > new Date(); });
}

function renderRevision() {
  // the unit list in "Add a session yourself": units with exams first
  const select = $("revUnit");
  const previous = select.value;
  const withExam = data.units.filter(function (u) { return data.exams.some(function (e) { return e.unit === u.code; }); });
  const others = data.units.filter(function (u) { return withExam.indexOf(u) === -1; });
  select.innerHTML = withExam.concat(others).map(function (u) {
    return '<option value="' + escapeHTML(u.code) + '">' + escapeHTML(u.code + (u.name ? " – " + u.name : "")) + "</option>";
  }).join("");
  if (previous) select.value = previous;

  const showPast = $("revShowPast").checked;
  const today = todayString();
  const list = data.revision.filter(function (r) { return showPast || r.date >= today || !r.done && r.date >= addDays(today, -1); })
    .sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
  if (list.length === 0) {
    $("revList").innerHTML = '<li class="empty">' + (data.revision.length ? "No upcoming sessions." : "No revision sessions yet. Press ✨ Make my revision plan.") + "</li>";
    return;
  }
  let html = "", lastDate = "";
  list.forEach(function (r) {
    if (r.date !== lastDate) {
      html += '<li class="rev-day">' + (r.date === today ? "Today · " : r.date === addDays(today, 1) ? "Tomorrow · " : "") + longDate(r.date) + "</li>";
      lastDate = r.date;
    }
    const exam = examForUnit(r.unit);
    const examText = exam ? "Exam " + (exam.date === r.date ? "today" : examShortDate(exam.date)) + " at " + formatTime(exam.start) : "";
    html += '<li class="' + (r.done ? "done" : "") + (r.date < today ? " past" : "") + '">' +
      '<input type="checkbox" ' + (r.done ? "checked" : "") + ' onchange="toggleRevision(\'' + r.id + '\')" aria-label="Done">' +
      '<div class="grow"><span class="title"><strong>' + escapeHTML(r.unit) + "</strong> " + escapeHTML(unitName(r.unit) || "") + "</span>" +
      '<div class="meta">' + formatTime(r.start) + " – " + formatTime(r.end) + (examText ? " · " + examText : "") + (r.auto ? "" : " · added by you") + "</div></div>" +
      '<button class="icon-btn" title="Delete" onclick="deleteRevision(\'' + r.id + '\')">✕</button></li>';
  });
  $("revList").innerHTML = html;
}

// Ticking a session adds its time to your study sessions (Dashboard hours); unticking removes it
function toggleRevision(id) {
  const r = data.revision.find(function (x) { return x.id === id; });
  r.done = !r.done;
  if (r.done) {
    const unit = findUnitByCode(r.unit);
    const session = { id: makeId(), unitId: unit ? unit.id : "", minutes: minutesOfDay(r.end) - minutesOfDay(r.start), date: r.date > todayString() ? todayString() : r.date };
    data.sessions.push(session);
    r.sessionId = session.id;
    toast("Revision done: " + r.unit + " 💪");
    confetti();
  } else if (r.sessionId) {
    data.sessions = data.sessions.filter(function (s) { return s.id !== r.sessionId; });
    r.sessionId = null;
  }
  saveData();
  renderAll();
}

function deleteRevision(id) {
  const r = data.revision.find(function (x) { return x.id === id; });
  if (r && r.sessionId) data.sessions = data.sessions.filter(function (s) { return s.id !== r.sessionId; });
  data.revision = data.revision.filter(function (x) { return x.id !== id; });
  saveData();
  renderAll();
}

// ---------- Buttons and forms ----------

function setupExams() {
  document.querySelectorAll(".ex-option").forEach(function (button) {
    button.addEventListener("click", function () {
      if (button.dataset.ex !== "add") stopEditExam();
      showExamOption(button.dataset.ex);
    });
  });

  // Upload a file
  $("examFile").addEventListener("change", async function () {
    const file = this.files[0];
    if (!file) return;
    $("examPreview").innerHTML = '<div class="card"><p class="hint">Reading ' + escapeHTML(file.name) + " and looking for your units…</p></div>";
    try {
      showExamPreview(await readExamFile(file), file.name);
    } catch (error) {
      $("examPreview").innerHTML = '<div class="card"><p class="tt-warn">Couldn\'t read this file (' + escapeHTML(error.message) + '). Try "Paste the text" instead.</p></div>';
    }
    this.value = "";   // so the same file can be chosen again
  });

  // Paste the text
  $("examPasteGo").addEventListener("click", function () {
    const text = $("examPaste").value;
    if (!text.trim()) { toast("Paste the timetable first"); return; }
    examFromPdf = false;
    showExamPreview(textToRows(text, false), "the pasted text");
  });

  // Add or edit one exam
  $("examForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const details = {
      unit: ensureUnit($("examUnit").value, "").code,
      date: $("examDate").value,
      start: $("examStart").value,
      end: $("examEnd").value,
      venue: $("examVenue").value.trim()
    };
    if (details.end <= details.start) { alert("The end time must be after the start time."); return; }
    if (editingExamId) {
      Object.assign(data.exams.find(function (e) { return e.id === editingExamId; }), details);
      toast("Exam updated ✓");
    } else {
      details.id = makeId();
      data.exams.push(details);
      toast("Exam added ✓");
    }
    saveData();
    stopEditExam();
    renderAll();
  });
  $("examCancel").addEventListener("click", stopEditExam);

  // Download, print, calendar, clear
  $("examCsv").addEventListener("click", function () {
    if (!data.exams.length) { toast("No exams to download yet"); return; }
    downloadFile("my-exam-timetable.csv", "text/csv", examCSV());
  });
  $("examPrint").addEventListener("click", printExams);
  $("examCalendar").addEventListener("click", function () {
    if (!data.exams.some(examComplete)) { toast("Add your exams first"); return; }
    downloadFile("my-exams.ics", "text/calendar", examCalendar());
    toast("Open the downloaded file to add your exams to your calendar 📅");
  });
  $("examClear").addEventListener("click", function () {
    if (!data.exams.length) return;
    if (!confirm("Delete all " + data.exams.length + " exams and your revision plan?")) return;
    data.exams = [];
    data.revision = data.revision.filter(function (r) { return r.done; });
    saveData();
    renderAll();
  });

  // Countdown notification on / off. Turning it on shows one straight away.
  showCountdownToggle();
  $("examCountdownToggle").addEventListener("change", function () {
    try { localStorage.setItem(EXAM_COUNTDOWN_KEY, this.checked ? "on" : "off"); } catch (error) {}
    showCountdownToggle();
    if (!this.checked) { toast("Countdown notifications off"); return; }
    const notice = countdownNotice(sortedExams().filter(examComplete), new Date());
    if (!remindersOn()) toast("Turn on 🔔 reminders on the Home page to get it on your phone");
    else if (notice) { sendNotification(notice.title, notice.body, { tag: "exam-countdown" }); }
  });

  // Revision plan
  $("planFrom").value = todayString();
  $("revDate").value = todayString();
  $("planForm").addEventListener("submit", function (event) {
    event.preventDefault();
    makeExamRevisionPlan({
      from: $("planFrom").value,
      time: $("planTime").value,
      length: Number($("planLength").value),
      perUnit: Number($("planPerUnit").value),
      perDay: Number($("exPlanPerDay").value)
    });
  });
  $("revForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const start = $("revStart").value, end = $("revEnd").value;
    if (end <= start) { alert("The end time must be after the start time."); return; }
    data.revision.push({ id: makeId(), unit: $("revUnit").value, date: $("revDate").value, start: start, end: end, done: false, auto: false });
    saveData();
    renderAll();
    toast("Revision session added ✓");
  });
  $("revShowPast").addEventListener("change", renderRevision);
  $("revClear").addEventListener("click", function () {
    const left = data.revision.filter(function (r) { return !r.done; }).length;
    if (!left || !confirm("Delete the " + left + " revision sessions you haven't ticked?")) return;
    data.revision = data.revision.filter(function (r) { return r.done; });
    saveData();
    renderAll();
  });
}

// The exam reminder messages in the voice the user picked (bro / sis / boss); bro's if that voice has none
function examLines(kind) {
  const set = typeof myMessages === "function" ? myMessages() : broMessages;
  return (set && set[kind]) || broMessages[kind];
}

// ---------- Countdown notification (NEW) ----------
const EXAM_COUNTDOWN_KEY = "studyTrackerExamCountdown";   // "off" when you switch it off

function examCountdownOn() {
  try { return localStorage.getItem(EXAM_COUNTDOWN_KEY) !== "off"; } catch (error) { return true; }
}

// The words of the countdown notification for the next exam (null if all exams are done)
function countdownNotice(exams, now) {
  const next = exams.find(function (e) { return examEndTime(e) > now; });
  if (!next) return null;
  const left = exams.filter(function (e) { return examEndTime(e) > now; }).length;
  const writing = examStartTime(next) <= now;
  const mins = Math.max(1, Math.round(((writing ? examEndTime(next) : examStartTime(next)) - now) / 60000));
  const dayNumber = Math.floor(Date.now() / 86400000);   // the same cheer line all day
  return {
    title: writing ? "✍️ " + next.unit + " · " + countdown(mins) + " left" : "⏳ " + countdown(mins) + " to " + next.unit,
    body: examShortDate(next.date) + " · " + formatTime(next.start) + (next.venue ? " · " + next.venue : "") + " · " +
      left + " paper" + (left === 1 ? "" : "s") + " left\n" + examLines("countdown")[dayNumber % examLines("countdown").length]
  };
}

// Update the countdown notification if it is still on the phone (if you swiped it away, leave it)
async function refreshCountdownNotice(notice) {
  try {
    const registration = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (!registration || !registration.getNotifications) return;
    const shown = await registration.getNotifications({ tag: "exam-countdown" });
    if (!shown.length || shown[0].title === notice.title) return;
    await registration.showNotification(notice.title, {
      body: notice.body, tag: "exam-countdown", silent: true, renotify: false,
      icon: "images/icon-192.png", badge: "images/icon-192.png"
    });
  } catch (error) {}
}

function showCountdownToggle() {
  $("examCountdownToggle").checked = examCountdownOn();
  $("examCountdownHint").textContent = examCountdownOn() && !remindersOn() ? "(turn on 🔔 reminders on the Home page too)" : "";
}

// ---------- Exam reminders (called every minute by checkReminders) ----------
function checkExamReminders(now) {
  const exams = sortedExams().filter(examComplete);
  const hour = now.getHours();
  // While you are writing an exam the phone must NOT buzz: reminders wait until the paper ends
  // (only quiet updates of the countdown notification happen)
  const writingNow = exams.some(function (e) { return examStartTime(e) <= now && examEndTime(e) > now; });

  // a) a week and 3 days before the FIRST exam: "exams start in 7 days"
  const first = exams[0];
  if (first && hour >= 7) {
    const days = daysUntil(first.date);
    const key = "examsStart:" + days + ":" + first.date;
    if ((days === 7 || days === 3) && !writingNow && !alreadySent(key)) {
      markSent(key);
      sendNotification("📅 Exams start in " + days + " days",
        fillIn(pick(examLines("examsStart")), { days: days, count: exams.length }) +
        "\nFirst paper: " + first.unit + " · " + longDate(first.date) + " at " + formatTime(first.start) + (first.venue ? " · " + first.venue : ""));
    }
  }

  exams.forEach(function (e) {
    const minsLeft = Math.round((examStartTime(e) - now) / 60000);
    if (minsLeft <= 0) return;
    const days = daysUntil(e.date);
    const values = { unit: e.unit, time: formatTime(e.start), room: e.venue || "the venue", mins: minsLeft };
    let key = null, title, list;
    if (minsLeft <= 60) { key = "exam:" + e.id + ":hour"; title = "⏰ " + e.unit + " exam in " + minsLeft + " min"; list = examLines("examHour"); }
    else if (days === 0 && hour >= 6) { key = "exam:" + e.id + ":today"; title = "📝 " + e.unit + " exam TODAY · " + formatTime(e.start); list = examLines("examToday"); }
    else if (days === 1 && hour >= 7) { key = "exam:" + e.id + ":tomorrow"; title = "📝 " + e.unit + " exam tomorrow · " + formatTime(e.start); list = examLines("examTomorrow"); }
    if (!key || writingNow || alreadySent(key)) return;
    markSent(key);
    sendNotification(title, fillIn(pick(list), values) + (e.venue ? "\n📍 " + e.venue : "") +
      (minsLeft > 60 ? "\n⏳ " + countdown(minsLeft) + " to go" : ""));
  });

  // c) NEW: the countdown notification, once each morning from 2 weeks before exams until the last paper
  if (examCountdownOn() && exams.length && daysUntil(exams[0].date) <= 14) {
    const notice = countdownNotice(exams, now);
    if (notice) {
      const dayKey = "examCountdown:" + todayString();
      if (!alreadySent(dayKey) && hour >= 7 && !writingNow) {
        markSent(dayKey);
        sendNotification(notice.title, notice.body, { tag: "exam-countdown" });
      } else if (alreadySent(dayKey)) {
        refreshCountdownNotice(notice);   // keep the time in it correct, quietly
      }
    }
  }

  // b) 10 minutes before each revision session
  data.revision.forEach(function (r) {
    if (r.done || r.date !== todayString()) return;
    const minsLeft = minutesOfDay(r.start) - (hour * 60 + now.getMinutes());
    if (minsLeft <= 0 || minsLeft > 10 || writingNow) return;
    const key = "revision:" + r.id;
    if (alreadySent(key)) return;
    markSent(key);
    const exam = examForUnit(r.unit);
    sendNotification("📖 Revision: " + r.unit + " at " + formatTime(r.start),
      fillIn(pick(examLines("revisionNow")), { unit: r.unit, time: formatTime(r.start), mins: minsLeft }) +
      (exam ? "\nExam: " + examShortDate(exam.date) + " at " + formatTime(exam.start) : ""));
  });
}


/* ---------------------------------------------------------
   16. START THE APP
   renderAll() redraws every part of the page from "data".
   We call it whenever something changes.
   --------------------------------------------------------- */
function renderAll() {
  fillUnitDropdowns();
  renderUnits();
  renderTasks();
  renderSessions();
  renderGrades();
  renderTimetable();
  renderTodayClasses();
  renderDashboard();
  renderHome();
  renderNotes();
  renderExtras();   // countdown, attendance, goals, exams (section 20)
  renderExamTimetable();
  renderExamBanners();
}

// Redraw the timetable every minute so "Now" and faded classes stay correct
setInterval(function () {
  renderTimetable();
  renderTodayClasses();
  renderExamTimetable();      // keeps the exam list up to date
  renderExamBanners();
}, 60 * 1000);
setInterval(function () { tickCountdowns(true); }, 1000);   // the exam countdowns tick every second

migrateOldVersion();   // moves data from the old one-person version into an account (runs once)
setupNavigation();
setupUnitForm();
setupTaskForm();
setupTimer();
setupBackup();
setupTimetableForm();
setupChat();
setupTheme();
setupStatCards();
setupLogout();
setupHome();
setupInstall();
setupReminders();
setupNotes();
setupExams();
$("taskDue").value = todayString();
renderAll();
setupProfile();
setupLogin();   // shows the welcome screen (or goes straight in if already logged in)


/* ---------------------------------------------------------
   17. FINGERPRINT LOGIN
   Uses "WebAuthn", the same system banking apps and Google
   use for fingerprint / face login. Your phone (or laptop,
   with Windows Hello) checks your finger. The app NEVER sees
   your fingerprint: it only gets told "yes, it's the owner".

   - Turn it on once from the Home page (after logging in).
   - Next time, the welcome screen asks for your finger right
     away. Touch the sensor -> the password box fills in ->
     you go straight into the app.
   - Typing your password still works too.
   --------------------------------------------------------- */
const FINGER_KEY = "studyTrackerFingerprint";   // + ":username" = the ID of that user's fingerprint "key" on this device

function getFingerId(user) {
  try { return localStorage.getItem(FINGER_KEY + ":" + user); } catch (error) { return null; }
}

// Does this phone / laptop have a fingerprint reader (or face / Windows Hello)?
async function fingerprintAvailable() {
  if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return false;
  try { return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (error) { return false; }
}

// Small helpers: random bytes, and turning bytes into text (so they fit in localStorage) and back
function randomBytes(count) { return crypto.getRandomValues(new Uint8Array(count)); }
function bytesToText(buffer) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buffer))); }
function textToBytes(text) { return Uint8Array.from(atob(text), function (c) { return c.charCodeAt(0); }); }

// Turn ON (for the logged-in user): the phone asks you to touch the sensor,
// and makes a key that only your finger unlocks
async function turnOnFingerprint() {
  const account = currentAccount();
  if (!account) return;
  try {
    const key = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: { name: "Study Tracker" },
        user: { id: randomBytes(16), name: account.user, displayName: account.name || account.user },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60000
      }
    });
    localStorage.setItem(FINGER_KEY + ":" + account.user, bytesToText(key.rawId));
    showFingerState();
    confetti();
    toast("Fingerprint login is ON 👆 Next time, just touch the sensor!");
  } catch (error) {
    toast(error.name === "NotAllowedError" ? "Fingerprint setup cancelled" : "Couldn't set up fingerprint 😢");
    console.log("Fingerprint setup:", error);
  }
}

function turnOffFingerprint() {
  try { localStorage.removeItem(FINGER_KEY + ":" + currentUser); } catch (error) {}
  showFingerState();
  toast("Fingerprint login is off. Use your password to log in.");
}

// Log in: the phone asks for your finger. If it matches -> fill the password box -> open the app
let fingerBusy = false;
async function loginWithFingerprint() {
  const account = findAccount($("loginUser").value);
  const id = account && getFingerId(account.user);
  if (!id || fingerBusy) return;
  fingerBusy = true;
  $("fingerBtn").classList.add("scanning");
  $("fingerText").textContent = "Touch the fingerprint sensor…";
  $("loginError").textContent = "";
  try {
    await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: "public-key", id: textToBytes(id), transports: ["internal"] }],
        userVerification: "required",
        timeout: 60000
      }
    });
    // Success! Fill the password box with dots (your real password is never stored), then go in
    $("fingerBtn").classList.remove("scanning");
    $("fingerBtn").classList.add("success");
    $("fingerIcon").textContent = "✅";
    $("fingerText").textContent = "Fingerprint OK!";
    $("loginPass").type = "password";
    $("loginPass").value = "••••••••••";
    setTimeout(function () {
      startSession(account.user);
      enterApp("Welcome back, " + (account.name || account.user).split(" ")[0] + "! 👆");
      afterEnter();
    }, 500);
  } catch (error) {
    $("fingerBtn").classList.remove("scanning");
    $("fingerText").textContent = "Log in with fingerprint";
    if (error.name === "NotAllowedError") {
      $("loginError").textContent = "Fingerprint cancelled. Tap 👆 to try again, or type your password.";
    } else {
      $("loginError").textContent = "Fingerprint isn't available on this device right now. Please type your password.";
    }
    console.log("Fingerprint login:", error);
  }
  fingerBusy = false;
}

// Show the right buttons on the Home page (for the logged-in user)
async function showFingerState() {
  if (!currentUser) return;
  const available = await fingerprintAvailable();
  const on = getFingerId(currentUser) !== null;
  $("fingerOn").hidden = !available || on;
  $("fingerStatus").hidden = !on;
}

// On the welcome screen: show the 👆 button if the username in the box has fingerprint login.
// autoStart = true asks for the finger straight away.
async function showFingerButton(autoStart) {
  const account = findAccount($("loginUser").value);
  const ready = account && getFingerId(account.user) && await fingerprintAvailable();
  $("fingerBox").hidden = !ready;
  // Ask for the finger straight away only on phones / tablets. On a computer, Windows Hello
  // opens a box that covers the app (and says "biometric unavailable" if the reader isn't ready),
  // so there you tap the 👆 button when you want it.
  const phone = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  if (ready && autoStart && phone) setTimeout(loginWithFingerprint, 400);   // some phones need a tap first; then the 👆 button is there
}

function setupFingerprint() {
  $("fingerOn").addEventListener("click", turnOnFingerprint);
  $("fingerOff").addEventListener("click", turnOffFingerprint);
  $("fingerBtn").addEventListener("click", loginWithFingerprint);
  showFingerState();
  if (!$("loginScreen").hidden && !$("loginBox").hidden) showFingerButton(true);
}

setupFingerprint();


/* ---------------------------------------------------------
   18. UPLOAD A TIMETABLE (the app reads it for you)
   - PDF: the text is read with PDF.js (the same library the
     Notes reader uses).
   - Photo / screenshot: the text is read with Tesseract.js
     (free "OCR" = it recognises letters in pictures).
   Then the app looks for:
     days (MON, Tuesday...), times (7, 8, 9... or 9am-12pm),
     unit codes (CCS 121, CIR103A, or just 115) and venues (TB2).
   It understands two kinds of timetables:
     1. GRID: days down the side, hours across the top
        (like the Maseno department timetable)
     2. LIST: lines like "Monday CCS 115 (TB2) 9am-12pm"
   You always check the result before it is saved.
   --------------------------------------------------------- */
const TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
let importTarget = "app";      // "app" = the Timetable page, "signup" = step 4 of sign up
let importResult = null;       // what the reader found: { groups: { "CCS 1": [classes] }, ... }
var importNames = {};          // full unit names that came with a shared timetable: { "CCS 121": "Introduction to Programming" }

// --- Small "readers" for pieces of text ---

// "MON", "Tue", "WEDNESDAY", even typos like "Wensday" -> "Monday", "Tuesday", "Wednesday"
function readDay(text) {
  const m = String(text).toLowerCase().match(/\b(mon|monday|tue|tues|tuesday|wed|weds|wednesday|wensday|wenesday|wednsday|thu|thur|thurs|thursday|thrusday|fri|friday|sat|saturday|sun|sunday)\b/);
  if (!m) return null;
  const start = m[1].replace("wen", "wed").replace("thr", "thu").slice(0, 3);
  return { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" }[start];
}

// A time-slot heading like "7", "08", "7:00", "7.00am", "0700-0800", "8-9" -> { h, m, ap, endH, endM, endAp }
// (3-digit numbers like "121" are unit codes, not times, so they are ignored)
function readHourHeading(text) {
  const t = String(text).trim().toLowerCase().replace(/\s+/g, "");
  const part = "(\\d{1,2}(?:[:.]\\d{2})?|\\d{4})(am|pm)?";
  const m = t.match(new RegExp("^" + part + "(?:[-–]" + part + ")?$"));
  if (!m) return null;
  const split = function (str) {
    if (/^\d{4}$/.test(str)) return [Number(str.slice(0, 2)), Number(str.slice(2))];
    const bits = str.split(/[:.]/);
    return [Number(bits[0]), Number(bits[1] || 0)];
  };
  const a = split(m[1]);
  const b = m[3] ? split(m[3]) : null;
  if (a[0] > 23 || a[1] > 59 || (b && (b[0] > 23 || b[1] > 59))) return null;
  return { h: a[0], m: a[1], ap: m[2] || null, endH: b ? b[0] : null, endM: b ? b[1] : 0, endAp: m[4] || null };
}

// Turn an hour like 3 (no am/pm) into 24-hour time. University classes run about 7am - 9pm,
// so 1 to 6 means afternoon / evening.
function to24(h, ap) {
  if (ap === "pm" && h < 12) return h + 12;
  if (ap === "am" && h === 12) return 0;
  if (!ap && h >= 1 && h <= 6) return h + 12;
  return h;
}
function hhmm(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
}

// Find a unit code in some text: "CCS 121", "CIR103A", "117 A", "MAS-103" -> { letters, digits, suffix, raw }
function readUnitCode(text, allowNumberOnly) {
  const t = String(text).toUpperCase();
  let m = t.match(/\b([A-Z]{2,4})\s?-?(\d{3,4})\s?([A-Z])?(?![A-Z0-9])/);
  if (m) return { letters: m[1], digits: m[2], suffix: m[3] || "", raw: m[0].trim() };
  if (allowNumberOnly) {
    m = t.match(/(?:^|[\s(])(\d{3})\s?([A-Z])?(?![A-Z0-9])/);
    if (m) return { letters: "", digits: m[1], suffix: m[2] || "", raw: m[0].trim() };
  }
  return null;
}

// The venue is usually in brackets: "115 (LAB 3,4)" -> "LAB 3,4". Also works if the ")" is missing.
function readVenue(text, codeRaw) {
  const t = String(text).replace(/\s+/g, " ").trim();
  const inBrackets = t.match(/\(([^)]*)\)?/);
  if (inBrackets && !/\d\s*(am|pm)|\d[:.]\d\d/i.test(inBrackets[1])) return inBrackets[1].trim();
  const known = t.match(/\b(online|virtual|zoom|(?:lab|lt|tb|nl|hall|room|rm|lh|cr)\s*[-\s]?\d+[\w,&\s]*)/i);
  if (known) return known[1].trim().toUpperCase().replace(/^ONLINE$/, "Online");
  const rest = t.replace(codeRaw || "", "").replace(/[()]/g, "").trim();
  return rest.length > 0 && rest.length <= 15 ? rest : "";
}

// Turn a unit code that was found into one of the user's units if possible:
// "115" + their unit "CCS 115" -> "CCS 115";  "CIR103A" -> "CIR 103"
function matchToUnits(found, units, groupLetters) {
  const same = units.find(function (u) {
    const m = u.code.toUpperCase().match(/([A-Z]+)\s*-?(\d+)/);
    return m && m[2] === found.digits && (!found.letters || m[1] === found.letters);
  });
  if (same) return { code: same.code, known: true };
  const letters = found.letters || groupLetters || "";
  return { code: (letters ? letters + " " : "") + found.digits, known: false };
}

// --- Turning a file into pieces of text with their positions on the page ---

// PDF: every piece of text with x / y (y counted from the top)
async function readPdfPieces(file) {
  const pdfjsLib = await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    pages.push(content.items.filter(function (i) { return i.str && i.str.trim(); }).map(function (i) {
      const h = Math.hypot(i.transform[2], i.transform[3]) || i.height || 8;
      return { text: i.str.trim(), x: i.transform[4], y: viewport.height - i.transform[5] - h * 0.35, w: i.width || h * i.str.length * 0.5, h: h };
    }));
  }
  return pages;
}

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = TESSERACT_URL;
    script.onload = function () { resolve(window.Tesseract); };
    script.onerror = function () { reject(new Error("no internet to load the picture reader")); };
    document.head.appendChild(script);
  });
}

// Make a photo easier to read: bigger, black & white, and without the table lines
// (lines touching the numbers confuse the reader: "7" next to a line can look like "J")
async function cleanPicture(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(2, 4000 / Math.max(img.width, img.height));   // about 2x bigger, but not huge
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const g = canvas.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  const W = canvas.width, H = canvas.height;
  const pic = g.getImageData(0, 0, W, H);
  const px = pic.data;

  // 1. grey levels, then pick the best black/white cut-off ("Otsu's method")
  const grey = new Uint8Array(W * H);
  const histogram = new Array(256).fill(0);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = Math.round(px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11);
    histogram[grey[i]]++;
  }
  let sum = 0; for (let v = 0; v < 256; v++) sum += v * histogram[v];
  let sumB = 0, countB = 0, bestCut = 128, bestScore = 0;
  for (let v = 0; v < 256; v++) {
    countB += histogram[v]; if (!countB) continue;
    const countF = grey.length - countB; if (!countF) break;
    sumB += v * histogram[v];
    const between = countB * countF * Math.pow(sumB / countB - (sum - sumB) / countF, 2);
    if (between > bestScore) { bestScore = between; bestCut = v; }
  }
  const dark = new Uint8Array(W * H);
  for (let i = 0; i < grey.length; i++) dark[i] = grey[i] < bestCut ? 1 : 0;

  // 2. wipe long straight lines (the table borders)
  const longDown = Math.max(40 * scale, H * 0.03), longAcross = Math.max(60 * scale, W * 0.04);
  for (let x = 0; x < W; x++) {
    let run = 0;
    for (let y = 0; y <= H; y++) {
      if (y < H && dark[y * W + x]) run++;
      else { if (run > longDown) for (let k = y - run; k < y; k++) dark[k * W + x] = 2; run = 0; }
    }
  }
  for (let y = 0; y < H; y++) {
    let run = 0;
    for (let x = 0; x <= W; x++) {
      if (x < W && dark[y * W + x] === 1) run++;
      else { if (run > longAcross) for (let k = x - run; k < x; k++) dark[y * W + k] = 2; run = 0; }
    }
  }
  for (let i = 0; i < dark.length; i++) {
    const v = dark[i] === 1 ? 0 : 255;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
  }
  g.putImageData(pic, 0, 0);
  return canvas;
}

// Photo / screenshot: recognise the words and where they are
async function readImagePieces(file, showStatus) {
  const Tesseract = await loadTesseract();
  showStatus("Cleaning up the picture…");
  const picture = await cleanPicture(file);
  const worker = await Tesseract.createWorker("eng", 1, {
    logger: function (m) {
      if (m.status === "recognizing text") showStatus("Reading the picture… " + Math.round(m.progress * 100) + "%");
      else if (m.status) showStatus("Getting the picture reader ready (the first time can take a minute)…");
    }
  });
  await worker.setParameters({ tessedit_pageseg_mode: "6" });   // "6" = one block of text, best for tables
  const result = await worker.recognize(picture);
  await worker.terminate();
  return [result.data.words.filter(function (w) { return w.text.trim() && w.confidence > 30; }).map(function (w) {
    return { text: w.text.trim(), x: w.bbox.x0, y: (w.bbox.y0 + w.bbox.y1) / 2, w: w.bbox.x1 - w.bbox.x0, h: w.bbox.y1 - w.bbox.y0 };
  })];
}

// Put pieces that are on the same line together (sorted left to right)
function groupIntoLines(pieces) {
  const sorted = pieces.slice().sort(function (a, b) { return a.y - b.y; });
  const lines = [];
  sorted.forEach(function (p) {
    const line = lines.find(function (l) { return Math.abs(l.y - p.y) < Math.max(3, p.h * 0.45); });
    if (line) line.pieces.push(p); else lines.push({ y: p.y, pieces: [p] });
  });
  lines.forEach(function (l) { l.pieces.sort(function (a, b) { return a.x - b.x; }); });
  return lines;
}

// Join pieces that touch (small gap) into "chunks": "CCS" + "1" -> "CCS 1"
function chunksOf(line) {
  const chunks = [];
  line.pieces.forEach(function (p) {
    const last = chunks[chunks.length - 1];
    if (last && p.x - (last.x + last.w) < Math.max(p.h * 0.7, 4)) {
      last.text += " " + p.text;
      last.w = p.x + p.w - last.x;
    } else {
      chunks.push({ text: p.text, x: p.x, y: p.y, w: p.w, h: p.h });
    }
  });
  return chunks;
}

// --- Reader 1: GRID timetables (hours across the top, days down the side) ---
function readGrid(pages, units) {
  const groups = {};                 // "CCS 1" -> list of classes
  let header = null;                 // the time slots: [{ left, right, start, end }]
  let gridLeft = 0;                  // where the grid starts (left of it are the day / group labels)
  let day = null, group = "";        // carried over from one page to the next

  pages.forEach(function (pieces) {
    const lines = groupIntoLines(pieces);

    // 1. Find the line with the hours: the line with the most "7", "8", "9"... in it (at least 4)
    let best = null;
    lines.forEach(function (l) {
      const hours = l.pieces.map(function (p) { return { p: p, t: readHourHeading(p.text) }; }).filter(function (x) { return x.t; });
      // most of the line must be times (so a row of classes is never mistaken for the hours line)
      if (hours.length >= 4 && hours.length >= l.pieces.length * 0.6 && (!best || hours.length > best.hours.length)) best = { line: l, hours: hours };
    });
    let headerY = -Infinity;
    if (best) {
      headerY = best.line.y;
      // work out 24-hour times: they go up from left to right (7, 8 ... 12, 1, 2 means 1pm, 2pm)
      let previous = -1;
      const slots = best.hours.map(function (x) {
        let start = x.t.ap ? to24(x.t.h, x.t.ap) : x.t.h;
        if (!x.t.ap && previous >= 0) { while (start <= previous && start + 12 <= 23) start += 12; }
        if (!x.t.ap && previous < 0 && start >= 1 && start <= 6) start += 12;
        previous = start;
        let end = null;
        if (x.t.endH !== null) { end = x.t.endAp ? to24(x.t.endH, x.t.endAp) : x.t.endH; while (end <= start && end + 12 <= 24) end += 12; }
        return { center: x.p.x + x.p.w / 2, x: x.p.x, start: start * 60 + x.t.m, end: end === null ? null : end * 60 + x.t.endM };
      });
      header = slots.map(function (s, i) {
        const prev = slots[i - 1], next = slots[i + 1];
        const halfLeft = prev ? (s.center - prev.center) / 2 : (next ? (next.center - s.center) / 2 : 20);
        const halfRight = next ? (next.center - s.center) / 2 : halfLeft;
        const end = s.end !== null ? s.end : (next ? next.start : s.start + (prev ? s.start - prev.start : 60));
        return { left: s.center - halfLeft, right: s.center + halfRight, start: s.start, end: end };
      });
    }
    if (!header) return;
    if (best) {
      // the grid starts a little before the first hour heading (labels like "CCS 1" sit just left of it)
      const firstGap = best.hours[1].p.x - best.hours[0].p.x;
      gridLeft = Math.max(header[0].left, best.hours[0].p.x - firstGap * 0.3);
      header[0].left = gridLeft;
    }

    // 2. Labels on the left (days and groups like "CCS 1"), and the pieces inside the grid
    const rowStarts = [];             // { y, day, group }
    const cellPieces = [];
    lines.forEach(function (l) {
      if (l.y <= headerY + 1) return;  // above / on the hours line
      chunksOf(l).forEach(function (c) {
        if (c.x + c.w / 2 < gridLeft) {
          // a label: maybe "MON", maybe "CCS 1", maybe "MON CCS 1"
          const d = readDay(c.text.split(" ")[0]);
          const rest = d ? c.text.split(" ").slice(1).join(" ") : c.text;
          let row = rowStarts.find(function (r) { return Math.abs(r.y - c.y) < c.h * 0.6; });
          if (!row) { row = { y: c.y, day: null, group: null }; rowStarts.push(row); }
          if (d) row.day = d;
          if (rest && !/^(day|group|grou|p|time)$/i.test(rest.trim()) && rest.length <= 15) row.group = (row.group ? row.group + " " : "") + rest.trim();
          else if (!d && /^\d$/.test(c.text.trim()) && row.group) row.group += " " + c.text.trim();
        }
      });
      l.pieces.forEach(function (p) {
        if (p.x + p.w / 2 >= gridLeft) cellPieces.push(p);
      });
    });
    rowStarts.sort(function (a, b) { return a.y - b.y; });
    // fill in the day / group for every row (a row without a day label has the same day as the row above)
    rowStarts.forEach(function (r) {
      if (r.day) { day = r.day; if (!r.group) group = ""; }
      else r.day = day;
      if (r.group) group = r.group; else r.group = group;
    });

    // 3. Put every piece of text in its cell (row + time slot)
    const cells = {};   // "rowIndex|slotIndex" -> text
    cellPieces.sort(function (a, b) { return a.y - b.y || a.x - b.x; }).forEach(function (p) {
      let rowIndex = -1;
      rowStarts.forEach(function (r, i) { if (r.y <= p.y + p.h * 0.6) rowIndex = i; });
      const slotIndex = header.findIndex(function (s) { const c = p.x + p.w / 2; return c >= s.left && c < s.right; });
      if (slotIndex < 0) return;
      const key = rowIndex + "|" + slotIndex;
      cells[key] = (cells[key] ? cells[key] + " " : "") + p.text;
    });

    // 4. Read each cell, and join the same unit in neighbouring hours: 115,115,115 at 9,10,11 -> 9:00-12:00
    const rowsUsed = Object.keys(cells).map(function (k) { return Number(k.split("|")[0]); })
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
    rowsUsed.forEach(function (rowIndex) {
      const row = rowIndex >= 0 ? rowStarts[rowIndex] : { day: day, group: group };
      if (!row.day) return;
      const groupName = (row.group || "").replace(/\s+/g, " ").trim().toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2") || "My class";
      const groupLetters = (groupName.match(/^[A-Za-z]{2,4}/) || [""])[0].toUpperCase();
      let open = null;
      header.forEach(function (slot, slotIndex) {
        const text = cells[rowIndex + "|" + slotIndex];
        const code = text ? readUnitCode(text, true) : null;
        const same = open && code && open.found.digits === code.digits && open.found.letters === code.letters && open.found.suffix === code.suffix && open.lastSlot === slotIndex - 1;
        if (same) {
          open.end = slot.end;
          open.lastSlot = slotIndex;
          if (!open.venue) open.venue = readVenue(text, code.raw);   // the venue may only be written in a later hour
          return;
        }
        if (open) addFoundClass(groups, groupName, open, units, groupLetters);
        open = code ? { found: code, day: row.day, start: slot.start, end: slot.end, lastSlot: slotIndex, venue: readVenue(text, code.raw), raw: text } : null;
      });
      if (open) addFoundClass(groups, groupName, open, units, groupLetters);
    });
  });
  return groups;
}

function addFoundClass(groups, groupName, c, units, groupLetters) {
  const match = matchToUnits(c.found, units, groupLetters);
  if (!groups[groupName]) groups[groupName] = [];
  groups[groupName].push({
    day: c.day, unit: match.code, known: match.known, room: c.venue,
    start: hhmm(c.start), end: hhmm(c.end),
    raw: (c.found.letters + c.found.digits + c.found.suffix) || c.raw
  });
}

// --- Reader 2: LIST timetables / pasted text: "Monday CCS 115 (TB2) 9am-12pm" ---
// A time range like "9am-12pm", "9:00 - 12:00", "10-12", "7.00 to 9.00am" (not "115 - 9", which is a unit + a time)
const TIME_RANGE = /(?<![\d:.])(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?(?!\d)/i;

function readTimeRange(text) {
  const m = String(text).match(TIME_RANGE);
  if (!m) return null;
  let sh = Number(m[1]), eh = Number(m[4]);
  const sm = Number(m[2] || 0), em = Number(m[5] || 0);
  let sap = m[3] ? m[3].toLowerCase() : null, eap = m[6] ? m[6].toLowerCase() : null;
  if (sh > 23 || eh > 23) return null;
  if (!sap && eap) sap = (sh % 12) > (eh % 12) ? "am" : eap;   // "10-12pm" -> 10am, "1-3pm" -> 1pm
  let start = to24(sh, sap), end = to24(eh, eap || (start >= 12 && eh < 12 ? "pm" : null));
  if (end <= start) end += 12;
  if (end > 24) return null;
  return { start: hhmm(start * 60 + sm), end: hhmm(end * 60 + em), raw: m[0] };
}

function readList(lines, units) {
  const found = [];
  let day = null;
  const codePattern = /(?<![\d:.A-Z])(?:([A-Z]{2,4})\s?-?(\d{3,4})|(\d{3}))\s?([A-Z])?(?![A-Z0-9])/g;
  lines.forEach(function (original) {
    // tidy up typos: "10aam" -> "10am", "3 p.m." -> "3pm"
    const line = String(original).replace(/(\d)\s*a+\.?\s*m\b\.?/gi, "$1am").replace(/(\d)\s*p+\.?\s*m\b\.?/gi, "$1pm");
    const dayHere = readDay(line);
    if (dayHere) day = dayHere;
    // every unit code on the line starts a "piece": "115(TB2)(9am-12pm)", "MAS103(TB2)(3pm-5pm)"
    const upper = line.toUpperCase();
    const codes = [];
    let m;
    codePattern.lastIndex = 0;
    while ((m = codePattern.exec(upper)) !== null) {
      if (readDay(m[1] || "")) continue;   // "MON 115" -> MON is a day, not part of a unit code
      codes.push({ index: m.index, raw: m[0], letters: m[1] || "", digits: m[2] || m[3], suffix: m[4] || "" });
    }
    const prefix = codes.length ? line.slice(0, codes[0].index) : "";
    codes.forEach(function (code, i) {
      const piece = line.slice(code.index, i + 1 < codes.length ? codes[i + 1].index : line.length);
      const time = readTimeRange(piece) || (i === 0 ? readTimeRange(prefix) : null);   // "Tue 10-12 CCS 119"
      const pieceDay = readDay(piece) || day;
      if (!time || !pieceDay) return;
      const venueText = piece.slice(code.raw.length).replace(time.raw, " ").replace(/\(\s*\)/g, " ").replace(/^[\s:\-–]+|[\s:\-–]+$/g, "");
      const match = matchToUnits(code, units, "");
      found.push({ day: pieceDay, unit: match.code, known: match.known, room: readVenue(venueText, ""), start: time.start, end: time.end, raw: code.letters + code.digits + code.suffix });
    });
  });
  return found.length ? { "My classes": found } : {};
}

// --- Read a file or pasted text, then show the "check your classes" window ---
function myUnitsForImport() {
  return importTarget === "signup" ? signupUnits : data.units;
}

/* --- Excel and CSV files ---
   A spreadsheet already has its text in boxes, so it is read
   directly (no OCR). Both layouts work: a LIST with columns
   (Day, Unit code, Unit name, Start, End, Venue) or a GRID
   (days down the side, time slots along the top). */
// "Mon", "MONDAY", "monday" -> "Monday" ("" if it isn't a weekday)
function parseDay(text) {
  const m = String(text || "").trim().toLowerCase().match(/^(mon|tue|wed|thu|fri|sat)[a-z]*\.?$/);
  if (!m) return "";
  return { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday" }[m[1]];
}

function pad2(n) { return String(n).padStart(2, "0"); }

// "9", "9:00", "09.00", "0900", "9am", "3:00 PM", "15:00:00" -> "09:00" / "15:00"
// Times from 1 to 6 with no AM/PM are taken as afternoon (1 = 1 PM), like on most timetables.
function parseTime(text) {
  const raw = String(text || "").trim().toLowerCase().replace(/\s+/g, "");
  if (!raw) return "";
  if (/^0?\.\d+$/.test(raw)) {                    // Excel saves 9:00 as 0.375 (part of a day)
    const mins = Math.round(parseFloat(raw) * 1440);
    return pad2(Math.floor(mins / 60)) + ":" + pad2(mins % 60);
  }
  const m = raw.match(/^(\d{1,2})(?:[:.h]?(\d{2}))?(?::\d{2})?(am|pm|a\.m\.|p\.m\.)?$/);
  if (!m) return "";
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const ampm = m[3] ? m[3][0] : "";
  if (ampm === "p" && h < 12) h += 12;
  if (ampm === "a" && h === 12) h = 0;
  if (!ampm && h >= 1 && h <= 6) h += 12;
  if (h > 23 || min > 59) return "";
  return pad2(h) + ":" + pad2(min);
}

// "8:00-11:00", "2 - 5pm", "0800 to 1000" -> { start: "08:00", end: "11:00" }
function parseRange(text) {
  const parts = String(text || "").split(/\s*(?:-|–|—|\bto\b)\s*/i);
  if (parts.length !== 2) return null;
  let start = parseTime(parts[0]);
  const end = parseTime(parts[1]);
  const suffix = (parts[1].match(/[ap]\.?m\.?\s*$/i) || [""])[0];
  if (suffix && !/[ap]\.?m/i.test(parts[0])) {     // "2-5pm": the 2 is PM too
    const withSuffix = parseTime(parts[0] + suffix);
    if (withSuffix && withSuffix < end) start = withSuffix;
  }
  return start && end && end > start ? { start: start, end: end } : null;
}

// A unit code inside any text, e.g. "CCS 121 LAB 5" -> CCS 121
const CODE_RE = /\b([A-Za-z]{2,4})\s?-?(\d{3}[A-Za-z]?)\b/;

// Read a simple CSV file into rows of cells (handles "quoted, text")
function parseCSV(text) {
  text = text.replace(/^﻿/, "");
  const firstLine = text.split(/\r?\n/)[0];
  const counts = [",", ";", "\t"].map(function (d) { return firstLine.split(d).length; });
  const delim = [",", ";", "\t"][counts.indexOf(Math.max.apply(null, counts))];
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Layout 1: a list with a header row (Day, Unit code, Unit name, Start, End, Venue)
function readListLayout(rows) {
  const found = [];
  let skipped = 0;
  const hi = rows.slice(0, 10).findIndex(function (r) { return r.some(function (c) { return /^day/i.test(c); }); });
  if (hi === -1) return { found: found, skipped: 0 };
  const col = {};
  rows[hi].forEach(function (cell, i) {
    const h = cell.toLowerCase();
    if (col.day === undefined && /^day/.test(h)) col.day = i;
    else if (col.name === undefined && /name|title|description/.test(h)) col.name = i;
    else if (col.code === undefined && /code|unit|course|subject/.test(h)) col.code = i;
    else if (col.start === undefined && /start|from|begin/.test(h)) col.start = i;
    else if (col.end === undefined && /end|finish|until|^to$/.test(h)) col.end = i;
    else if (col.time === undefined && /time|period|hour/.test(h)) col.time = i;
    else if (col.room === undefined && /venue|room|hall|location|place|lab/.test(h)) col.room = i;
  });
  if (col.code === undefined && col.name === undefined) return { found: found, skipped: 0 };
  let lastDay = "";
  rows.slice(hi + 1).forEach(function (r) {
    const day = parseDay(r[col.day]) || lastDay;     // merged day cells: only the first row has the day
    if (parseDay(r[col.day])) lastDay = day;
    const codeText = col.code !== undefined ? r[col.code] || "" : "";
    let name = col.name !== undefined ? r[col.name] || "" : "";
    const m = (codeText + " " + name).match(CODE_RE);
    let start = col.start !== undefined ? parseTime(r[col.start]) : "";
    let end = col.end !== undefined ? parseTime(r[col.end]) : "";
    if ((!start || !end) && col.time !== undefined) {
      const range = parseRange(r[col.time]);
      if (range) { start = range.start; end = range.end; }
    }
    if (!day || !m || !start || !end || end <= start) { skipped++; return; }
    if (!name && codeText) name = codeText.replace(m[0], "").replace(/^[\s\-–:]+/, "").trim();  // "CCS 121 - Intro..."
    name = name.replace(m[0], "").replace(/^[\s\-–:]+/, "").trim();
    found.push({ day: day, unit: normalizeCode(m[1] + " " + m[2]), name: name,
      room: (col.room !== undefined && r[col.room]) || "TBA", start: start, end: end });
  });
  return { found: found, skipped: skipped };
}

// Layout 2: a grid. Time slots in one row, days in one column, a unit code in each box.
function readGridLayout(rows) {
  const found = [];
  for (let hi = 0; hi < Math.min(rows.length, 10); hi++) {
    const slots = [];
    rows[hi].forEach(function (cell, i) {
      const range = parseRange(cell);
      if (range) slots.push({ i: i, start: range.start, end: range.end });
    });
    if (slots.length < 2) continue;
    rows.slice(hi + 1).forEach(function (r) {
      const dayCell = r.find(function (c) { return parseDay(c); });
      if (!dayCell) return;
      const day = parseDay(dayCell);
      let current = null;
      slots.forEach(function (s) {
        const text = r[s.i] || "";
        const m = text.match(CODE_RE);
        if (!m) { current = null; return; }
        const code = normalizeCode(m[1] + " " + m[2]);
        // the same unit in the next time slot = one longer class
        if (current && current.unit === code && current.end === s.start) { current.end = s.end; return; }
        const room = text.replace(m[0], "").replace(/[()[\],\-–:\/]+/g, " ").replace(/\s+/g, " ").trim();
        current = { day: day, unit: code, name: "", room: room || "TBA", start: s.start, end: s.end };
        found.push(current);
      });
    });
    if (found.length) break;
  }
  return { found: found, skipped: 0 };
}

// Try every layout (and the grid turned sideways) and keep the one that finds the most classes
function readTimetableRows(rows) {
  rows = rows.map(function (r) { return r.map(function (c) { return String(c == null ? "" : c).trim(); }); })
             .filter(function (r) { return r.some(Boolean); });
  const width = Math.max.apply(null, rows.map(function (r) { return r.length; }).concat([0]));
  const sideways = [];
  for (let c = 0; c < width; c++) sideways.push(rows.map(function (r) { return r[c] || ""; }));
  const tries = [readListLayout(rows), readGridLayout(rows), readGridLayout(sideways)];
  return tries.reduce(function (best, t) { return t.found.length > best.found.length ? t : best; });
}

// SheetJS reads Excel files. Like PDF.js, it is only loaded when you upload an Excel file.
const XLSX_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = XLSX_URL;
    script.onload = function () { resolve(window.XLSX); };
    script.onerror = function () { reject(new Error("no internet to load the Excel reader")); };
    document.head.appendChild(script);
  });
}

// Merged boxes in Excel (e.g. a 3-hour class) only keep the text in the first box: copy it to all of them
function fillMerges(XLSX, sheet) {
  (sheet["!merges"] || []).forEach(function (mg) {
    const first = sheet[XLSX.utils.encode_cell(mg.s)];
    if (!first) return;
    for (let r = mg.s.r; r <= mg.e.r; r++) {
      for (let c = mg.s.c; c <= mg.e.c; c++) {
        const ref = XLSX.utils.encode_cell({ r: r, c: c });
        const cell = sheet[ref];
        if (!cell || cell.v === "" || cell.v == null) sheet[ref] = { t: first.t, v: first.v, w: first.w };
      }
    }
  });
}

async function readTimetableFile(file) {
  if (/\.xlsx?$/i.test(file.name)) {
    const XLSX = await loadXlsx();
    const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
    let best = { found: [], skipped: 0 };
    book.SheetNames.forEach(function (name) {            // try every sheet in the file
      const sheet = book.Sheets[name];
      fillMerges(XLSX, sheet);
      const result = readTimetableRows(XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" }));
      if (result.found.length > best.found.length) best = result;
    });
    return best;
  }
  return readTimetableRows(parseCSV(await file.text()));
}

// Turn what the spreadsheet reader found into the same groups the PDF / photo reader makes
async function readSpreadsheetTimetable(file) {
  const result = await readTimetableFile(file);
  const list = result.found.map(function (c) {
    if (c.name) importNames[c.unit] = c.name;      // names from the file are offered in the review
    return { day: c.day, unit: c.unit, known: !!findUnitByCode(c.unit), room: c.room, start: c.start, end: c.end, raw: c.unit };
  });
  return list.length ? { "My classes": list } : {};
}

async function readTimetable(source, showStatus) {
  const units = myUnitsForImport();
  let groups = {};
  if (typeof source === "string") {
    groups = readList(source.split(/\n+/), units);
  } else if (/\.(xlsx|xls|csv)$/i.test(source.name)) {
    showStatus("Reading the spreadsheet…");
    groups = await readSpreadsheetTimetable(source);
  } else {
    const isPdf = source.type === "application/pdf" || /\.pdf$/i.test(source.name);
    const isImage = source.type.startsWith("image/");
    if (!isPdf && !isImage) throw new Error("Please choose a PDF, a picture (photo / screenshot), or an Excel / CSV file.");
    showStatus(isPdf ? "Reading the PDF…" : "Getting the picture reader ready…");
    const pages = isPdf ? await readPdfPieces(source) : await readImagePieces(source, showStatus);
    if (pages.every(function (p) { return p.length === 0; })) throw new Error(isPdf ? "This PDF has no text in it (it is a scanned picture). Take a screenshot of it and upload that instead." : "No text found in the picture. Try a clearer, straight photo.");
    groups = readGrid(pages, units);
    if (Object.keys(groups).length === 0) {
      // not a grid: read it line by line instead
      const lines = [];
      pages.forEach(function (p) { groupIntoLines(p).forEach(function (l) { lines.push(chunksOf(l).map(function (c) { return c.text; }).join("  ")); }); });
      groups = readList(lines, units);
    }
  }
  // sort each group's classes by day and time
  Object.keys(groups).forEach(function (g) {
    groups[g].sort(function (a, b) { return DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.start.localeCompare(b.start); });
  });
  return groups;
}

async function startImport(source, target) {
  importTarget = target;
  importNames = {};
  const statusEl = target === "signup" ? $("suImportStatus") : $("ttImportStatus");
  const showStatus = function (text) { statusEl.textContent = text; };
  showStatus("Reading your timetable… ⏳");
  try {
    const groups = await readTimetable(source, showStatus);
    const names = Object.keys(groups);
    if (names.length === 0) {
      showStatus("😕 Couldn't find any classes in that. Make sure it shows days, times and unit codes, or add your classes by hand.");
      return;
    }
    showStatus("");
    importResult = groups;
    openImportReview();
  } catch (error) {
    console.log("Timetable import:", error);
    showStatus("😕 " + error.message);
  }
}

// Which group is probably yours? The one with the most of YOUR units in it.
function guessGroup(groups) {
  let best = Object.keys(groups)[0], bestScore = -1;
  Object.keys(groups).forEach(function (g) {
    const units = {};
    groups[g].forEach(function (c) { if (c.known) units[c.unit] = true; });
    const score = Object.keys(units).length;
    if (score > bestScore) { best = g; bestScore = score; }
  });
  return best;
}

function openImportReview() {
  const names = Object.keys(importResult);
  $("importGroup").innerHTML = names.map(function (g) {
    return '<option value="' + escapeHTML(g) + '">' + escapeHTML(g) + " (" + importResult[g].length + " classes)</option>";
  }).join("");
  $("importGroup").value = guessGroup(importResult);
  $("importGroupRow").hidden = names.length < 2;
  $("importReplaceRow").hidden = importTarget === "signup";
  $("importReplace").checked = false;
  renderImportList();
  $("importModal").hidden = false;
}

function renderImportList() {
  const list = importResult[$("importGroup").value] || [];
  // tick the classes of YOUR units; if none of them are your units (or you have none yet), tick everything
  const tickOnlyKnown = myUnitsForImport().length > 0 && list.some(function (c) { return c.known; });
  const dayOptions = DAY_ORDER.slice(0, 6);
  $("importList").innerHTML = list.map(function (c, i) {
    const ticked = tickOnlyKnown ? c.known : true;
    return '<li class="import-row">' +
      '<input type="checkbox" class="import-tick" data-i="' + i + '"' + (ticked ? " checked" : "") + ' aria-label="Use this class">' +
      '<div class="import-fields">' +
        '<select data-f="day">' + dayOptions.map(function (d) { return "<option" + (d === c.day ? " selected" : "") + ">" + d + "</option>"; }).join("") + "</select>" +
        '<input data-f="unit" value="' + escapeHTML(c.unit) + '" aria-label="Unit code">' +
        '<input data-f="name" value="' + escapeHTML(importNames[c.unit] || reviewUnitName(c.unit)) + '" placeholder="Unit name" aria-label="Unit name">' +
        '<input data-f="room" value="' + escapeHTML(c.room) + '" placeholder="Venue" aria-label="Venue">' +
        '<input type="time" data-f="start" value="' + c.start + '" aria-label="Start">' +
        '<input type="time" data-f="end" value="' + c.end + '" aria-label="End">' +
      "</div>" +
      '<span class="import-raw" title="What the timetable said">' + escapeHTML(c.raw) + (c.known ? "" : " · new unit") + "</span>" +
      "</li>";
  }).join("");
  updateImportCount();
  $("importSummary").textContent = "Found " + list.length + " class" + (list.length === 1 ? "" : "es") +
    (Object.keys(importResult).length > 1 ? " for this group. Pick your group below if it's not the right one." : ".");
}

// The name we already know for a unit code (your units first, then the Maseno list)
function reviewUnitName(code) {
  const mine = myUnitsForImport().find(function (u) { return normalizeCode(u.code) === normalizeCode(code); });
  if (hasRealName(mine)) return mine.name;
  const known = masenoUnits().find(function (u) { return u.code === normalizeCode(code); });
  return known ? known.name : "";
}

function updateImportCount() {
  const n = document.querySelectorAll(".import-tick:checked").length;
  $("importSave").textContent = "Add " + n + " class" + (n === 1 ? "" : "es");
  $("importSave").disabled = n === 0;
}

// Save the ticked classes (and any new units) to the account or to the sign-up lists
function saveImport() {
  const chosen = [];
  const typedNames = {};
  document.querySelectorAll(".import-row").forEach(function (row) {
    if (!row.querySelector(".import-tick").checked) return;
    const get = function (f) { return row.querySelector('[data-f="' + f + '"]').value.trim(); };
    const c = { id: makeId(), day: get("day"), unit: normalizeCode(get("unit")), room: get("room") || "-", start: get("start"), end: get("end") };
    if (get("name")) typedNames[c.unit] = get("name");   // the unit name typed in the review
    if (c.unit && c.start && c.end && c.end > c.start) chosen.push(c);
  });
  const units = myUnitsForImport();
  const knownNames = masenoUnits();   // if it's a Maseno CS unit, we already know its full name
  let newUnits = 0;
  chosen.forEach(function (c) {
    const typed = typedNames[c.unit];
    const mine = units.find(function (u) { return normalizeCode(u.code) === c.unit; });
    if (mine) {
      c.unit = mine.code;
      if (typed) mine.name = typed;               // a name typed in the review replaces the old (or missing) one
      return;
    }
    const known = knownNames.find(function (u) { return u.code === c.unit; });
    const name = typed || importNames[c.unit] || (known ? known.name : "");
    // no name yet? it is saved empty and shows "Name missing" so you can add it later
    units.push(known && !typed ? known : { id: makeId(), code: c.unit, name: name, credits: 3, lecturer: "", cat: null, exam: null });
    newUnits++;
  });
  if (importTarget === "signup") {
    chosen.forEach(function (c) { signupClasses.push(c); });
    renderSignupClasses();
  } else {
    if ($("importReplace").checked) data.timetable = [];
    chosen.forEach(function (c) { data.timetable.push(c); });
    saveData();
    renderAll();
  }
  $("importModal").hidden = true;
  toast("Added " + chosen.length + " class" + (chosen.length === 1 ? "" : "es") + " ✓" +
    (newUnits ? " (+" + newUnits + " new unit" + (newUnits === 1 ? "" : "s") + ")" : ""));
}

function setupTimetableImport() {
  $("ttImportFile").addEventListener("change", function () {
    if (this.files[0]) startImport(this.files[0], "app");
    this.value = "";
  });
  $("suImportFile").addEventListener("change", function () {
    if (this.files[0]) startImport(this.files[0], "signup");
    this.value = "";
  });
  $("ttPasteBtn").addEventListener("click", function () { $("ttPasteBox").hidden = !$("ttPasteBox").hidden; });
  $("ttPasteRead").addEventListener("click", function () {
    if ($("ttPasteText").value.trim()) startImport($("ttPasteText").value, "app");
  });
  $("importGroup").addEventListener("change", renderImportList);
  $("importList").addEventListener("change", function (event) { if (event.target.classList.contains("import-tick")) updateImportCount(); });
  $("importSave").addEventListener("click", saveImport);
  $("importCancel").addEventListener("click", function () { $("importModal").hidden = true; });
  $("importClose").addEventListener("click", function () { $("importModal").hidden = true; });
}

setupTimetableImport();


/* ---------------------------------------------------------
   19. COURSE & UNIVERSITY PICKER
   Type a short form ("CS", "BHR", "BCOM", "UON", "JKUAT")
   or any word ("nurs", "human resource") and matching
   courses / universities pop up. Tap one to fill the box.
   Each line: "Full name | SHORT FORMS separated by spaces"
   Add more lines to the lists if your course is missing!
   --------------------------------------------------------- */
const KENYA_COURSES = `
BSc Computer Science | CS BSCCS CCS COMPSCI COMP
BSc Information Technology | IT BIT BSCIT
BSc Software Engineering | SE BSE SWE
BSc Computer Technology | CT CCT BSCCT
Bachelor of Business Information Technology | BBIT
BSc Information Systems | IS BIS
BSc Information Science | INFOSCI
BSc Cyber Security and Forensics | CYBER CSF CYB
BSc Data Science | DS DATA
BSc Computer Engineering | CPE COMPENG
BSc Mathematics | MATH MATHS
BSc Mathematics and Computer Science | MCS MATHCS
BSc Statistics | STAT STATS
BSc Applied Statistics with Computing | ASC
BSc Actuarial Science | AS ACT ACTUARIAL
BSc Physics | PHY PHYS
BSc Chemistry | CHEM
BSc Industrial Chemistry | IC INDCHEM
BSc Analytical Chemistry | ACHEM
BSc Biochemistry | BCH BIOCHEM
BSc Microbiology | MICRO MCB
BSc Biotechnology | BT BIOTECH
BSc Biology | BIO
BSc Botany | BOT
BSc Zoology | ZOO
BSc Environmental Science | ENV BES ENVSCI
BSc Geology | GEOL
BSc Meteorology | MET METEO
BSc Renewable Energy | RENEW RE
BSc Agriculture | AGRI AG BSCAG
BSc Agricultural Economics | AGEC AGRIECON
BSc Agribusiness Management | AGRIBIZ ABM
BSc Horticulture | HORT
BSc Animal Science | ANS ANIMAL
BSc Food Science and Technology | FST FOOD
BSc Human Nutrition and Dietetics | HND NUTR NUTRITION
Bachelor of Veterinary Medicine | BVM VET
BSc Fisheries and Aquatic Sciences | FISH FAS
BSc Forestry | FOR FOREST
BSc Wildlife Management | WILD WLM
BSc Range Management | RM RANGE
Bachelor of Medicine and Bachelor of Surgery | MBCHB MED MEDICINE
Bachelor of Dental Surgery | BDS DENT
Bachelor of Pharmacy | BPHARM PHARM
BSc Nursing | BSN NUR NURSING BSCN
BSc Clinical Medicine | BCM CLINMED CO
BSc Medical Laboratory Science | MLS BMLS LAB
BSc Public Health | PH BPH
BSc Community Health and Development | CHD CH
BSc Environmental Health | EH
BSc Health Records and Information Management | HRIM HRI
BSc Physiotherapy | PT PHYSIO
BSc Medical Radiography | RAD RADIO
BSc Optometry | OPT
Bachelor of Commerce | BCOM COM
Bachelor of Business Management | BBM
Bachelor of Business Administration | BBA
Bachelor of Business in Human Resource Management | BHR BHRM HRM HR
Bachelor of Procurement and Supply Chain Management | BPSCM PSCM PROC SCM
Bachelor of Purchasing and Supplies Management | BPSM
BSc Economics | ECON ECO BSCECO
Bachelor of Economics and Statistics | ECOSTAT BES
Bachelor of Economics and Finance | ECOFIN
BA Economics | BAECON BAECO
BSc Accounting | ACC ACCOUNTS
BSc Finance | FIN
Bachelor of Banking and Finance | BBF BANKING
Bachelor of Entrepreneurship | ENT ENTRE
Bachelor of Project Management | PM BPM
BSc Hospitality Management | HOSP BHM HM
Bachelor of Tourism Management | TOUR BTM TM
Bachelor of Laws | LLB LAW
BA Criminology and Criminal Justice | CRIM CCJ
BA Political Science and Public Administration | POLSCI PSPA POL
BA International Relations and Diplomacy | IR IRD
BA Public Administration | PA BPA
BA Sociology | SOC
BA Psychology | PSY PSYCH
BA Counselling Psychology | COUNS CP
Bachelor of Social Work | BSW SW
BA Community Development | CD BCD
BA Development Studies | DEV DS
BA Gender and Development Studies | GEN GDS
BA Anthropology | ANTH
BA History | HIST
BA Geography | GEO GEOG
BA Kiswahili | KIS SWA KISW
BA English and Literature | ENG LIT
BA Linguistics | LING
BA French | FRE FRENCH
BA Philosophy | PHIL
BA Religious Studies | REL CRE IRE
BA Music | MUS MUSIC
BA Fine Art and Design | ART FA DESIGN
BA Theatre Arts and Film | TA FILM THEATRE
Bachelor of Journalism and Mass Communication | JMC JOUR BJMC
BA Communication and Media Studies | COMM MEDIA CMS
BA Public Relations | PR
Bachelor of Library and Information Science | LIS BLIS
Bachelor of Education (Arts) | BED BEDA EDA EDU EDARTS
Bachelor of Education (Science) | BEDS EDS EDSCI
Bachelor of Education (Early Childhood Development) | ECDE ECE ECD
Bachelor of Education (Special Needs Education) | SNE BEDSNE
Bachelor of Education (Technology) | BEDT EDT
Bachelor of Education (Physical Education) | PE BEDPE
Bachelor of Education (Guidance and Counselling) | EDGC GC
BSc Civil Engineering | CE CIVIL
BSc Electrical and Electronic Engineering | EEE EE ELEC
BSc Mechanical Engineering | ME MECH
BSc Mechatronic Engineering | MCT MECHAT
BSc Telecommunication and Information Engineering | TIE TCE TELE TELECOM
BSc Agricultural and Biosystems Engineering | ABE AE AGENG
BSc Chemical Engineering | CHE CHEMENG
BSc Mining and Mineral Processing Engineering | MINE MINING
BSc Geomatic Engineering and Geospatial Information Systems | GEGIS GIS SURVEY
BSc Water and Environmental Engineering | WEE WE
BSc Biomedical Engineering | BME
BSc Petroleum Engineering | PET PETRO
BSc Marine Engineering | MAR MARINE
BSc Aerospace Engineering | AERO
Bachelor of Architecture | BARCH ARCH
Bachelor of Quantity Surveying | QS
Bachelor of Real Estate | REAL ESTATE BRE
BSc Construction Management | CM CONST
Bachelor of Urban and Regional Planning | URP PLANNING
BSc Landscape Architecture | LA
BSc Interior Design | ID
BSc Fashion Design and Textiles | FASH TEXT FDT
BSc Sports Science | SPORTS SS
BSc Disaster Management | DM DISASTER
Bachelor of Science (General) | BSC GEN
Bachelor of Arts (General) | BA ARTS
`;

const KENYA_UNIVERSITIES = `
University of Nairobi | UON UONBI
Kenyatta University | KU
Moi University | MU MOI
Egerton University | EGERTON EU
Maseno University | MASENO MSU
Jomo Kenyatta University of Agriculture and Technology | JKUAT JKU
Masinde Muliro University of Science and Technology | MMUST MASINDE
Dedan Kimathi University of Technology | DEKUT DKUT
Technical University of Kenya | TUK
Technical University of Mombasa | TUM
Multimedia University of Kenya | MMU
Kisii University | KSU KISII
Chuka University | CHUKA CU
Karatina University | KARU
Meru University of Science and Technology | MUST MERU
Murang'a University of Technology | MUT MURANGA
Kirinyaga University | KYU
Laikipia University | LU LAIKIPIA
Pwani University | PU PWANI
South Eastern Kenya University | SEKU
Machakos University | MKSU MACHAKOS
Maasai Mara University | MMARAU MAASAI
Jaramogi Oginga Odinga University of Science and Technology | JOOUST
Rongo University | RONGO RU
University of Eldoret | UOE ELDORET
University of Kabianga | KABIANGA UOK
Kibabii University | KIBU KIBABII
Taita Taveta University | TTU TAITA
Garissa University | GAU GARISSA
Co-operative University of Kenya | CUK COOP
Kaimosi Friends University | KAFU KAIMOSI
Alupe University | ALUPE
Tharaka University | THARAKA
Tom Mboya University | TMU
Bomet University College | BUC BOMET
Turkana University College | TUC TURKANA
University of Embu | UOEM EMBU
Koitaleel Samoei University College | KSUC
Strathmore University | STRATH STRATHMORE
United States International University - Africa | USIU
Daystar University | DAYSTAR
Catholic University of Eastern Africa | CUEA
Mount Kenya University | MKU
KCA University | KCAU KCA
Africa Nazarene University | ANU
Kabarak University | KABU KABARAK
Riara University | RIARA
Zetech University | ZETECH
Pan Africa Christian University | PAC PACU
St. Paul's University | SPU
Africa International University | AIU
Tangaza University | TANGAZA
Great Lakes University of Kisumu | GLUK
Kenya Methodist University | KEMU
Scott Christian University | SCU
University of Eastern Africa, Baraton | UEAB BARATON
Management University of Africa | MUA
Aga Khan University | AKU
Lukenya University | LUK
KAG East University | KAG
Gretsa University | GRETSA
Pioneer International University | PIU
Kiriri Women's University of Science and Technology | KWUST
Amref International University | AMIU AMREF
Umma University | UMMA
Presbyterian University of East Africa | PUEA
Kenya Highlands University | KHU
Adventist University of Africa | AUA
`;

// Turn the text lists above into [{ name, shorts: ["CS", ...] }]
function parsePickList(text) {
  return text.trim().split("\n").map(function (line) {
    const parts = line.split("|");
    return { name: parts[0].trim(), shorts: (parts[1] || "").trim().split(/\s+/).filter(Boolean) };
  });
}

// Small words that don't count for initials ("Bachelor of Business in Human Resource Management" -> B B H R M)
const SMALL_WORDS = ["of", "in", "and", "the", "with", "&", "-", "for"];

// Find the best matches for what was typed. Exact short form first.
function searchPickList(list, typed) {
  const q = typed.trim().toLowerCase();
  const qShort = q.replace(/[^a-z0-9]/g, "");
  if (!qShort) return [];
  return list.map(function (item) {
    const name = item.name.toLowerCase();
    const words = name.replace(/[()]/g, "").split(/\s+/).filter(function (w) { return SMALL_WORDS.indexOf(w) < 0; });
    const initials = words.map(function (w) { return w[0]; }).join("");
    const shorts = item.shorts.map(function (s) { return s.toLowerCase(); });
    let score = 0;
    if (shorts.indexOf(qShort) >= 0) score = 100 - shorts.indexOf(qShort);          // exact short form ("cs")
    else if (shorts.some(function (s) { return s.startsWith(qShort); })) score = 70; // "bhr" -> "bhrm"
    else if (name === q) score = 65;
    else if (initials.indexOf(qShort) >= 0 && qShort.length >= 2) score = 55;       // initials ("hrm")
    else if (words.some(function (w) { return w.startsWith(q); })) score = 45;       // a word starts with it ("nurs")
    else if (name.indexOf(q) >= 0) score = 35;                                       // anywhere in the name
    return { item: item, score: score };
  }).filter(function (r) { return r.score > 0; })
    .sort(function (a, b) { return b.score - a.score || a.item.name.length - b.item.name.length; })
    .slice(0, 7)
    .map(function (r) { return r.item; });
}

// Add the pop-up list under a text box
function attachPicker(input, list) {
  const box = document.createElement("ul");
  box.className = "picker";
  box.hidden = true;
  input.insertAdjacentElement("afterend", box);
  input.setAttribute("autocomplete", "off");
  let matches = [], active = -1;

  function show() {
    matches = searchPickList(list, input.value);
    active = matches.length ? 0 : -1;
    // don't show the list if the box already holds exactly the first match
    if (!matches.length || (matches[0].name === input.value.trim())) { box.hidden = true; return; }
    box.innerHTML = matches.map(function (m, i) {
      return '<li data-i="' + i + '" class="' + (i === active ? "active" : "") + '"><span>' + escapeHTML(m.name) + "</span>" +
        (m.shorts[0] ? '<span class="chip">' + escapeHTML(m.shorts[0]) + "</span>" : "") + "</li>";
    }).join("");
    box.hidden = false;
  }
  function choose(i) {
    if (!matches[i]) return;
    input.value = matches[i].name;
    box.hidden = true;
    input.dispatchEvent(new Event("change"));
  }
  input.addEventListener("input", show);
  input.addEventListener("focus", function () { if (input.value) show(); });
  input.addEventListener("blur", function () { setTimeout(function () { box.hidden = true; }, 150); });
  input.addEventListener("keydown", function (event) {
    if (box.hidden) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      active = (active + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length;
      box.querySelectorAll("li").forEach(function (li, i) { li.classList.toggle("active", i === active); });
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape") {
      box.hidden = true;
    }
  });
  // mousedown (not click) so it happens before the box loses focus
  box.addEventListener("mousedown", function (event) {
    const li = event.target.closest("li");
    if (li) { event.preventDefault(); choose(Number(li.dataset.i)); }
  });
}

function setupPickers() {
  const courses = parsePickList(KENYA_COURSES);
  const universities = parsePickList(KENYA_UNIVERSITIES);
  attachPicker($("suCourse"), courses);
  attachPicker($("pfCourse"), courses);
  attachPicker($("suUni"), universities);
  attachPicker($("pfUni"), universities);
}

setupPickers();


/* ---------------------------------------------------------
   20. MORE HELPERS FOR YOUR DAY
   (1) next class countdown   (2) morning summary
   (5) attendance             (7) streaks, goals & badges
   (9) exam countdown + revision plan
   Note: this part uses "function" and "var" (not const/let)
   because renderAll() already calls it before the browser
   has read this far down the file.
   --------------------------------------------------------- */

// Older accounts don't have these yet: add them
function ensureExtras() {
  if (!data.attendance) data.attendance = {};   // "classId|2026-11-30" -> { unit, s: "yes" / "no" }
  if (!data.badges) data.badges = {};           // "streak3" -> date earned
  if (!data.goalHours) data.goalHours = 10;     // weekly study goal (hours)
}

function renderExtras() {
  if (!currentUser) return;
  ensureExtras();
  renderNextCard();
  renderAttendCard();
  renderAttendanceSummary();
  renderGoals();
  renderExams();
}

// "2026-11-30" for n days ago (n = 0 is today)
function dateDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function dayNameOf(dateString) {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date(dateString + "T00:00:00").getDay()];
}
function shortDate(dateString) {
  return new Date(dateString + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

// 95 -> "1h 35m", 20 -> "20 min", 3000 -> "2 days"
function prettyDuration(minutes) {
  if (minutes < 60) return minutes + " min";
  if (minutes < 24 * 60) return Math.floor(minutes / 60) + "h " + (minutes % 60 ? (minutes % 60) + "m" : "");
  const days = Math.round(minutes / (24 * 60));
  return days + " day" + (days === 1 ? "" : "s");
}

// ---------- (1) NEXT CLASS COUNTDOWN ----------
function renderNextCard() {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const card = $("nextCard");
  const current = classesOn(todayName()).find(function (c) { return classStatus(c) === "now"; });
  let icon = "⏰", label = "", title = "", sub = "", count = "", state = "";

  if (current) {
    icon = "🟢"; state = "now";
    label = "Happening now";
    title = current.unit + (unitName(current.unit) ? " · " + unitName(current.unit) : "");
    sub = current.room + " · until " + formatTime(current.end);
    count = "ends in " + prettyDuration(minutesOfDay(current.end) - nowMinutes);
  } else {
    const next = findNextClass();
    if (!next) {
      icon = "🗓️"; label = "No classes yet";
      title = "Add your timetable";
      sub = "Tap here, then upload it or add classes";
    } else {
      const c = next.cls;
      const minutesAway = next.daysAhead * 24 * 60 + minutesOfDay(c.start) - nowMinutes;
      label = next.when === "today" ? "Next class today" : "Next class " + next.when;
      title = c.unit + (unitName(c.unit) ? " · " + unitName(c.unit) : "");
      sub = formatTime(c.start) + " – " + formatTime(c.end) + " · " + c.room;
      count = "in " + prettyDuration(minutesAway);
      if (minutesAway <= 30) { state = "soon"; icon = "🏃"; label = "Time to go!"; }
    }
  }
  $("nextIcon").textContent = icon;
  $("nextLabel").textContent = label;
  $("nextTitle").textContent = title;
  $("nextSub").textContent = sub;
  $("nextCount").textContent = count;
  card.classList.toggle("now", state === "now");
  card.classList.toggle("soon", state === "soon");

  // the next exam / CAT under the card
  const exam = upcomingExams()[0];
  $("nextExam").hidden = !exam;
  if (exam) {
    const d = daysUntil(exam.due);
    $("nextExam").textContent = "🎯 Next " + exam.type + ": " + exam.title + " (" + unitCode(exam.unitId) + ") " +
      (d === 0 ? "is TODAY 💪" : d === 1 ? "is tomorrow" : "in " + d + " days");
  }
}

// ---------- (2) MORNING SUMMARY ----------
function morningSummaryTitle() {
  const a = currentAccount();
  return "☀️ Good morning" + (a && a.name ? ", " + a.name.split(" ")[0] : "") + "!";
}
function morningSummary() {
  const parts = [];
  const classes = classesOn(todayName());
  if (classes.length === 0) parts.push("No classes today 🎉 Good day to revise.");
  else parts.push("Today: " + classes.length + " class" + (classes.length === 1 ? "" : "es") + ". First: " +
    classes[0].unit + " at " + formatTime(classes[0].start) + " (" + classes[0].room + ").");
  const pending = data.tasks.filter(function (t) { return !t.done; });
  const dueToday = pending.filter(function (t) { return daysUntil(t.due) === 0; });
  const dueTomorrow = pending.filter(function (t) { return daysUntil(t.due) === 1; });
  if (dueToday.length) parts.push("Due TODAY: " + dueToday.map(function (t) { return t.title; }).join(", ") + ".");
  if (dueTomorrow.length) parts.push("Tomorrow: " + dueTomorrow.map(function (t) { return t.title; }).join(", ") + ".");
  const exam = upcomingExams().find(function (t) { return daysUntil(t.due) > 1 && daysUntil(t.due) <= 7; });
  if (exam) parts.push(exam.type + " in " + daysUntil(exam.due) + " days: " + exam.title + ".");
  const streak = studyStreak();
  if (streak > 1) parts.push("🔥 " + streak + "-day study streak, keep it going!");
  return parts.join(" ");
}

// ---------- (5) ATTENDANCE ----------
function attendanceKey(c, date) { return c.id + "|" + date; }

// Classes that ended in the last 3 days and are not marked yet (only since the account was made)
function unmarkedClasses() {
  const account = currentAccount();
  const since = account && account.created ? account.created.slice(0, 10) : "2000-01-01";
  const list = [];
  for (let n = 0; n < 3; n++) {
    const date = dateDaysAgo(n);
    if (date < since) continue;
    classesOn(dayNameOf(date)).forEach(function (c) {
      if (n === 0 && classStatus(c) !== "past") return;          // today: only classes that have ended
      if (data.attendance[attendanceKey(c, date)]) return;        // already marked
      list.push({ c: c, date: date, n: n });
    });
  }
  return list.slice(0, 6);
}

function renderAttendCard() {
  const list = unmarkedClasses();
  $("attendCard").hidden = list.length === 0;
  $("attendList").innerHTML = list.map(function (x) {
    const when = x.n === 0 ? "today" : x.n === 1 ? "yesterday" : shortDate(x.date);
    return '<li><div class="grow"><strong>' + escapeHTML(x.c.unit) + '</strong> <span class="meta">' + when + ", " + formatTime(x.c.start) + " · " + escapeHTML(x.c.room) + "</span></div>" +
      '<button type="button" class="attend-btn yes" data-attend="yes" data-id="' + x.c.id + '" data-date="' + x.date + '" data-unit="' + escapeHTML(x.c.unit) + '">✅</button>' +
      '<button type="button" class="attend-btn no" data-attend="no" data-id="' + x.c.id + '" data-date="' + x.date + '" data-unit="' + escapeHTML(x.c.unit) + '">❌</button></li>';
  }).join("");
}

// Attended / marked, per unit
function attendanceStats() {
  const stats = {};
  Object.keys(data.attendance).forEach(function (key) {
    const r = data.attendance[key];
    if (!stats[r.unit]) stats[r.unit] = { yes: 0, total: 0 };
    stats[r.unit].total++;
    if (r.s === "yes") stats[r.unit].yes++;
  });
  return stats;
}

function renderAttendanceSummary() {
  const stats = attendanceStats();
  const units = Object.keys(stats).sort();
  if (units.length === 0) {
    $("attendanceSummary").innerHTML = '<p class="hint">Nothing marked yet. After a class ends, tap ✅ or ❌ on the Home page.</p>';
    return;
  }
  $("attendanceSummary").innerHTML = units.map(function (u) {
    const s = stats[u];
    const pct = Math.round(s.yes / s.total * 100);
    const level = pct < 75 ? "low" : pct < 85 ? "mid" : "good";
    return '<div class="bar-row"><div class="bar-label"><span><strong>' + escapeHTML(u) + "</strong> " + s.yes + "/" + s.total + " classes</span>" +
      '<span class="att-' + level + '">' + pct + "%" + (pct < 75 ? " ⚠️" : "") + "</span></div>" +
      '<div class="bar-track"><div class="bar-fill att-fill-' + level + '" style="width:' + pct + '%"></div></div></div>';
  }).join("");
}

function markAttendance(button) {
  const key = button.dataset.id + "|" + button.dataset.date;
  data.attendance[key] = { unit: button.dataset.unit, s: button.dataset.attend };
  saveData();
  renderExtras();
  toast(button.dataset.attend === "yes" ? "Marked as attended ✅" : "Marked as missed. Get the notes from a classmate 📒");
  checkBadges();
}

// ---------- (7) STREAKS, WEEKLY GOAL & BADGES ----------
// Days in a row with at least one study session (today, or up to yesterday if you haven't studied yet today)
function studyStreak() {
  if (!data || !data.sessions) return 0;
  const days = {};
  data.sessions.forEach(function (s) { days[s.date] = true; });
  let n = days[dateDaysAgo(0)] ? 0 : 1;
  let streak = 0;
  while (days[dateDaysAgo(n)]) { streak++; n++; }
  return streak;
}
// The longest streak ever (for badges)
function bestStreak() {
  const dates = Object.keys(data.sessions.reduce(function (o, s) { o[s.date] = true; return o; }, {})).sort();
  let best = 0, run = 0, prev = null;
  dates.forEach(function (d) {
    run = prev && (new Date(d + "T00:00:00") - new Date(prev + "T00:00:00")) === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  });
  return best;
}
// Minutes studied this week (Monday to Sunday)
function weekMinutes() {
  const today = new Date();
  const sinceMonday = (today.getDay() + 6) % 7;
  const monday = dateDaysAgo(sinceMonday);
  return data.sessions.filter(function (s) { return s.date >= monday && s.date <= todayString(); })
    .reduce(function (sum, s) { return sum + s.minutes; }, 0);
}

// The badges. "test" says if you have earned it.
function badgeList() {
  const totalMinutes = data.sessions.reduce(function (sum, s) { return sum + s.minutes; }, 0);
  const attended = Object.keys(data.attendance || {}).filter(function (k) { return data.attendance[k].s === "yes"; }).length;
  const best = bestStreak();
  return [
    { id: "first", icon: "🌱", name: "First step", how: "Save your first study session", test: data.sessions.length > 0 },
    { id: "streak3", icon: "🔥", name: "On fire", how: "Study 3 days in a row", test: best >= 3 },
    { id: "streak7", icon: "⚡", name: "Unstoppable", how: "Study 7 days in a row", test: best >= 7 },
    { id: "streak30", icon: "👑", name: "Legend", how: "Study 30 days in a row", test: best >= 30 },
    { id: "goal", icon: "🏆", name: "Goal smasher", how: "Reach your weekly goal", test: weekMinutes() >= data.goalHours * 60 || !!data.badges.goal },
    { id: "hours10", icon: "📚", name: "Bookworm", how: "Study 10 hours in total", test: totalMinutes >= 600 },
    { id: "hours50", icon: "🎓", name: "Scholar", how: "Study 50 hours in total", test: totalMinutes >= 3000 },
    { id: "owl", icon: "🦉", name: "Night owl", how: "Study after 10pm", test: data.sessions.some(function (s) { return s.time && s.time >= "22:00"; }) },
    { id: "early", icon: "🐦", name: "Early bird", how: "Study before 7am", test: data.sessions.some(function (s) { return s.time && s.time < "07:00"; }) },
    { id: "attend10", icon: "✅", name: "Always there", how: "Attend 10 classes", test: attended >= 10 },
    { id: "planner", icon: "🧠", name: "Planner", how: "Make a revision plan", test: !!data.revisionPlan }
  ];
}

// Give any newly earned badges (with confetti!)
function checkBadges() {
  if (!currentUser) return;
  ensureExtras();
  let fresh = null;
  badgeList().forEach(function (b) {
    if (b.test && !data.badges[b.id]) { data.badges[b.id] = todayString(); fresh = b; }
  });
  if (fresh) {
    saveData();
    renderGoals();
    confetti();
    setTimeout(function () { toast("🏅 New badge: " + fresh.icon + " " + fresh.name + "!"); }, 400);
  }
}

function renderGoals() {
  const streak = studyStreak();
  const minutes = weekMinutes();
  const goal = data.goalHours * 60;
  $("streakNum").textContent = streak;
  $("streakBox").classList.toggle("cold", streak === 0);
  $("goalHours").value = String(data.goalHours);
  $("goalFill").style.width = Math.min(100, minutes / goal * 100) + "%";
  $("goalText").textContent = minutes >= goal
    ? "🏆 Goal reached: " + (minutes / 60).toFixed(1) + " h this week. Legend!"
    : (minutes / 60).toFixed(1) + " of " + data.goalHours + " hours this week · " + ((goal - minutes) / 60).toFixed(1) + " h to go";
  $("badgeList").innerHTML = badgeList().map(function (b) {
    const got = !!data.badges[b.id];
    return '<div class="badge-item' + (got ? " got" : "") + '" title="' + escapeHTML(b.how) + '">' +
      '<span class="badge-icon">' + (got ? b.icon : "🔒") + "</span>" +
      '<span class="badge-name">' + b.name + "</span>" +
      '<span class="badge-how">' + (got ? "Earned " + shortDate(data.badges[b.id]) : b.how) + "</span></div>";
  }).join("");
}

// ---------- (9) EXAM COUNTDOWN + REVISION PLAN ----------
function upcomingExams() {
  if (!data || !data.tasks) return [];
  return data.tasks.filter(function (t) { return !t.done && /exam|cat/i.test(t.type) && daysUntil(t.due) >= 0; })
    .sort(function (a, b) { return taskSortKey(a).localeCompare(taskSortKey(b)); });
}
function examLabel(t) {
  return t.unitId ? unitCode(t.unitId) : t.title;
}

function renderExams() {
  const exams = upcomingExams();
  $("examList").innerHTML = exams.length === 0
    ? '<li class="empty">No exams or CATs coming up 😎</li>'
    : exams.map(function (t) {
        const d = daysUntil(t.due);
        const level = d <= 3 ? "close" : d <= 10 ? "near" : "";
        return '<li class="exam-item ' + level + '"><span class="exam-days"><strong>' + d + "</strong>" + (d === 1 ? "day" : "days") + "</span>" +
          '<span class="grow"><strong>' + escapeHTML(t.title) + '</strong><span class="meta">' + escapeHTML(unitCode(t.unitId)) + " · " + t.type + " · " + shortDate(t.due) + "</span></span></li>";
      }).join("");
  $("planMake").disabled = exams.length === 0;
  renderPlan();
}

// Make the plan: every day until the exams, revise the units whose exams are closest
// (and spread the sessions, so one unit doesn't take every slot)
function makeRevisionPlan() {
  const exams = upcomingExams().filter(function (t) { return daysUntil(t.due) <= 30; });
  if (exams.length === 0) { toast("Add an exam or CAT in the next 30 days first"); return; }
  const perDay = Number($("planPerDay").value);
  const lastDay = Math.max.apply(null, exams.map(function (t) { return daysUntil(t.due); }));
  const given = {};
  const days = [];
  for (let n = 0; n < lastDay; n++) {
    const date = dateDaysAgo(-n);
    // which exams are still ahead on this day, and how urgent are they?
    const options = exams.filter(function (t) { return daysUntil(t.due) > n; }).map(function (t) {
      const left = daysUntil(t.due) - n;
      const key = examLabel(t);
      return { key: key, title: t.title, type: t.type, score: (left === 1 ? 100 : 10 / left) / (1 + (given[key] || 0) * 0.35) };
    });
    // one entry per unit, best score first
    const seen = {};
    const picks = options.sort(function (a, b) { return b.score - a.score; })
      .filter(function (o) { if (seen[o.key]) return false; seen[o.key] = true; return true; })
      .slice(0, perDay);
    picks.forEach(function (o) { given[o.key] = (given[o.key] || 0) + 1; });
    if (picks.length) days.push({ date: date, items: picks.map(function (o) { return { unit: o.key, what: o.type + ": " + o.title, done: false }; }) });
  }
  data.revisionPlan = { made: todayString(), days: days };
  saveData();
  renderPlan();
  checkBadges();
  toast("🧠 Revision plan ready: " + days.length + " days");
}

function renderPlan() {
  const plan = data.revisionPlan;
  if (!plan) { $("planBox").innerHTML = ""; return; }
  const days = plan.days.filter(function (d) { return d.date >= todayString(); });
  if (days.length === 0) { $("planBox").innerHTML = '<p class="hint">Your revision plan is finished. Good luck! 🍀</p>'; return; }
  $("planBox").innerHTML = '<p class="hint">Made on ' + shortDate(plan.made) + ". Tick each session when you finish it.</p>" +
    days.map(function (d) {
      const isToday = d.date === todayString();
      return '<div class="plan-day' + (isToday ? " today" : "") + '"><div class="plan-date">' + (isToday ? "Today" : shortDate(d.date)) + "</div>" +
        d.items.map(function (it, i) {
          return '<label class="plan-item' + (it.done ? " done" : "") + '"><input type="checkbox" data-plan="' + d.date + "|" + i + '"' + (it.done ? " checked" : "") + "> " +
            "<strong>" + escapeHTML(it.unit) + '</strong> <span class="meta">' + escapeHTML(it.what) + "</span></label>";
        }).join("") + "</div>";
    }).join("");
}

function setupExtras() {
  $("attendList").addEventListener("click", function (event) {
    const button = event.target.closest("[data-attend]");
    if (button) markAttendance(button);
  });
  $("goalHours").addEventListener("change", function () {
    data.goalHours = Number(this.value);
    saveData();
    renderGoals();
    checkBadges();
  });
  $("planMake").addEventListener("click", function () {
    if (data.revisionPlan && !confirm("Replace your current revision plan with a new one?")) return;
    makeRevisionPlan();
  });
  $("planBox").addEventListener("change", function (event) {
    const box = event.target.closest("[data-plan]");
    if (!box) return;
    const parts = box.dataset.plan.split("|");
    const day = data.revisionPlan.days.find(function (d) { return d.date === parts[0]; });
    day.items[Number(parts[1])].done = box.checked;
    saveData();
    renderPlan();
    if (box.checked) toast("Session done ✓ Nice work!");
  });
  // keep the countdown fresh
  setInterval(function () { if (currentUser) { renderNextCard(); renderAttendCard(); } }, 30 * 1000);
}

setupExtras();


/* ---------------------------------------------------------
   21. SHARE, CALENDAR & WELCOME TOUR
   (10) Share your timetable as a QR code or link. Everything
        is packed INTO the link itself, so no server is needed.
   (11) Add your classes to your phone's calendar.
   (14) A short tour for new users.
   --------------------------------------------------------- */
var QR_URL = "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js";
var SHARE_KEY = "studyTrackerSharedTimetable";   // a timetable someone sent you, waiting to be added
var shareLink = "";

// --- Packing the timetable into a short piece of text (and back) ---
function toBase64Url(bytes) {
  let text = "";
  bytes.forEach(function (b) { text += String.fromCharCode(b); });
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(text) {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64 + "===".slice((b64.length + 3) % 4)), function (c) { return c.charCodeAt(0); });
}
// squeeze with the browser's built-in compressor (makes the QR code much simpler)
async function squeeze(bytes, direction) {
  const stream = new Blob([bytes]).stream().pipeThrough(direction === "in" ? new CompressionStream("deflate-raw") : new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function packTimetable() {
  const a = currentAccount();
  const used = {};
  data.timetable.forEach(function (c) { used[c.unit] = true; });
  const payload = {
    v: 1,
    n: a ? (a.name || a.user).split(" ")[0] : "",
    u: data.units.filter(function (u) { return used[u.code]; }).map(function (u) { return [u.code, u.name]; }),
    t: data.timetable.map(function (c) { return [DAY_ORDER.indexOf(c.day), c.unit, c.room, c.start.replace(":", ""), c.end.replace(":", "")]; })
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (window.CompressionStream) return "z" + toBase64Url(await squeeze(bytes, "in"));
  return "j" + toBase64Url(bytes);
}

async function unpackTimetable(text) {
  let bytes = fromBase64Url(text.slice(1));
  if (text[0] === "z") bytes = await squeeze(bytes, "out");
  const p = JSON.parse(new TextDecoder().decode(bytes));
  const t = function (x) { return x.slice(0, 2) + ":" + x.slice(2); };
  return {
    from: p.n || "a classmate",
    units: p.u || [],
    classes: (p.t || []).map(function (c) { return { day: DAY_ORDER[c[0]], unit: c[1], room: c[2], start: t(c[3]), end: t(c[4]) }; })
  };
}

function loadQrLibrary() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = QR_URL;
    script.onload = function () { resolve(window.qrcode); };
    script.onerror = function () { reject(new Error("no internet")); };
    document.head.appendChild(script);
  });
}

async function openShare() {
  if (data.timetable.length === 0) { toast("Add some classes first 🙂"); return; }
  $("shareModal").hidden = false;
  $("qrBox").innerHTML = '<p class="hint">Making your QR code…</p>';
  shareLink = location.origin + location.pathname + "#share=" + await packTimetable();
  $("shareInfo").textContent = data.timetable.length + " classes · " + Object.keys(data.timetable.reduce(function (o, c) { o[c.unit] = 1; return o; }, {})).length + " units";
  $("shareWhatsapp").href = "https://wa.me/?text=" + encodeURIComponent("Here's my class timetable 📚 Open it to add it to your Study Tracker: " + shareLink);
  $("shareNative").hidden = !navigator.share;
  try {
    const qrcode = await loadQrLibrary();
    const qr = qrcode(0, "L");     // 0 = pick the size automatically, "L" = fits the most data
    qr.addData(shareLink);
    qr.make();
    $("qrBox").innerHTML = '<img alt="QR code with your timetable" src="' + qr.createDataURL(6, 2) + '">';
  } catch (error) {
    $("qrBox").innerHTML = '<p class="hint">Couldn\'t make the QR code (no internet?). You can still copy the link below.</p>';
  }
}

// Someone opened a shared link: remember it, and add it once they are logged in
async function catchSharedLink() {
  const m = location.hash.match(/^#share=(.+)$/);
  if (!m) return;
  history.replaceState(null, "", location.pathname);   // remove it from the address bar
  try {
    const shared = await unpackTimetable(m[1]);
    sessionStorage.setItem(SHARE_KEY, JSON.stringify(shared));
    if (!currentUser) {
      $("loginNote").textContent = "📲 " + shared.from + " shared a timetable with you. Log in or create an account to add it.";
      if (!$("signupBox").hidden) toast("📲 " + shared.from + " shared a timetable. Create your account to add it!");
    } else {
      offerSharedTimetable();
    }
  } catch (error) {
    console.log("Shared link:", error);
    toast("That share link looks broken 😕");
  }
}

// Show the shared classes in the "check your classes" window (all ticked)
function offerSharedTimetable() {
  let shared = null;
  try { shared = JSON.parse(sessionStorage.getItem(SHARE_KEY)); } catch (error) {}
  if (!shared) return;
  sessionStorage.removeItem(SHARE_KEY);
  // add the sharer's units first, with their full names (only the ones you don't have)
  importNames = {};
  shared.units.forEach(function (u) { importNames[u[0]] = u[1]; });
  importTarget = "app";
  const groups = {};
  groups["From " + shared.from] = shared.classes.map(function (c) {
    const known = data.units.some(function (u) { return u.code === c.unit; });
    return { day: c.day, unit: c.unit, room: c.room, start: c.start, end: c.end, known: known, raw: "shared" };
  });
  importResult = groups;
  openImportReview();
  // everything is ticked for a shared timetable
  document.querySelectorAll(".import-tick").forEach(function (box) { box.checked = true; });
  updateImportCount();
  $("importReplace").checked = data.timetable.length === 0;
}

// --- (11) CALENDAR ---
// The next date (from today) that falls on a weekday, e.g. the next Wednesday -> "20261202"
function nextDateFor(day) {
  const d = new Date();
  while (DAY_ORDER[(d.getDay() + 6) % 7] !== day) d.setDate(d.getDate() + 1);
  return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}

function calendarFile(weeks) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Study Tracker//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:My classes"];
  const clean = function (text) { return String(text).replace(/[\;,]/g, function (c) { return "\\" + c; }).replace(/\n/g, " "); };
  data.timetable.forEach(function (c) {
    const date = nextDateFor(c.day);
    lines.push("BEGIN:VEVENT", "UID:" + c.id + "@study-tracker", "DTSTAMP:" + stamp,
      "DTSTART:" + date + "T" + c.start.replace(":", "") + "00",
      "DTEND:" + date + "T" + c.end.replace(":", "") + "00",
      "RRULE:FREQ=WEEKLY;COUNT=" + weeks,
      "SUMMARY:" + clean(c.unit + (unitName(c.unit) ? " " + unitName(c.unit) : "")),
      "LOCATION:" + clean(c.room),
      "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:" + clean(c.unit + " in 30 minutes"), "END:VALARM",
      "END:VEVENT");
  });
  // exams and CATs as all-day events
  upcomingExams().forEach(function (t) {
    const date = t.due.replace(/-/g, "");
    lines.push("BEGIN:VEVENT", "UID:" + t.id + "@study-tracker", "DTSTAMP:" + stamp,
      t.time ? "DTSTART:" + date + "T" + t.time.replace(":", "") + "00" : "DTSTART;VALUE=DATE:" + date,
      t.time ? "DURATION:PT2H" : "X-ALL-DAY:TRUE", "SUMMARY:" + clean("📝 " + t.type + ": " + t.title + " (" + unitCode(t.unitId) + ")"),
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + clean(t.title + " tomorrow"), "END:VALARM",
      "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function googleLink(c, weeks) {
  const date = nextDateFor(c.day);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
  return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(c.unit + (unitName(c.unit) ? " " + unitName(c.unit) : "")) +
    "&dates=" + date + "T" + c.start.replace(":", "") + "00/" + date + "T" + c.end.replace(":", "") + "00" +
    "&ctz=" + encodeURIComponent(zone) +
    "&location=" + encodeURIComponent(c.room) +
    "&recur=" + encodeURIComponent("RRULE:FREQ=WEEKLY;COUNT=" + weeks);
}

function renderCalendarList() {
  const weeks = Number($("calWeeks").value);
  const sorted = data.timetable.slice().sort(function (a, b) { return DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.start.localeCompare(b.start); });
  $("calList").innerHTML = sorted.length === 0 ? '<li class="empty">No classes yet</li>' : sorted.map(function (c) {
    return '<li><div class="grow"><strong>' + escapeHTML(c.unit) + '</strong> <span class="meta">' + c.day.slice(0, 3) + " " + formatTime(c.start) + " – " + formatTime(c.end) + "</span></div>" +
      '<a class="btn small ghost" target="_blank" rel="noopener" href="' + googleLink(c, weeks) + '">➕ Google</a></li>';
  }).join("");
}

function openCalendar() {
  if (data.timetable.length === 0) { toast("Add some classes first 🙂"); return; }
  renderCalendarList();
  $("calendarModal").hidden = false;
}

function downloadCalendar() {
  const file = new Blob([calendarFile(Number($("calWeeks").value))], { type: "text/calendar" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "my-classes.ics";
  link.click();
  toast("Calendar file downloaded 📅 Open it to add your classes");
}

// --- (14) WELCOME TOUR ---
var tourSteps = [];
var tourIndex = 0;

function buildTour() {
  const phone = window.innerWidth <= 760;
  const remind = $("remindOn").hidden ? "#remindStatus" : "#remindOn";
  return [
    { target: "#nextCard", title: "⏰ Your next class", text: "This counts down to your next class. It turns orange when it's time to leave, and green while the class is on." },
    { target: ".tiles", title: "🧭 Everything is here", text: "Tap a tile to open a page: units, timetable, tasks, notes, timer, grades and more." },
    { target: remind, title: "🔔 Never miss a class", text: "Turn on reminders to get a message 30 minutes before every class, plus a morning summary." },
    { target: ".nav", title: phone ? "📱 The menu bar" : "📋 The menu", text: "Jump between the main pages from here at any time." },
    { target: "#profileBtn", title: "⚙️ Your profile", text: "Change your name, course and links, or watch this tour again." },
    { target: null, title: "🎉 You're all set!", text: "Tip: on the Timetable page you can upload your timetable (PDF or photo) and share it with classmates by QR code." }
  ];
}

function startTour() {
  goTo("home");
  tourSteps = buildTour();
  tourIndex = 0;
  $("tour").hidden = false;
  showTourStep();
}

function showTourStep() {
  const step = tourSteps[tourIndex];
  const target = step.target ? document.querySelector(step.target) : null;
  $("tourStep").textContent = (tourIndex + 1) + " of " + tourSteps.length;
  $("tourTitle").textContent = step.title;
  $("tourText").textContent = step.text;
  $("tourNext").textContent = tourIndex === tourSteps.length - 1 ? "Let's go 🚀" : "Next →";
  const spot = $("tourSpot"), tip = $("tourTip");
  if (!target || target.offsetParent === null && getComputedStyle(target).position !== "fixed") {
    // no target: spotlight nothing, tip in the middle
    spot.style.cssText = "left:50%;top:50%;width:0;height:0;";
    tip.style.left = Math.max(12, (window.innerWidth - tip.offsetWidth) / 2) + "px";
    tip.style.top = Math.max(12, (window.innerHeight - tip.offsetHeight) / 2) + "px";
    return;
  }
  if (getComputedStyle(target).position !== "fixed") target.scrollIntoView({ block: "center" });
  setTimeout(function () {
    const r = target.getBoundingClientRect();
    const pad = 6;
    spot.style.cssText = "left:" + (r.left - pad) + "px;top:" + (r.top - pad) + "px;width:" + (r.width + pad * 2) + "px;height:" + (r.height + pad * 2) + "px;";
    const tipH = tip.offsetHeight, tipW = tip.offsetWidth;
    let top = r.bottom + pad + 12;
    if (top + tipH > window.innerHeight - 12) top = r.top - pad - 12 - tipH;   // no room below: put it above
    if (top < 12) top = Math.max(12, (window.innerHeight - tipH) / 2);
    tip.style.top = top + "px";
    tip.style.left = Math.min(window.innerWidth - tipW - 12, Math.max(12, r.left + r.width / 2 - tipW / 2)) + "px";
  }, 250);
}

function endTour() {
  $("tour").hidden = true;
  if (currentUser) { data.tourDone = true; saveData(); }
}

// Runs after you log in or sign up
function afterEnter() {
  setTimeout(function () {
    if (sessionStorage.getItem(SHARE_KEY)) offerSharedTimetable();
    else if (!data.tourDone) startTour();
  }, 700);
}

function setupShareAndTour() {
  $("shareBtn").addEventListener("click", openShare);
  $("shareClose").addEventListener("click", function () { $("shareModal").hidden = true; });
  $("shareCopy").addEventListener("click", async function () {
    try { await navigator.clipboard.writeText(shareLink); toast("Link copied 📋 Paste it in a chat"); }
    catch (error) { prompt("Copy this link:", shareLink); }
  });
  $("shareNative").addEventListener("click", function () {
    navigator.share({ title: "My timetable", text: "Here's my class timetable 📚", url: shareLink }).catch(function () {});
  });
  $("calendarBtn").addEventListener("click", openCalendar);
  $("calendarClose").addEventListener("click", function () { $("calendarModal").hidden = true; });
  $("calWeeks").addEventListener("change", renderCalendarList);
  $("calDownload").addEventListener("click", downloadCalendar);
  [$("shareModal"), $("calendarModal")].forEach(function (modal) {
    modal.addEventListener("click", function (event) { if (event.target === modal) modal.hidden = true; });
  });

  $("tourNext").addEventListener("click", function () {
    if (tourIndex < tourSteps.length - 1) { tourIndex++; showTourStep(); } else endTour();
  });
  $("tourSkip").addEventListener("click", endTour);
  window.addEventListener("resize", function () { if (!$("tour").hidden) showTourStep(); });
  $("pfTour").addEventListener("click", function () { $("profileModal").hidden = true; startTour(); });

  catchSharedLink();
}

setupShareAndTour();


/* ---------------------------------------------------------
   22. REMINDERS WHEN THE APP IS CLOSED (free "push" notifications)
   Your phone gives the app a private "push address". We send it,
   with your timetable and tasks, to the reminder server
   (reminder-server/worker.js on Cloudflare, free). Every 5
   minutes the server checks the time and sends a notification
   to your phone, even when the app is closed.
   The server address is set in js/config.js.
   What the server gets: first name, gender, time zone, timetable
   and upcoming tasks. NOT your password, marks or notes.
   --------------------------------------------------------- */
var PUSH_KEY = "studyTrackerPush";       // + ":username" -> "on" when push is set up for this user
var PUSH_ID_KEY = "studyTrackerPushId";  // + ":username" -> random id for this user on this phone
var pushSyncTimer = null;

function pushServerUrl() {
  const url = String(window.PUSH_SERVER_URL || "").trim().replace(/\/+$/, "");
  return /^https:\/\//.test(url) ? url : "";
}
function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
function pushOn() {
  if (!currentUser || !pushServerUrl()) return false;
  try { return localStorage.getItem(PUSH_KEY + ":" + currentUser) === "on"; } catch (error) { return false; }
}
// a random id (32 letters/numbers) for this user on this phone
function pushId() {
  const key = PUSH_ID_KEY + ":" + currentUser;
  let id = null;
  try { id = localStorage.getItem(key); } catch (error) {}
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    try { localStorage.setItem(key, id); } catch (error) {}
  }
  return id;
}

// Talk to the reminder server. Returns the answer, or null if it didn't work.
async function pushRequest(path, body) {
  try {
    const response = await fetch(pushServerUrl() + path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    return await response.json();
  } catch (error) {
    console.log("Reminder server:", error);
    return null;
  }
}

// What the server needs to know to remind you
function pushPayload(subscription) {
  const a = currentAccount() || {};
  return {
    id: pushId(),
    subscription: subscription.toJSON(),
    profile: {
      name: (a.name || a.user || "").split(" ")[0],
      gender: a.gender || "other",
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi"
    },
    classes: data.timetable.map(function (c) {
      return { day: c.day, start: c.start, end: c.end, unit: c.unit, name: unitName(c.unit), room: c.room };
    }),
    tasks: data.tasks.filter(function (t) { return !t.done && daysUntil(t.due) >= 0 && daysUntil(t.due) <= 60; }).map(function (t) {
      return { title: t.title, type: t.type, due: t.due, time: t.time || "", unit: unitCode(t.unitId) };
    })
  };
}

function base64UrlToBytes(text) {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64 + "===".slice((b64.length + 3) % 4)), function (c) { return c.charCodeAt(0); });
}

// Turn on: get the push address from the phone and send it to the server. Returns true if it worked.
async function turnOnPush() {
  if (!pushSupported()) {
    toast("This browser can't get reminders while closed. On iPhone: install the app first (Share → Add to Home Screen).");
    return false;
  }
  if (!confirm("To remind you even when the app is closed, your timetable, upcoming tasks, first name and gender are saved on the app's reminder server (not your password or marks). OK?")) return false;
  try {
    const registration = await navigator.serviceWorker.ready;
    const key = await pushRequest("/key");
    if (!key || !key.publicKey) throw new Error("the reminder server didn't answer");
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(key.publicKey) });
    }
    const result = await pushRequest("/subscribe", pushPayload(subscription));
    if (!result || !result.ok) throw new Error("the reminder server didn't save it");
    localStorage.setItem(PUSH_KEY + ":" + currentUser, "on");
    return true;
  } catch (error) {
    console.log("Push setup:", error);
    toast("😕 Couldn't set up reminders for when the app is closed (" + error.message + "). They'll still work while it's open.");
    return false;
  }
}

async function turnOffPush() {
  if (!pushOn()) return;
  try { localStorage.removeItem(PUSH_KEY + ":" + currentUser); } catch (error) {}
  await pushRequest("/unsubscribe", { id: pushId() });
}

// Send the latest timetable / tasks / name to the server (a few seconds after the last change)
function schedulePushSync() {
  if (!pushOn()) return;
  clearTimeout(pushSyncTimer);
  pushSyncTimer = setTimeout(syncPush, 3000);
}
async function syncPush() {
  if (!pushOn()) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) await pushRequest("/subscribe", pushPayload(subscription));
  } catch (error) {
    console.log("Push sync:", error);
  }
}

// When the app opens: make sure the server has the latest copy
setTimeout(function () { if (pushOn()) syncPush(); }, 5000);
