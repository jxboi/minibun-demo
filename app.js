const form = document.querySelector("#new-todo-form");
const input = document.querySelector("#new-todo");
const list = document.querySelector("#todo-list");
const empty = document.querySelector("#empty");
const count = document.querySelector("#count");
const errorBox = document.querySelector("#error");
const clearButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll("[data-filter]");

const emptyMessages = {
  all: "Nothing to do yet. Add your first to-do above.",
  active: "No active to-dos.",
  completed: "No completed to-dos.",
};

// Static demo: to-dos live in this browser's localStorage, not on a server.
const STORAGE_KEY = "minibun-todo-demo:v1";
const MAX_TITLE_LENGTH = 200;

let todos = [];
let filter = "all";

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && Array.isArray(saved.todos)) return saved;
  } catch {
    // Corrupt or unreadable data starts the demo over.
  }
  return { nextId: 1, todos: [] };
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = !message;
}

function commit(mutate) {
  const data = load();
  const result = mutate(data);
  if (!save(data)) throw new Error("This browser would not save the to-do.");
  todos = data.todos;
  return result;
}

function run(action) {
  try {
    action();
    showError("");
  } catch (err) {
    showError(err.message);
  }
  render();
}

function renderItem(todo) {
  const item = document.createElement("li");
  item.className = "todo";
  item.classList.toggle("done", todo.done);

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.id = `todo-${todo.id}`;
  checkbox.checked = todo.done;
  checkbox.addEventListener("change", () =>
    run(() =>
      commit((data) => {
        const found = data.todos.find((t) => t.id === todo.id);
        if (found) found.done = checkbox.checked;
      }),
    ),
  );

  const label = document.createElement("label");
  label.htmlFor = checkbox.id;
  label.textContent = todo.title;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete";
  remove.textContent = "×";
  remove.setAttribute("aria-label", `Delete "${todo.title}"`);
  remove.addEventListener("click", () =>
    run(() =>
      commit((data) => {
        data.todos = data.todos.filter((t) => t.id !== todo.id);
      }),
    ),
  );

  item.append(checkbox, label, remove);
  return item;
}

function render() {
  const visible = todos.filter((t) =>
    filter === "active" ? !t.done : filter === "completed" ? t.done : true,
  );
  list.replaceChildren(...visible.map(renderItem));

  empty.textContent = emptyMessages[filter];
  empty.hidden = visible.length > 0;

  const left = todos.filter((t) => !t.done).length;
  count.textContent = `${left} ${left === 1 ? "item" : "items"} left`;

  clearButton.disabled = !todos.some((t) => t.done);
  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  run(() => {
    if (title.length > MAX_TITLE_LENGTH) {
      throw new Error(`Title must be at most ${MAX_TITLE_LENGTH} characters.`);
    }
    commit((data) => {
      data.todos.push({
        id: data.nextId,
        title,
        done: false,
        createdAt: new Date().toISOString(),
      });
      data.nextId += 1;
    });
    input.value = "";
  });
});

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
  });
}

clearButton.addEventListener("click", () =>
  run(() =>
    commit((data) => {
      data.todos = data.todos.filter((t) => !t.done);
    }),
  ),
);

// Another tab changed the saved to-dos: show them without a reload.
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) {
    todos = load().todos;
    render();
  }
});

todos = load().todos;
render();
