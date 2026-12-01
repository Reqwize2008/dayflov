const form = document.getElementById('form');
const textInput = document.getElementById('text');
const errorEl = document.getElementById('error');
const list = document.getElementById('list');
const emptyEl = document.getElementById('empty');
const todayEl = document.getElementById('today');
const counterEl = document.getElementById('counter');
const filterBtns = document.querySelectorAll('.filters button');

let todos = [];
let filter = 'all';

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.hidden = !msg;
  if (msg) setTimeout(() => (errorEl.hidden = true), 3000);
}

function addTodo(text) {
  text = text.trim();
  if (!text) return showError('Введите текст задачи.');
  todos.push({ id: Date.now(), text, done: false });
  render();
}

function toggleTodo(id) {
  const t = todos.find(t => t.id === id);
  if (t) {
    t.done = !t.done;
    render();
  }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  render();
}

function render() {
  list.innerHTML = '';

  const visible = todos.filter(t =>
    filter === 'all' ? true : filter === 'active' ? !t.done : t.done
  );

  visible.forEach(t => {
    const li = document.createElement('li');
    if (t.done) li.classList.add('done');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = t.done;
    check.addEventListener('change', () => toggleTodo(t.id));

    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = t.text;

    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '✕';
    del.addEventListener('click', () => deleteTodo(t.id));

    li.append(check, title, del);
    list.append(li);
  });

  emptyEl.hidden = visible.length > 0;

  const left = todos.filter(t => !t.done).length;
  counterEl.textContent = `Осталось: ${left} из ${todos.length}`;

  filterBtns.forEach(b =>
    b.classList.toggle('active', b.dataset.filter === filter)
  );
}

form.addEventListener('submit', e => {
  e.preventDefault();
  addTodo(textInput.value);
  textInput.value = '';
  textInput.focus();
});

filterBtns.forEach(b =>
  b.addEventListener('click', () => {
    filter = b.dataset.filter;
    render();
  })
);

todayEl.textContent = new Date().toLocaleDateString('ru-RU', {
  weekday: 'long', day: 'numeric', month: 'long',
});
render();
