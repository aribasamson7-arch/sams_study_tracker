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
    11. Welcome screen & login
    12. Lively extras (dark mode, pop-up messages, confetti)
    13. Install as an app (PWA)
    14. Reminders (phone notifications, bro-code style 😂)
    15. Notes (lecture notes saved by unit + reader)
   15b. Exams (exam timetable + revision plan)  NEW
    16. Start the app
   ========================================================= */


/* ---------------------------------------------------------
   1. SAVING & LOADING DATA
   localStorage is a small storage space inside your browser.
   It keeps data even after you close the page.
   It can only store text, so we turn our data into text
   with JSON.stringify() and back with JSON.parse().
   --------------------------------------------------------- */
const STORAGE_KEY = "studyTrackerData";

// What the app starts with the very first time.
// My real units: Year 1 (New Syllabus), Semester 1, 2026/2027.
// Every unit is a core unit ("1C" on the allocation list), so they all count the same (3).
function getDefaultData() {
  return {
    units: [
      { id: makeId(), code: "CIR 101", name: "Discrete Structures I", credits: 3, lecturer: "SMASS", cat: null, exam: null },
      { id: makeId(), code: "CIR 103", name: "Electrical Principles", credits: 3, lecturer: "Mr. Nyabundi", cat: null, exam: null },
      { id: makeId(), code: "CIR 107", name: "Computer Applications", credits: 3, lecturer: "Dr. Vivian", cat: null, exam: null },
      { id: makeId(), code: "CCS 115", name: "Introduction to Networks and Internet Technologies", credits: 3, lecturer: "Dr. Obuhuma", cat: null, exam: null },
      { id: makeId(), code: "CCS 117", name: "Fundamentals of Computing", credits: 3, lecturer: "Mr. Abwao", cat: null, exam: null },
      { id: makeId(), code: "CCS 119", name: "Introduction to Digital Logic", credits: 3, lecturer: "Prof. McOyowo", cat: null, exam: null },
      { id: makeId(), code: "CCS 121", name: "Introduction to Programming", credits: 3, lecturer: "Mr. Adongo", cat: null, exam: null },
      { id: makeId(), code: "MAS 103", name: "Introduction to Probability Theory", credits: 3, lecturer: "SMASS", cat: null, exam: null },
      { id: makeId(), code: "AEN 105", name: "Communication Skills", credits: 3, lecturer: "Online", cat: null, exam: null }
    ],
    tasks: [],
    sessions: [],
    timetable: getDefaultTimetable(),
    exams: [],      // NEW: your exams { unit, date, start, end, venue }
    revision: []    // NEW: revision sessions { unit, date, start, end, done }
  };
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const loaded = JSON.parse(saved);
      // data saved by an older version has no timetable yet: give it the original one
      if (!loaded.timetable) loaded.timetable = getDefaultTimetable();
      // ... and no exams or revision plan yet
      if (!loaded.exams) loaded.exams = [];
      if (!loaded.revision) loaded.revision = [];
      return loaded;
    }
  } catch (error) {
    console.log("Could not load saved data:", error);
  }
  return getDefaultData();
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.log("Could not save data:", error);
  }
}

// "data" holds everything: units, tasks and study sessions.
let data;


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
      "<td>" + (unit.name ? escapeHTML(unit.name) : '<span class="badge soon">Name missing</span>') + "</td>" +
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
  $("unitName").value = unit.name;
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
  data.sessions.push({ id: makeId(), unitId: unitId, minutes: minutes, date: date });
  saveData();
  renderAll();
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

// The original Semester 1 timetable. Used the first time, and by "Restore original timetable".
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
    '<div class="meta">' + (unitName(c.unit)
      ? escapeHTML(unitName(c.unit))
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
}

// Suggest your saved unit codes while you type in the timetable form
function fillTimetableUnits() {
  $("ttUnitList").innerHTML = data.units.map(function (u) {
    return '<option value="' + escapeHTML(u.code) + '">' + escapeHTML(u.name || "") + "</option>";
  }).join("");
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
    if (name && name !== unit.name) unit.name = name;
  } else {
    unit = { id: makeId(), code: code, name: name, credits: 3, lecturer: "", cat: null, exam: null };
    data.units.push(unit);
  }
  return unit;
}

