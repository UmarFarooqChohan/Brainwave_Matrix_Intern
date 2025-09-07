// --- Elements ---
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const timeInput = document.getElementById("timeInput");
const dateInput = document.getElementById("dateInput");
const categoryInput = document.getElementById("categoryInput");
const reminderInput = document.getElementById("reminderInput");
const taskList = document.getElementById("taskList");

const sortBtn = document.getElementById("sortBtn");
const calendarBtn = document.getElementById("calendarBtn");
const showAllBtn = document.getElementById("showAllBtn");
const darkModeBtn = document.getElementById("darkModeBtn");

const searchInput = document.getElementById("searchInput");
const filterCategory = document.getElementById("filterCategory");

const calendarView = document.getElementById("calendarView");
const calendarGrid = document.getElementById("calendarGrid");

// --- State ---
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let selectedDate = new Date().toISOString().split("T")[0]; // today
let sortAscending = true;
let showAll = false;

// --- Helpers ---
function timeToMinutes(t) {
  if (!t) return Number.MAX_SAFE_INTEGER;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function renderTaskItem(task) {
  const li = document.createElement("li");
  li.draggable = true;
  li.dataset.id = task.id;

  const span = document.createElement("span");
  span.className = task.done ? "done" : "";
  span.innerHTML = `<b>[${task.category}]</b> ${task.time} - ${task.text}`;

  const btnDiv = document.createElement("div");

  const doneBtn = document.createElement("button");
  doneBtn.textContent = "✔";
  doneBtn.addEventListener("click", () => toggleTask(task.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.textContent = "❌";
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  btnDiv.appendChild(doneBtn);
  btnDiv.appendChild(deleteBtn);

  li.appendChild(span);
  li.appendChild(btnDiv);

  // drag events
  li.addEventListener("dragstart", dragStart);
  li.addEventListener("dragover", dragOver);
  li.addEventListener("drop", dropTask);

  taskList.appendChild(li);
}

// --- Render Tasks ---
function renderTasks() {
  taskList.innerHTML = "";

  let visibleTasks = showAll ? tasks : tasks.filter(t => t.date === selectedDate);

  // 🔍 Search filter
  const searchTerm = searchInput.value.toLowerCase();
  visibleTasks = visibleTasks.filter(t => t.text.toLowerCase().includes(searchTerm));

  // 📂 Category filter
  if (filterCategory.value !== "all") {
    visibleTasks = visibleTasks.filter(t => t.category === filterCategory.value);
  }

  // 🔃 Sort by date + time
  visibleTasks.sort((a, b) => {
    if (a.date === b.date) {
      const diff = timeToMinutes(a.time) - timeToMinutes(b.time);
      return sortAscending ? diff : -diff;
    }
    return sortAscending ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
  });

  if (showAll) {
    // Group by date
    const grouped = {};
    visibleTasks.forEach(task => {
      if (!grouped[task.date]) grouped[task.date] = [];
      grouped[task.date].push(task);
    });

    Object.keys(grouped).forEach(date => {
      const header = document.createElement("li");
      header.classList.add("date-header");
      if (date === new Date().toISOString().split("T")[0]) {
        header.style.background = "#27ae60"; // Highlight today
      }
      header.textContent = `📅 ${date}`;
      taskList.appendChild(header);

      grouped[date].forEach(task => renderTaskItem(task));
    });
  } else {
    visibleTasks.forEach(task => renderTaskItem(task));
  }
}

// --- Add Task ---
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  if (!dateInput.value) {
    alert("Please select a date!");
    return;
  }

  const newTask = {
    id: Date.now().toString(),
    text: taskInput.value,
    time: timeInput.value,
    date: dateInput.value,
    category: categoryInput.value,
    reminder: reminderInput.value || 0,
    done: false
  };

  tasks.push(newTask);
  localStorage.setItem("tasks", JSON.stringify(tasks));
  setReminder(newTask);
  renderTasks();
  renderCalendar();
  taskForm.reset();
});

// --- Toggle Done ---
function toggleTask(id) {
  tasks = tasks.map(task => task.id === id ? { ...task, done: !task.done } : task);
  localStorage.setItem("tasks", JSON.stringify(tasks));
  renderTasks();
}

// --- Delete Task ---
function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  localStorage.setItem("tasks", JSON.stringify(tasks));
  renderTasks();
  renderCalendar();
}

