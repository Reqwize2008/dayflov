const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskDate = document.getElementById("taskDate");
const taskPriority = document.getElementById("taskPriority");
const formError = document.getElementById("formError");

const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const filterButtons = document.querySelectorAll(".filter-btn");

const taskList = document.getElementById("taskList");
const emptyMessage = document.getElementById("emptyMessage");
const taskCounter = document.getElementById("taskCounter");
const clearDoneButton = document.getElementById("clearDone");

const progressFill = document.getElementById("progressFill");
const progressText = document.getElementById("progressText");

const exportButton = document.getElementById("exportBtn");
const importInput = document.getElementById("importInput");
const themeButton = document.getElementById("themeBtn");

//Данные
let tasks = [];
let currentFilter = "all";

//Сохранение и загрузка
function saveTasks() {
  localStorage.setItem("dayflowTasks", JSON.stringify(tasks));
}

function loadTasks() {
  const saved = localStorage.getItem("dayflowTasks");

  if (saved !== null) {
    try {
      tasks = JSON.parse(saved);
    } catch (error) {
      tasks = [];
      showError("Не удалось загрузить сохранённые задачи.");
    }
  }
}

//Вспомогательные функции
function showError(message) {
  formError.textContent = message;
}

//Защита
function escapeHtml(text) {
  let result = text;
  result = result.replace(/&/g, "&amp;");
  result = result.replace(/</g, "&lt;");
  result = result.replace(/>/g, "&gt;");
  result = result.replace(/"/g, "&quot;");
  return result;
}

function getPriorityName(priority) {
  if (priority === "high") {
    return "Высокий";
  }
  if (priority === "low") {
    return "Низкий";
  }
  return "Средний";
}

function getPriorityNumber(priority) {
  if (priority === "high") {
    return 3;
  }
  if (priority === "medium") {
    return 2;
  }
  return 1;
}

function formatDate(value) {
  // Старый формат без времени: 2026-12-12
  if (value.length === 10) {
    const oldDate = new Date(value + "T00:00:00");
    return oldDate.toLocaleDateString("ru-RU");
  }

  //формат с временем
  const date = new Date(value);
  const dayText = date.toLocaleDateString("ru-RU");
  const timeText = date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit"
  });

  return dayText + " " + timeText;
}

function isOverdue(task) {
  if (task.deadline === "" || task.completed === true) {
    return false;
  }

  let deadline;

  if (task.deadline.length === 10) {
    // Если время не указано, задача действует до конца дня
    deadline = new Date(task.deadline + "T23:59:59");
  } else {
    deadline = new Date(task.deadline);
  }

  const now = new Date();

  if (deadline < now) {
    return true;
  }
  return false;
}

//Отбор задач
function getVisibleTasks() {
  const result = [];
  const search = searchInput.value.trim().toLowerCase();

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];

    if (currentFilter === "active" && task.completed === true) {
      continue;
    }
    if (currentFilter === "done" && task.completed === false) {
      continue;
    }
    if (search !== "" && task.text.toLowerCase().indexOf(search) === -1) {
      continue;
    }

    result.push(task);
  }

  if (sortSelect.value === "deadline") {
    result.sort(function (a, b) {
      if (a.deadline === "") {
        return 1;
      }
      if (b.deadline === "") {
        return -1;
      }
      return new Date(a.deadline) - new Date(b.deadline);
    });
  }

  if (sortSelect.value === "priority") {
    result.sort(function (a, b) {
      return getPriorityNumber(b.priority) - getPriorityNumber(a.priority);
    });
  }

  return result;
}

//Показ задач
function renderTasks() {
  const visibleTasks = getVisibleTasks();
  let html = "";

  for (let i = 0; i < visibleTasks.length; i++) {
    const task = visibleTasks[i];

    let itemClass = "task-item";
    if (task.completed === true) {
      itemClass = itemClass + " done";
    }
    if (isOverdue(task) === true) {
      itemClass = itemClass + " overdue";
    }

    let checked = "";
    if (task.completed === true) {
      checked = "checked";
    }

    let deadlineHtml = "";
    if (task.deadline !== "") {
      if (isOverdue(task) === true) {
        deadlineHtml = '<span class="badge overdue">Просрочено: ' + formatDate(task.deadline) + "</span>";
      } else {
        deadlineHtml = '<span class="badge">До ' + formatDate(task.deadline) + "</span>";
      }
    }

    html = html + '<li class="' + itemClass + '">';
    html = html + '<input type="checkbox" ' + checked + ' onclick="toggleTask(' + task.id + ')">';
    html = html + '<div class="task-content">';
    html = html + '<p class="task-title" title="Двойной клик — редактировать" ondblclick="editTask(' + task.id + ')">' + escapeHtml(task.text) + "</p>";
    html = html + '<div class="task-meta">';
    html = html + '<span class="badge ' + task.priority + '">' + getPriorityName(task.priority) + "</span>";
    html = html + deadlineHtml;
    html = html + "</div>";
    html = html + "</div>";
    html = html + '<button class="delete-btn" title="Удалить задачу" onclick="deleteTask(' + task.id + ')">×</button>';
    html = html + "</li>";
  }

  taskList.innerHTML = html;

  if (visibleTasks.length === 0) {
    emptyMessage.style.display = "block";
  } else {
    emptyMessage.style.display = "none";
  }

  updateStats();
}