// A unit got a new code: move its classes and saved notes to the new code.
// (Tasks, study sessions and marks use the unit's id, so they follow automatically.)
function renameUnitCode(oldCode, newCode) {
  data.timetable.forEach(function (c) { if (c.unit === oldCode) c.unit = newCode; });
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
      nameBox.value = unit.name;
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

  setupTimetableUpload();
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
  $("ttUnitName").value = unitName(c.unit);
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


/* ---------------------------------------------------------
   7c. UPLOAD A TIMETABLE (Excel or CSV)
   Reads a file from your phone or computer, finds the
   classes in it, shows them to you, and then adds them
   (or replaces your timetable) when you say so.
   --------------------------------------------------------- */
let ttImport = [];   // the classes found in the uploaded file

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

// Show the classes found in the file, with buttons to add them or replace the timetable
function showTtPreview(result, fileName) {
  ttImport = result.found;
  if (ttImport.length === 0) {
    $("ttPreview").innerHTML = '<div class="tt-preview"><p class="tt-warn">No classes found in ' + escapeHTML(fileName) +
      '. Check that it has a day, a unit code and a time for each class (see the two layouts above), or add the classes with "Add a class".</p></div>';
    return;
  }
  const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  ttImport.sort(function (a, b) { return order.indexOf(a.day) - order.indexOf(b.day) || a.start.localeCompare(b.start); });
  const codes = [];
  ttImport.forEach(function (c) { if (codes.indexOf(c.unit) === -1) codes.push(c.unit); });
  const newCodes = codes.filter(function (code) { return !findUnitByCode(code); });
  const noName = codes.filter(function (code) {
    const unit = findUnitByCode(code);
    const nameInFile = ttImport.some(function (c) { return c.unit === code && c.name; });
    return !nameInFile && !(unit && unit.name);
  });

  let rows = "";
  ttImport.forEach(function (c) {
    const name = c.name || unitName(c.unit);
    rows += "<tr><td>" + c.day + "</td><td>" + formatTime(c.start) + " – " + formatTime(c.end) + "</td>" +
      "<td><strong>" + escapeHTML(c.unit) + "</strong> " + (name ? escapeHTML(name) : '<span class="missing">no name</span>') + "</td>" +
      "<td>" + escapeHTML(c.room) + "</td></tr>";
  });
  $("ttPreview").innerHTML = '<div class="tt-preview">' +
    "<h3>Found " + ttImport.length + " class" + (ttImport.length === 1 ? "" : "es") + " in " + escapeHTML(fileName) + "</h3>" +
    (result.skipped ? '<p class="hint">' + result.skipped + " row" + (result.skipped === 1 ? " was" : "s were") + " skipped (no day, unit code or time).</p>" : "") +
    '<div class="scroll"><table class="table"><thead><tr><th>Day</th><th>Time</th><th>Unit</th><th>Venue</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
    (newCodes.length ? '<p class="hint">New units that will be added: ' + escapeHTML(newCodes.join(", ")) + "</p>" : "") +
    (noName.length ? '<p class="tt-warn">These units have no name yet: ' + escapeHTML(noName.join(", ")) + ". After you add them, tap ✎ on one of their classes (or on the Units page) to type the name.</p>" : "") +
    '<div class="modal-buttons">' +
      '<button type="button" class="btn" id="ttImportAdd">Add to my timetable</button>' +
      '<button type="button" class="btn ghost" id="ttImportReplace">Replace my timetable</button>' +
      '<button type="button" class="btn ghost" id="ttImportCancel">Cancel</button>' +
    "</div></div>";
  $("ttImportAdd").addEventListener("click", function () { applyTtImport(false); });
  $("ttImportReplace").addEventListener("click", function () { applyTtImport(true); });
  $("ttImportCancel").addEventListener("click", function () { ttImport = []; $("ttPreview").innerHTML = ""; });
}

function applyTtImport(replace) {
  if (replace && !confirm("Replace your whole timetable with the " + ttImport.length + " classes from the file?")) return;
  if (replace) data.timetable = [];
  let added = 0;
  ttImport.forEach(function (c) {
    const unit = ensureUnit(c.unit, c.name);
    // don't add the same class twice
    const exists = data.timetable.some(function (x) { return x.day === c.day && x.unit === unit.code && x.start === c.start; });
    if (exists) return;
    data.timetable.push({ id: makeId(), day: c.day, unit: unit.code, room: c.room, start: c.start, end: c.end });
    added++;
  });
  saveData();
  ttImport = [];
  $("ttPreview").innerHTML = "";
  showTtOption("add");
  renderAll();
  toast((replace ? "Timetable replaced: " : "Added ") + added + " class" + (added === 1 ? "" : "es") + " ✓");
  $("weekGrid").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Your timetable as a CSV file (opens in Excel), to edit and upload again
function timetableCSV() {
  const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
  const lines = [["Day", "Unit code", "Unit name", "Start", "End", "Venue"].map(q).join(",")];
  data.timetable.slice()
    .sort(function (a, b) { return order.indexOf(a.day) - order.indexOf(b.day) || a.start.localeCompare(b.start); })
    .forEach(function (c) { lines.push([c.day, c.unit, unitName(c.unit), c.start, c.end, c.room].map(q).join(",")); });
  return "﻿" + lines.join("\r\n");    // ﻿ tells Excel the file is UTF-8
}

function setupTimetableUpload() {
  $("ttFile").addEventListener("change", async function () {
    const file = this.files[0];
    if (!file) return;
    $("ttPreview").innerHTML = '<p class="hint">Reading ' + escapeHTML(file.name) + "…</p>";
    try {
      showTtPreview(await readTimetableFile(file), file.name);
    } catch (error) {
      $("ttPreview").innerHTML = '<p class="tt-warn">Couldn\'t read this file (' + escapeHTML(error.message) + "). Try saving it as CSV from Excel.</p>";
    }
    this.value = "";   // so the same file can be chosen again
  });

  $("ttDownload").addEventListener("click", function () {
    const file = new Blob([timetableCSV()], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "my-timetable.csv";
    link.click();
  });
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
  $("homeGreeting").textContent = welcome.text;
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
  $("tileTimer").textContent = (minutes / 60).toFixed(1) + " h studied this week";

  // Grades: the average
  const avg = calculateAverage();
  // Exams: the next exam, or how to start
  const nextExam = sortedExams().filter(examComplete).find(function (e) { return examEndTime(e) > new Date(); });
  $("tileExams").textContent = nextExam
    ? "Next: " + nextExam.unit + " · " + (daysUntil(nextExam.date) === 0 ? "today" : shortDate(nextExam.date)) + " " + formatTime(nextExam.start)
    : data.exams.length ? "All exams done 🎉" : "Upload your exam timetable";

  $("tileGrades").textContent = avg === null ? "Add your marks" : "Average " + avg.toFixed(0) + "% (" + letterGrade(avg) + ")";
}

function setupHome() {
  // give each tile a number so they pop in one after another (see .tile in CSS)
  document.querySelectorAll(".tile").forEach(function (tile, i) {
    tile.style.setProperty("--i", i);
  });

  // the WhatsApp tile uses the same address as the sidebar link
  $("whatsappTile").href = $("whatsappLink").href;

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
        if (!imported.timetable) imported.timetable = getDefaultTimetable();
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
    if (!confirm("This deletes ALL your units, tasks, sessions and marks. Continue?")) return;
    data = getDefaultData();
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
      return { when: i === 0 ? "today" : i === 1 ? "tomorrow (" + day + ")" : "on " + day, cls: classes[0] };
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
    if (coming.length > 1) text += "\n\nAfter that:\n" + coming.slice(1, 5).map(function (e) { return "• " + e.unit + ": " + shortDate(e.date) + " " + formatTime(e.start); }).join("\n");
    const rev = data.revision.filter(function (r) { return !r.done && r.date >= todayString(); }).sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); })[0];
    if (rev) text += "\n\nNext revision: " + rev.unit + ", " + shortDate(rev.date) + " at " + formatTime(rev.start);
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
    return { text: "Your saved notes are on the Notes page 📂 (tap Notes in the menu). New notes and CAT updates from lecturers are on Maseno eLearning.", link: { label: "Open eLearning ↗", url: "https://elearning.maseno.ac.ke/?redirect=0" } };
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
   11. WELCOME SCREEN & LOGIN
   IMPORTANT: there is NO password written in this code.
   The first time, you create your login. Only a scrambled
   version of the password (a "hash") is saved, and only in
   YOUR browser. Anyone can read this code, but they cannot
   find your password in it.

   Note: this is a privacy screen for your device, not bank-
   level security. Your data never leaves your browser anyway.
   --------------------------------------------------------- */
const ACCOUNT_KEY = "studyTrackerAccount";   // where your username + scrambled password are saved
const SESSION_KEY = "studyTrackerLoggedIn";  // remembers you are logged in until you close the tab

// The greeting changes with the time of day
function welcomeMessage() {
  const hour = new Date().getHours();
  if (hour < 5)  return { text: "Why are you up so late?", emoji: "🦉", sub: "Night owl mode. Don't forget to sleep!" };
  if (hour < 12) return { text: "Good morning", emoji: "☀️", sub: "A fresh day to learn something new." };
  if (hour < 17) return { text: "Good afternoon", emoji: "📚", sub: "Keep the momentum going." };
  if (hour < 22) return { text: "Good evening", emoji: "🌙", sub: "A good time to review today's lessons." };
  return { text: "Why are you up so late?", emoji: "🦉", sub: "Night owl mode. Don't forget to sleep!" };
}

// Read the saved account, or null if there isn't one yet
function getAccount() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY));
  } catch (error) {
    return null;
  }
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

