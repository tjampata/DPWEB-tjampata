const COOKIE_NAME = "ft_todo_list";
const ftList = document.getElementById("ft_list");
const newBtn = document.getElementById("new-btn");

function setCookie(name, value, days) {
    const maxAge = days ? `; max-age=${days * 86400}` : "";
    document.cookie = `${name}=${encodeURIComponent(value)}${maxAge}; path=/; SameSite=Lax`;
}

function getCookie(name) {
    const cookies = document.cookie ? document.cookie.split("; ") : [];
    for (const cookie of cookies) {
        const eqIndex = cookie.indexOf("=");
        if (eqIndex === -1) continue;
        const key = cookie.slice(0, eqIndex);
        if (key === name) {
            return decodeURIComponent(cookie.slice(eqIndex + 1));
        }
    }
    return null;
}

function saveTodosToCookie() {
    const items = Array.from(ftList.querySelectorAll(".todo-item")).map(
        (el) => el.textContent
    );
    setCookie(COOKIE_NAME, JSON.stringify(items), 30);
}

function createTodoElement(text) {
    const item = document.createElement("div");
    item.className = "todo-item";
    item.textContent = text;

    item.addEventListener("click", function () {
        const shouldDelete = confirm("Do you want to remove this to-do item?");
        if (shouldDelete) {
            item.remove();
            saveTodosToCookie();
        }
    });

    return item;
}

function addTodoTop(text, shouldSave = true) {
    const cleanText = text.trim();
    if (!cleanText) return;

    const item = createTodoElement(cleanText);
    ftList.prepend(item);

    if (shouldSave) {
        saveTodosToCookie();
    }
}

function loadTodosFromCookie() {
    const raw = getCookie(COOKIE_NAME);
    if (!raw) return;

    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return;
        for (let i = parsed.length - 1; i >= 0; i--) {
            if (typeof parsed[i] === "string" && parsed[i].trim() !== "") {
                addTodoTop(parsed[i], false);
            }
        }
    } catch (e) {
        // Ignore malformed cookie
    }
}

newBtn.addEventListener("click", function () {
    const input = prompt("Enter a new TO DO:");
    if (input !== null && input.trim() !== "") {
        addTodoTop(input, true);
    }
});

loadTodosFromCookie();