// --- Sorting ---
sortBtn.addEventListener("click", () => {
  sortAscending = !sortAscending;
  sortBtn.textContent = sortAscending
    ? "🔃 Sort: Earliest First"
    : "🔃 Sort: Latest First";
  renderTasks();
});

// --- Show All / By Date ---
showAllBtn.addEventListener("click", () => {
  showAll = !showAll;
  showAllBtn.textContent = showAll
    ? "📅 Show by Date"
    : "📋 Show All Tasks";
  renderTasks();
});

// --- Calendar Toggle ---
calendarBtn.addEventListener("click", () => {
  calendarView.classList.toggle("hidden");
  renderCalendar();
});

// --- Dark Mode ---
if (localStorage.getItem("darkMode") === "enabled") {
  document.body.classList.add("dark-mode");
  darkModeBtn.textContent = "☀️ Light Mode";
}

darkModeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  if (document.body.classList.contains("dark-mode")) {
    localStorage.setItem("darkMode", "enabled");
    darkModeBtn.textContent = "☀️ Light Mode";
  } else {
    localStorage.setItem("darkMode", "disabled");
    darkModeBtn.textContent = "🌙 Dark Mode";
  }
});

// --- Reminders with System Notifications ---
function setReminder(task) {
  if (!task.reminder || !task.time || !task.date) return;

  const [hours, minutes] = task.time.split(":").map(Number);
  const taskTime = new Date(task.date);
  taskTime.setHours(hours, minutes, 0, 0);

  const reminderTime = taskTime.getTime() - task.reminder * 60000;
  const now = Date.now();

  if (reminderTime > now) {
    const delay = reminderTime - now;
    setTimeout(() => {
      showNotification(task);
    }, delay);
  }
}

function showNotification(task) {
  if (Notification.permission === "granted") {
    new Notification("⏰ Reminder", {
      body: `${task.text} (${task.category}) at ${task.time}`,
      icon: "https://cdn-icons-png.flaticon.com/512/1827/1827370.png"
    });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then(permission => {
      if (permission === "granted") {
        showNotification(task);
      }
    });
  }
}

// --- Drag & Drop ---
let dragSrcId = null;
function dragStart(e) { dragSrcId = this.dataset.id; }
function dragOver(e) { e.preventDefault(); this.classList.add("drag-over"); }
function dropTask(e) {
  const dragTargetId = this.dataset.id;
  if (!dragSrcId || !dragTargetId) return;

  const dragIndex = tasks.findIndex(t => t.id === dragSrcId);
  const targetIndex = tasks.findIndex(t => t.id === dragTargetId);

  const [draggedTask] = tasks.splice(dragIndex, 1);
  tasks.splice(targetIndex, 0, draggedTask);

  localStorage.setItem("tasks", JSON.stringify(tasks));
  renderTasks();
}

// --- Calendar Rendering ---
function renderCalendar() {
  calendarGrid.innerHTML = "";
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();

  const startDay = firstDay.getDay();
  for (let i = 0; i < startDay; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "day empty";
    calendarGrid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement("div");
    const dateStr = new Date(year, month, day).toISOString().split("T")[0];
    cell.className = "day";
    if (dateStr === new Date().toISOString().split("T")[0]) {
      cell.classList.add("today");
    }

    const taskCount = tasks.filter(t => t.date === dateStr).length;
    cell.innerHTML = `<strong>${day}</strong> ${taskCount ? `(${taskCount})` : ""}`;

    cell.addEventListener("click", () => {
      selectedDate = dateStr;
      showAll = false;
      renderTasks();
      calendarView.classList.add("hidden");
    });

    calendarGrid.appendChild(cell);
  }
}

// --- Listeners ---
searchInput.addEventListener("input", renderTasks);
filterCategory.addEventListener("change", renderTasks);

// --- Init ---
renderTasks();
renderCalendar();
tasks.forEach(setReminder);