//Счётчик
function updateStats() {
  const total = tasks.length;
  let done = 0;

  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].completed === true) {
      done = done + 1;
    }
  }

  let percent = 0;
  if (total > 0) {
    percent = Math.round((done / total) * 100);
  }

  taskCounter.textContent = "Всего задач: " + total + ", готово: " + done;
  progressFill.style.width = percent + "%";
  progressText.textContent = done + " из " + total + " задач";
}

//Действия с задачами
function addTask(event) {
  event.preventDefault();

  const text = taskInput.value.trim();

  if (text === "") {
    showError("Введите текст задачи.");
    return;
  }

  if (text.length > 100) {
    showError("Текст задачи не должен превышать 100 символов.");
    return;
  }

  const newTask = {
    id: Date.now(),
    text: text,
    deadline: taskDate.value,
    priority: taskPriority.value,
    completed: false
  };

  tasks.unshift(newTask);
  saveTasks();
  renderTasks();

  taskInput.value = "";
  taskDate.value = "";
  taskPriority.value = "medium";
  showError("");
}

function toggleTask(id) {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      tasks[i].completed = !tasks[i].completed;
    }
  }

  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  const newTasks = [];

  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id !== id) {
      newTasks.push(tasks[i]);
    }
  }

  tasks = newTasks;
  saveTasks();
  renderTasks();
}

function editTask(id) {
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].id === id) {
      let newText = prompt("Измените задачу:", tasks[i].text);

      if (newText === null) {
        return;
      }

      newText = newText.trim();

      if (newText === "") {
        showError("Текст задачи не может быть пустым.");
        return;
      }

      if (newText.length > 100) {
        showError("Текст задачи не должен превышать 100 символов.");
        return;
      }

      tasks[i].text = newText;
      showError("");
    }
  }

  saveTasks();
  renderTasks();
}

function clearDoneTasks() {
  const newTasks = [];

  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].completed === false) {
      newTasks.push(tasks[i]);
    }
  }

  tasks = newTasks;
  saveTasks();
  renderTasks();
}

//Фильтры
function setFilter() {
  for (let i = 0; i < filterButtons.length; i++) {
    filterButtons[i].className = "filter-btn";
  }

  this.className = "filter-btn active";
  currentFilter = this.getAttribute("data-filter");
  renderTasks();
}

//Экспорт и импорт
function exportTasks() {
  if (tasks.length === 0) {
    showError("Нет задач для экспорта.");
    return;
  }

  const data = JSON.stringify(tasks, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = "dayflow-tasks.json";
  link.click();
  showError("");
}

function importTasks(event) {
  const file = event.target.files[0];

  if (file === undefined) {
    return;
  }

  const reader = new FileReader();

  reader.onload = function () {
    try {
      const imported = JSON.parse(reader.result);

      if (Array.isArray(imported) === false) {
        throw new Error("Неверный формат файла");
      }

      for (let i = 0; i < imported.length; i++) {
        if (typeof imported[i].text !== "string") {
          throw new Error("Неверная структура задач");
        }
        if (!imported[i].id) {
          imported[i].id = Date.now() + i;
        }
        if (!imported[i].priority) {
          imported[i].priority = "medium";
        }
        if (!imported[i].deadline) {
          imported[i].deadline = "";
        }
        imported[i].completed = imported[i].completed === true;
      }

      tasks = imported;
      saveTasks();
      renderTasks();
      showError("");
    } catch (error) {
      showError("Не удалось импортировать файл JSON.");
    }

    importInput.value = "";
  };

  reader.readAsText(file);
}

//Тема оформления
function applyTheme(theme) {
  if (theme === "light") {
    document.body.className = "light";
    themeButton.textContent = "Тёмная тема";
  } else {
    document.body.className = "";
    themeButton.textContent = "Светлая тема";
  }
}

function toggleTheme() {
  if (localStorage.getItem("dayflowTheme") === "light") {
    localStorage.setItem("dayflowTheme", "dark");
    applyTheme("dark");
  } else {
    localStorage.setItem("dayflowTheme", "light");
    applyTheme("light");
  }
}

//Подключение событий
taskForm.addEventListener("submit", addTask);
searchInput.addEventListener("input", renderTasks);
sortSelect.addEventListener("change", renderTasks);
clearDoneButton.addEventListener("click", clearDoneTasks);
exportButton.addEventListener("click", exportTasks);
importInput.addEventListener("change", importTasks);
themeButton.addEventListener("click", toggleTheme);

for (let i = 0; i < filterButtons.length; i++) {
  filterButtons[i].addEventListener("click", setFilter);
}

//Запуск
applyTheme(localStorage.getItem("dayflowTheme"));
loadTasks();
renderTasks();