// Hide the login screen and show the app
function enterApp(message) {
  try { sessionStorage.setItem(SESSION_KEY, "yes"); } catch (error) {}
  $("loginScreen").classList.add("leaving");            // fade out (see .leaving in CSS)
  setTimeout(function () { $("loginScreen").hidden = true; }, 400);
  document.body.classList.remove("locked");
  $("app").hidden = false;
  renderAll();
  if (message) toast(message);
}

function setupLogin() {
  // Already logged in during this visit? Go straight to the app.
  let loggedIn = false;
  try { loggedIn = sessionStorage.getItem(SESSION_KEY) === "yes"; } catch (error) {}
  if (loggedIn && getAccount()) {
    $("loginScreen").hidden = true;
    document.body.classList.remove("locked");
    $("app").hidden = false;
    return;
  }

  // Greeting + live clock
  const welcome = welcomeMessage();
  $("loginGreeting").textContent = welcome.text;
  $("loginEmoji").textContent = welcome.emoji;
  $("loginSub").textContent = welcome.sub;
  updateLoginClock();
  setInterval(updateLoginClock, 1000);

  const account = getAccount();
  const firstTime = account === null;
  if (firstTime) {
    // First visit on this device: create the login
    $("loginUser").value = "_userissams";
    $("loginPass").autocomplete = "new-password";
    $("loginBtn").textContent = "Create my login →";
    $("loginNote").textContent = "First time on this device: choose your password (at least 6 characters). It is saved only on this device, in scrambled form, never in the website's code.";
    $("forgotBtn").hidden = true;
  } else {
    $("loginUser").value = account.user;
    $("loginNote").textContent = "Your login is saved only on this device.";
  }

  // Show / hide the password
  $("showPass").addEventListener("click", function () {
    const hidden = $("loginPass").type === "password";
    $("loginPass").type = hidden ? "text" : "password";
    this.textContent = hidden ? "Hide" : "Show";
  });

  $("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const user = $("loginUser").value.trim();
    const pass = $("loginPass").value;
    $("loginError").textContent = "";

    if (!window.crypto || !crypto.subtle) {
      $("loginError").textContent = "Your browser can't do this here. Open the site from its https:// link in Chrome or Edge.";
      return;
    }
    const hash = await hashText(user + ":" + pass);

    if (firstTime) {
      if (pass.length < 6) {
        $("loginError").textContent = "Please use at least 6 characters.";
        return;
      }
      try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ user: user, hash: hash })); } catch (error) {}
      enterApp("Login created. Welcome, " + user + "! 🎉");
    } else if (user === account.user && hash === account.hash) {
      enterApp("Welcome back, " + user + "! 👋");
    } else {
      $("loginError").textContent = "Wrong username or password. Try again.";
      $("loginPass").value = "";
      $("loginCard").classList.remove("shake");
      void $("loginCard").offsetWidth;          // restart the shake animation
      $("loginCard").classList.add("shake");
    }
  });

  // Forgot password: remove the saved login (your units, tasks and marks stay)
  $("forgotBtn").addEventListener("click", function () {
    if (!confirm("Reset your login on this device? Your units, tasks and marks are kept. You'll create a new password.")) return;
    try { localStorage.removeItem(ACCOUNT_KEY); } catch (error) {}
    location.reload();
  });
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

