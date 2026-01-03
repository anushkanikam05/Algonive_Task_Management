// ================= USER AUTHENTICATION =================
function signup() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const pass = document.getElementById('signupPass').value.trim();

  if (!name || !email || !pass) return alert("Please fill all fields");

  let users = JSON.parse(localStorage.getItem('users') || '[]');
  if (users.find(u => u.email === email)) return alert("Email already exists");

  users.push({ name, email, pass });
  localStorage.setItem('users', JSON.stringify(users));
  alert("Sign-up successful!");
  showLogin();
}

function login() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value.trim();

  let users = JSON.parse(localStorage.getItem('users') || '[]');
  let user = users.find(u => u.email === email && u.pass === pass);

  if (!user) return alert("Invalid credentials");

  localStorage.setItem('currentUser', JSON.stringify(user));
  localStorage.removeItem('loginNotified'); // reset for fresh login
  initTaskSection();
}

function logout() {
  localStorage.removeItem('currentUser');
  document.getElementById('taskSection').style.display = "none";
  document.getElementById('authSection').style.display = "block";
}

function showLogin() {
  document.getElementById('signupForm').style.display = "none";
  document.getElementById('loginForm').style.display = "block";
}

function showSignup() {
  document.getElementById('loginForm').style.display = "none";
  document.getElementById('signupForm').style.display = "block";
}

// ================= INITIALIZE DASHBOARD =================
function initTaskSection() {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (!user) return;

  document.getElementById('authSection').style.display = "none";
  document.getElementById('taskSection').style.display = "block";
  document.getElementById('userName').innerText = user.name;

  // Show welcome popup once per login
  if (!localStorage.getItem('loginNotified')) {
    showNotification(`Welcome ${user.name}! 👋`);
    localStorage.setItem('loginNotified', 'yes');
  }

  renderTasks();
  checkDueTasks(); // only show due notifications once
}

// ================= ADD TASK =================
function addTask(e) {
  e.preventDefault();

  const title = document.getElementById('taskTitle').value.trim();
  const assignee = document.getElementById('taskAssignee').value.trim();
  const dueDate = document.getElementById('taskDueDate').value;
  const status = document.getElementById('taskStatus').value;

  if (!title || !assignee || !dueDate) return;

  let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  tasks.push({ title, assignee, dueDate, status, notified: false }); // add notified flag
  localStorage.setItem('tasks', JSON.stringify(tasks));

  showNotification(`Task "${title}" assigned to ${assignee}`);
  if (status === "Completed") showNotification(`Task "${title}" marked as Completed ✅`);

  document.getElementById('taskForm').reset();
  renderTasks();
}

// ================= RENDER TASKS =================
function renderTasks() {
  const tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  const taskList = document.getElementById('taskList');
  taskList.innerHTML = "";

  const filterStatus = document.getElementById('filterStatus').value;
  const filterAssignee = document.getElementById('filterAssignee').value.trim().toLowerCase();

  const today = new Date();
  today.setHours(0,0,0,0);

  let filteredTasks = tasks.filter(t => {
    const statusMatch = filterStatus === "All" || t.status === filterStatus;
    const assigneeMatch = !filterAssignee || t.assignee.toLowerCase().includes(filterAssignee);
    return statusMatch && assigneeMatch;
  });

  // Update summary
  const total = filteredTasks.length;
  const completed = filteredTasks.filter(t => t.status === "Completed").length;
  const overdue = filteredTasks.filter(t => new Date(t.dueDate) < today && t.status !== "Completed").length;

  document.getElementById('totalTasks').innerText = total;
  document.getElementById('completedTasks').innerText = completed;
  document.getElementById('overdueTasks').innerText = overdue;

  document.getElementById('progressFill').style.width =
    total === 0 ? "0%" : Math.round((completed / total) * 100) + "%";

  // Render cards
  filteredTasks.forEach((task, index) => {
    const card = document.createElement('div');
    card.className = `taskCard ${task.status}`;
    if (new Date(task.dueDate) < today && task.status !== "Completed") card.classList.add('overdue');
    card.setAttribute('draggable', true);
    card.setAttribute('data-index', index);

    card.innerHTML = `
      <div>
        <strong>${task.title}</strong><br>
        Assigned to: ${task.assignee}<br>
        Due: <span>${task.dueDate}</span><br>
        Status: ${task.status}
      </div>
      <div>
        <button class="edit" onclick="editTask(${index})">Edit</button>
        <button class="delete" onclick="deleteTask(${index})">Delete</button>
      </div>
    `;

    taskList.appendChild(card);
  });

  enableDragDrop();
}

// ================= DELETE TASK =================
function deleteTask(index) {
  let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  tasks.splice(index, 1);
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
}

// ================= EDIT TASK =================
function editTask(index) {
  let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  const task = tasks[index];

  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskAssignee').value = task.assignee;
  document.getElementById('taskDueDate').value = task.dueDate;
  document.getElementById('taskStatus').value = task.status;

  deleteTask(index);
}

// ================= DRAG & DROP =================
function enableDragDrop() {
  const taskList = document.getElementById('taskList');
  let dragged;

  taskList.querySelectorAll('.taskCard').forEach(card => {
    card.addEventListener('dragstart', e => { dragged = card; });
    card.addEventListener('dragover', e => e.preventDefault());
    card.addEventListener('drop', e => {
      e.preventDefault();
      if(dragged === card) return;
      let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
      const fromIndex = parseInt(dragged.getAttribute('data-index'));
      const toIndex = parseInt(card.getAttribute('data-index'));
      tasks.splice(toIndex, 0, tasks.splice(fromIndex, 1)[0]);
      localStorage.setItem('tasks', JSON.stringify(tasks));
      renderTasks();
    });
  });
}

// ================= DEADLINE REMINDERS =================
function checkDueTasks() {
  let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  const today = new Date();
  today.setHours(0,0,0,0);

  tasks.forEach(task => {
    if (task.notified) return; // skip already notified tasks
    const due = new Date(task.dueDate);
    due.setHours(0,0,0,0);
    if(due.getTime() === today.getTime() && task.status !== "Completed") {
      showNotification(`Reminder: "${task.title}" is due today! ⏰`);
      task.notified = true;
    }
  });

  localStorage.setItem('tasks', JSON.stringify(tasks));
}

// ================= NOTIFICATIONS =================
function showNotification(msg) {
  const popup = document.createElement('div');
  popup.className = 'notification-popup';
  popup.innerText = msg;
  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 4000);
}