const broMessages = {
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
  // 1 hour before the exact time of a CAT / exam / assignment
  taskHourBefore: [
    "⏰ Bro {task} ({unit}) is at {time}. That's {mins} mins from now! Drop everything and GO 🏃‍♂️💨",
    "Msee!! {task} for {unit} at {time} 😳 Only {mins} mins left. Pens, ID, brain. Let's GOOO 🔥"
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
  try { return localStorage.getItem(REMIND_KEY) === "on"; } catch (error) { return false; }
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
  if (!remindersOn() || !data) return;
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
    const list = hour < 9 ? broMessages.earlyClass : hour >= 16 ? broMessages.eveningClass : broMessages.classSoon;
    sendNotification(
      "⏰ " + c.unit + " in " + minsLeft + " min · " + formatTime(c.start),
      fillIn(pick(list), { unit: c.unit, time: formatTime(c.start), room: c.room, mins: minsLeft })
    );
  });

  // NEW: exams (a week before, the day before, the morning of, 1 hour before) and revision sessions
  checkExamReminders(now);

  // 2. CATs, exams and assignments (from 7am, not in the middle of the night 😂)
  if (now.getHours() < 7) return;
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
          fillIn(pick(broMessages.taskHourBefore), { task: t.title, unit: unitCode(t.unitId), time: formatTime(t.time), mins: minsLeft })
        );
      }
    }

    // b) the day before, the morning of, and once a day when overdue
    let list, when;
    if (minsLeft < 0)    { list = broMessages.overdue; when = "OVERDUE"; }
    else if (days === 0) { list = isCat ? broMessages.catToday : broMessages.assignmentToday; when = "TODAY" + at; }
    else if (days === 1) { list = isCat ? broMessages.catTomorrow : broMessages.assignmentTomorrow; when = "tomorrow" + at; }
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
    try { localStorage.setItem(REMIND_KEY, "on"); } catch (error) {}
    showReminderState();
    sendNotification("🔔 Reminders are ON", "Aight bro, I got you 😎 I'll shout at you 30 mins before every class, and remind you about CATs and assignments. No more excuses 😂");
    checkReminders();
  });

  // "Send a test": shows what a class reminder looks like
  $("remindTest").addEventListener("click", function () {
    const next = findNextClass();
    const c = next ? next.cls : { unit: "CCS 121", start: "08:00", room: "LAB 1, 3, 4" };
    sendNotification(
      "⏰ TEST · " + c.unit + " at " + formatTime(c.start),
      fillIn(pick(broMessages.classSoon), { unit: c.unit, time: formatTime(c.start), room: c.room, mins: 30 })
    );
  });

  $("remindOff").addEventListener("click", function () {
    try { localStorage.setItem(REMIND_KEY, "off"); } catch (error) {}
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

function getAllNotes() { return notesDo("readonly", function (store) { return store.getAll(); }); }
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
const CODE_RE_ALL = new RegExp(CODE_RE.source, "g");

// "9.00 a.m." -> "9.00am" (the form parseTime understands)
function tidyTime(text) {
  return text.replace(/\s+/g, "").replace(/([ap])\.?m\.?/i, "$1m");
}

// Find an exam time in a text: "9.00-11.00am" -> { start: "09:00", end: "11:00" }.
// Only a start time ("9:00 AM")? The exam is taken as 2 hours long (guessed: true).
function findExamTime(text) {
  text = removeDates(String(text || "")).replace(CODE_RE_ALL, " ").replace(/noon/gi, "pm");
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
  String(text || "").replace(CODE_RE_ALL, function (all, letters, digits) {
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
  let rest = removeDates(cell.text).replace(CODE_RE_ALL, " ");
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
function sortedExams() { return data.exams.slice().sort(function (a, b) { return examSortKey(a).localeCompare(examSortKey(b)); }); }
function examComplete(e) { return Boolean(e.date && e.start && e.end); }
function examStartTime(e) { return new Date(e.date + "T" + e.start + ":00"); }
function examEndTime(e) { return new Date(e.date + "T" + (e.end || e.start) + ":00"); }

// "Monday 12 January" / "Mon 12 Jan"
function longDate(iso) { return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }); }
function shortDate(iso) { return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); }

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
      "<td>" + (e.date ? shortDate(e.date) : '<span class="missing">no date</span>') + "</td>" +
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
    (clashes.length ? '<p class="tt-warn">⚠️ Clash: ' + escapeHTML(clashes.map(function (e) { return e.unit + " (" + shortDate(e.date) + " " + formatTime(e.start) + ")"; }).join(", ")) + " are at the same time. Tell your department early.</p>" : "") +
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
  $("examList").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ---------- Your simple exam timetable ----------

function renderExams() {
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
    $("examList").innerHTML = '<div class="exam-empty"><span class="big-icon">📝</span>Your exams will show here, one day at a time.</div>';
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
      html += '<div class="exam-item ' + status + '">' +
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
    $("examList").innerHTML = html;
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
  if (ended && redraw) { renderExams(); renderExamBanners(); }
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
      '<span class="eb-meta">' + shortDate(next.date) + " · " + formatTime(next.start) + (next.venue ? " · " + escapeHTML(next.venue) : "") +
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
function makeRevisionPlan(opts) {
  const exams = sortedExams().filter(function (e) { return examComplete(e) && examStartTime(e) > new Date() && e.date > opts.from; });
  if (exams.length === 0) { alert("There are no upcoming exams after " + shortDate(opts.from) + " to plan for."); return; }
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
    const examText = exam ? "Exam " + (exam.date === r.date ? "today" : shortDate(exam.date)) + " at " + formatTime(exam.start) : "";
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
    makeRevisionPlan({
      from: $("planFrom").value,
      time: $("planTime").value,
      length: Number($("planLength").value),
      perUnit: Number($("planPerUnit").value),
      perDay: Number($("planPerDay").value)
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
    body: shortDate(next.date) + " · " + formatTime(next.start) + (next.venue ? " · " + next.venue : "") + " · " +
      left + " paper" + (left === 1 ? "" : "s") + " left\n" + broMessages.countdown[dayNumber % broMessages.countdown.length]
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
        fillIn(pick(broMessages.examsStart), { days: days, count: exams.length }) +
        "\nFirst paper: " + first.unit + " · " + longDate(first.date) + " at " + formatTime(first.start) + (first.venue ? " · " + first.venue : ""));
    }
  }

  exams.forEach(function (e) {
    const minsLeft = Math.round((examStartTime(e) - now) / 60000);
    if (minsLeft <= 0) return;
    const days = daysUntil(e.date);
    const values = { unit: e.unit, time: formatTime(e.start), room: e.venue || "the venue", mins: minsLeft };
    let key = null, title, list;
    if (minsLeft <= 60) { key = "exam:" + e.id + ":hour"; title = "⏰ " + e.unit + " exam in " + minsLeft + " min"; list = broMessages.examHour; }
    else if (days === 0 && hour >= 6) { key = "exam:" + e.id + ":today"; title = "📝 " + e.unit + " exam TODAY · " + formatTime(e.start); list = broMessages.examToday; }
    else if (days === 1 && hour >= 7) { key = "exam:" + e.id + ":tomorrow"; title = "📝 " + e.unit + " exam tomorrow · " + formatTime(e.start); list = broMessages.examTomorrow; }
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
      fillIn(pick(broMessages.revisionNow), { unit: r.unit, time: formatTime(r.start), mins: minsLeft }) +
      (exam ? "\nExam: " + shortDate(exam.date) + " at " + formatTime(exam.start) : ""));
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
  renderExams();
  renderExamBanners();
}

// Redraw the timetable every minute so "Now" and faded classes stay correct
setInterval(function () {
  renderTimetable();
  renderTodayClasses();
  renderExams();      // keeps the exam list up to date
  renderExamBanners();
}, 60 * 1000);
setInterval(function () { tickCountdowns(true); }, 1000);   // the exam countdowns tick every second

data = loadData();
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
setupLogin();   // shows the welcome screen (or goes straight in if already logged in)
