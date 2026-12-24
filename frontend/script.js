/* ===== CAFA Full-Stack App — Vanilla JS ===== */

const API = ""; // same origin

// ─── Token helpers ───────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem("cafa_token");
}

function setAuth(token, user) {
  localStorage.setItem("cafa_token", token);
  localStorage.setItem("cafa_user", JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem("cafa_token");
  localStorage.removeItem("cafa_user");
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("cafa_user"));
  } catch {
    return null;
  }
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(API + path, { ...options, headers });
  if (res.status === 204) return null;

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!res.ok) {
    const msg = data?.detail || (typeof data === "string" ? data : "Ошибка запроса");
    const err = new Error(Array.isArray(msg) ? msg.map((m) => m.msg || m).join("; ") : msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

// ─── Toast ───────────────────────────────────────────────────────────────────

function showToast(message, isError = false) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("error", isError);
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 3200);
}

// ─── Auth UI ─────────────────────────────────────────────────────────────────

function renderAuthArea() {
  const area = document.getElementById("auth-area");
  if (!area) return;
  const user = getStoredUser();

  // Clear safely
  while (area.firstChild) area.removeChild(area.firstChild);

  if (user) {
    const badge = document.createElement("span");
    badge.className = "user-badge";
    badge.textContent = user.username;

    const logoutBtn = document.createElement("button");
    logoutBtn.type = "button";
    logoutBtn.className = "btn btn-outline btn-sm";
    logoutBtn.textContent = "Выйти";
    logoutBtn.addEventListener("click", () => {
      clearAuth();
      showToast("Вы вышли из аккаунта");
      renderAuthArea();
      if (typeof onAuthChange === "function") onAuthChange();
    });

    area.appendChild(badge);
    area.appendChild(logoutBtn);
  } else {
    const loginBtn = document.createElement("button");
    loginBtn.type = "button";
    loginBtn.className = "btn btn-primary btn-sm";
    loginBtn.textContent = "Войти";
    loginBtn.addEventListener("click", openAuthModal);
    area.appendChild(loginBtn);
  }
}

function openAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (modal) modal.classList.add("open");
}

function closeAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (modal) modal.classList.remove("open");
  const err = document.getElementById("auth-error");
  if (err) {
    err.classList.remove("show");
    err.textContent = "";
  }
}

function initAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (!modal) return;

  modal.querySelectorAll(".modal-close").forEach((btn) => {
    btn.addEventListener("click", closeAuthModal);
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeAuthModal();
  });

  // Tabs
  modal.querySelectorAll("[data-auth-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      modal.querySelectorAll("[data-auth-tab]").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const isLogin = tab.dataset.authTab === "login";
      document.getElementById("login-form").style.display = isLogin ? "" : "none";
      document.getElementById("register-form").style.display = isLogin ? "none" : "";
      const err = document.getElementById("auth-error");
      if (err) {
        err.classList.remove("show");
        err.textContent = "";
      }
    });
  });

  // Login
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("auth-error");
      try {
        const data = await api("/api/login", {
          method: "POST",
          body: JSON.stringify({
            username: document.getElementById("login-username").value.trim(),
            password: document.getElementById("login-password").value,
          }),
        });
        setAuth(data.access_token, data.user);
        closeAuthModal();
        renderAuthArea();
        showToast(`Добро пожаловать, ${data.user.username}!`);
        if (typeof onAuthChange === "function") onAuthChange();
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message;
          errEl.classList.add("show");
        }
      }
    });
  }

  // Register
  const regForm = document.getElementById("register-form");
  if (regForm) {
    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("auth-error");
      try {
        const data = await api("/api/register", {
          method: "POST",
          body: JSON.stringify({
            username: document.getElementById("reg-username").value.trim(),
            email: document.getElementById("reg-email").value.trim(),
            password: document.getElementById("reg-password").value,
          }),
        });
        setAuth(data.access_token, data.user);
        closeAuthModal();
        renderAuthArea();
        showToast(`Аккаунт создан. Привет, ${data.user.username}!`);
        if (typeof onAuthChange === "function") onAuthChange();
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message;
          errEl.classList.add("show");
        }
      }
    });
  }
}

// ─── Burger ──────────────────────────────────────────────────────────────────

function initBurger() {
  const burger = document.querySelector(".burger");
  const nav = document.querySelector(".nav");
  const overlay = document.querySelector(".nav-overlay");
  if (!burger || !nav) return;

  function closeMenu() {
    burger.classList.remove("open");
    nav.classList.remove("open");
    if (overlay) overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  burger.addEventListener("click", () => {
    const isOpen = burger.classList.toggle("open");
    nav.classList.toggle("open", isOpen);
    if (overlay) overlay.classList.toggle("open", isOpen);
    document.body.style.overflow = isOpen ? "hidden" : "";
  });

  if (overlay) overlay.addEventListener("click", closeMenu);
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
}

// ─── Cycle modals (index) ────────────────────────────────────────────────────

const cycleData = {
  "01": {
    title: "Обустройство фермы",
    desc: "Поверхность мира CAFA — безопасная зона, где вы строите и развиваете ферму. Редкие подземные культуры требуют особого ухода.",
    list: [
      "Посадка семян: Глубинный корень, Кристальный мох, Пещерный перец",
      "Уход: полив, удобрение рудной пылью, защита грядок",
      "Сбор урожая для крафта зелий и еды",
      "Разблокировка новых участков фермы",
    ],
  },
  "02": {
    title: "Спуск в пещеры",
    desc: "Каждый спуск — процедурно генерируемый лабиринт. Чем глубже, тем богаче руда и опаснее существа.",
    list: [
      "Верхние гроты — безопасный старт",
      "Кристальные шахты — редкие кристаллы",
      "Лавовые глубины — высокоуровневые ресурсы",
      "Тайники, алтари и секретные проходы",
    ],
  },
  "03": {
    title: "Фарм мобов",
    desc: "Пещерные обитатели — главный источник опыта и редкого лута.",
    list: [
      "Слизни — слизь и ядовитые железы",
      "Каменные големы — руда и осколки",
      "Пещерные летучие мыши — мембраны",
      "Редкий лут для улучшения фермы",
    ],
  },
  "04": {
    title: "Крафт и снаряжение",
    desc: "На станках фермы переплавляете руду и комбинируете с урожаем.",
    list: [
      "Кузница: оружие и инструменты",
      "Алхимический стол: зелья",
      "Верстак: броня и улучшения",
      "Редкие рецепты открываются исследованием",
    ],
  },
  "05": {
    title: "Прокачка базы",
    desc: "Ферма растёт вместе с вами. Улучшайте постройки и автоматизируйте рутину.",
    list: [
      "Расширение грядок и теплиц",
      "Автополив и сбор урожая",
      "Новые станки: дробилка, дистиллятор",
      "Защита базы от набегов",
    ],
  },
  "06": {
    title: "Боссы глубин",
    desc: "Стражи нижних ярусов — серьёзное испытание. Подготовка эликсиров критична.",
    list: [
      "Хранитель Кристаллов — контроль арены",
      "Лавовый Титан — зональный урон",
      "Эликсиры сопротивления обязательны",
      "Уникальный лут для эндгейма",
    ],
  },
};

function initModals() {
  const cards = document.querySelectorAll(".card[data-cycle]");
  const overlay = document.getElementById("modal-overlay");
  if (!cards.length || !overlay) return;

  const modalNumber = overlay.querySelector(".modal-number");
  const modalTitle = overlay.querySelector(".modal-title");
  const modalDesc = overlay.querySelector(".modal-desc");
  const modalList = overlay.querySelector(".modal-list");
  const closeBtn = overlay.querySelector(".modal-close");

  function openModal(id) {
    const data = cycleData[id];
    if (!data) return;
    modalNumber.textContent = id;
    modalTitle.textContent = data.title;
    modalDesc.textContent = data.desc;
    // XSS-safe: use textContent via createElement
    while (modalList.firstChild) modalList.removeChild(modalList.firstChild);
    data.list.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      modalList.appendChild(li);
    });
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  cards.forEach((card) => {
    card.addEventListener("click", () => openModal(card.dataset.cycle));
  });
  closeBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("open")) closeModal();
  });
}

// ─── Tabs ────────────────────────────────────────────────────────────────────

function initTabs() {
  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".tab-panel");
  if (!tabBtns.length) return;

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const panel = document.getElementById(target);
      if (panel) panel.classList.add("active");
    });
  });
}

// ─── Recipe filter ───────────────────────────────────────────────────────────

const recipes = [
  { id: "health_potion", name: "Зелье восстановления", farm: "deep_root", cave: "slime", result: "Восстанавливает 40% здоровья.", type: "potion" },
  { id: "resist_potion", name: "Эликсир сопротивления", farm: "crystal_moss", cave: "golem", result: "Снижает урон на 25% на 3 мин.", type: "potion" },
  { id: "speed_brew", name: "Отвар скорости", farm: "cave_pepper", cave: "bat", result: "Увеличивает скорость передвижения.", type: "potion" },
  { id: "iron_pick", name: "Усиленная кирка", farm: "deep_root", cave: "golem", result: "Добыча руды +30%.", type: "tool" },
  { id: "crystal_blade", name: "Кристальный клинок", farm: "crystal_moss", cave: "slime", result: "Оружие со шансом замедления.", type: "weapon" },
  { id: "bat_armor", name: "Мембранная броня", farm: "cave_pepper", cave: "bat", result: "Лёгкая броня с бонусом к уклонению.", type: "armor" },
  { id: "lava_resist", name: "Зелье лавостойкости", farm: "crystal_moss", cave: "bat", result: "Защита от лавового урона.", type: "potion" },
  { id: "heavy_hammer", name: "Молот голема", farm: "deep_root", cave: "golem", result: "Высокий урон, медленная атака.", type: "weapon" },
];

function initRecipeFilter() {
  const farmSelect = document.getElementById("filter-farm");
  const caveSelect = document.getElementById("filter-cave");
  const resultBox = document.getElementById("filter-result");
  if (!farmSelect || !caveSelect || !resultBox) return;

  function updateResult() {
    const farm = farmSelect.value;
    const cave = caveSelect.value;

    while (resultBox.firstChild) resultBox.removeChild(resultBox.firstChild);

    if (!farm && !cave) {
      const p = document.createElement("p");
      p.textContent = "Выберите ингредиенты с фермы и/или из пещер, чтобы увидеть возможные рецепты.";
      resultBox.appendChild(p);
      return;
    }

    const matches = recipes.filter((r) => {
      const farmOk = !farm || r.farm === farm;
      const caveOk = !cave || r.cave === cave;
      return farmOk && caveOk;
    });

    if (matches.length === 0) {
      const p = document.createElement("p");
      p.textContent = "Подходящих рецептов не найдено. Попробуйте другую комбинацию.";
      resultBox.appendChild(p);
      return;
    }

    matches.forEach((r) => {
      const div = document.createElement("div");
      div.style.marginBottom = "0.75rem";
      const h4 = document.createElement("h4");
      h4.textContent = `${r.name} (${r.type})`;
      const p = document.createElement("p");
      p.textContent = r.result;
      div.appendChild(h4);
      div.appendChild(p);
      resultBox.appendChild(div);
    });
  }

  farmSelect.addEventListener("change", updateResult);
  caveSelect.addEventListener("change", updateResult);
  updateResult();
}

// ─── Feedback form ───────────────────────────────────────────────────────────

function initFeedbackForm() {
  const form = document.getElementById("feedback-form");
  if (!form) return;

  const nameInput = form.querySelector("#fb-name");
  const emailInput = form.querySelector("#fb-email");
  const msgInput = form.querySelector("#fb-message");
  const success = form.querySelector(".form-success");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let valid = true;

    if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
      nameInput.closest(".form-group").classList.add("invalid");
      valid = false;
    } else {
      nameInput.closest(".form-group").classList.remove("invalid");
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(emailInput.value.trim())) {
      emailInput.closest(".form-group").classList.add("invalid");
      valid = false;
    } else {
      emailInput.closest(".form-group").classList.remove("invalid");
    }

    if (!msgInput.value.trim() || msgInput.value.trim().length < 10) {
      msgInput.closest(".form-group").classList.add("invalid");
      valid = false;
    } else {
      msgInput.closest(".form-group").classList.remove("invalid");
    }

    if (!valid) return;

    try {
      await api("/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          message: msgInput.value.trim(),
        }),
      });
      success.classList.add("show");
      form.reset();
      setTimeout(() => success.classList.remove("show"), 4000);
      showToast("Отзыв сохранён в БД");
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// ─── Download button + counter ───────────────────────────────────────────────

function initDownloadBtn() {
  const btn = document.getElementById("download-btn");
  const overlay = document.getElementById("download-modal");
  const countEl = document.getElementById("dl-count");

  // Load counter
  if (countEl) {
    api("/api/downloads")
      .then((d) => {
        countEl.textContent = d.count;
      })
      .catch(() => {
        countEl.textContent = "?";
      });
  }

  if (!btn || !overlay) return;

  const closeBtn = overlay.querySelector(".modal-close");
  const progress = overlay.querySelector(".download-progress");
  const status = overlay.querySelector(".download-status");

  btn.addEventListener("click", async () => {
    overlay.classList.add("open");
    progress.style.width = "0%";
    status.textContent = "Подготовка файлов…";

    // Increment counter in DB
    try {
      const d = await api("/api/downloads/increment", { method: "POST" });
      if (countEl) countEl.textContent = d.count;
    } catch {
      /* ignore */
    }

    let pct = 0;
    const interval = setInterval(() => {
      pct += Math.random() * 18 + 5;
      if (pct >= 100) {
        pct = 100;
        clearInterval(interval);
        status.textContent = "Готово! (имитация — реальный файл не скачивается)";
      } else {
        status.textContent = `Загрузка… ${Math.floor(pct)}%`;
      }
      progress.style.width = pct + "%";
    }, 280);
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => overlay.classList.remove("open"));
  }
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.classList.remove("open");
  });
}

// ─── Journal CRUD ────────────────────────────────────────────────────────────

function onAuthChange() {
  initJournal();
}

function initJournal() {
  const guestPanel = document.getElementById("journal-guest");
  const appPanel = document.getElementById("journal-app");
  if (!guestPanel && !appPanel) return;

  const user = getStoredUser();
  if (!user || !getToken()) {
    if (guestPanel) guestPanel.style.display = "";
    if (appPanel) appPanel.style.display = "none";
    const openBtn = document.getElementById("open-auth-btn");
    if (openBtn) openBtn.onclick = openAuthModal;
    return;
  }

  if (guestPanel) guestPanel.style.display = "none";
  if (appPanel) appPanel.style.display = "";

  loadExpeditions();
  initExpForm();
  initExpFilters();
}

async function loadExpeditions() {
  const list = document.getElementById("exp-list");
  if (!list) return;

  const location = document.getElementById("filter-location")?.value || "";
  const completed = document.getElementById("filter-completed")?.value || "";
  const search = document.getElementById("filter-search")?.value.trim() || "";

  const params = new URLSearchParams();
  if (location) params.set("location", location);
  if (completed !== "") params.set("completed", completed);
  if (search) params.set("search", search);

  try {
    const items = await api("/api/expeditions?" + params.toString());
    renderExpList(items);
  } catch (err) {
    if (err.status === 401) {
      clearAuth();
      renderAuthArea();
      initJournal();
      showToast("Сессия истекла, войдите снова", true);
      return;
    }
    showToast(err.message, true);
  }
}

function renderExpList(items) {
  const list = document.getElementById("exp-list");
  if (!list) return;

  while (list.firstChild) list.removeChild(list.firstChild);

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Записей пока нет. Добавьте первую экспедицию!";
    list.appendChild(empty);
    return;
  }

  items.forEach((exp) => {
    const card = document.createElement("div");
    card.className = "exp-card" + (exp.is_completed ? " completed" : "");

    const info = document.createElement("div");
    info.className = "exp-info";

    const title = document.createElement("div");
    title.className = "exp-title";
    title.textContent = exp.title;
    info.appendChild(title);

    const meta = document.createElement("div");
    meta.className = "exp-meta";

    const locBadge = document.createElement("span");
    locBadge.className = "badge " + (exp.location === "Ферма" ? "farm" : "cave");
    locBadge.textContent = exp.location;
    meta.appendChild(locBadge);

    const diff = document.createElement("span");
    diff.textContent = "Сложность: " + exp.difficulty;
    meta.appendChild(diff);

    if (exp.is_completed) {
      const done = document.createElement("span");
      done.textContent = "✓ Выполнено";
      meta.appendChild(done);
    }

    info.appendChild(meta);

    if (exp.note) {
      const note = document.createElement("div");
      note.className = "exp-note";
      note.textContent = exp.note;
      info.appendChild(note);
    }

    if (exp.loot) {
      const loot = document.createElement("div");
      loot.className = "exp-loot";
      loot.textContent = "Лут: " + exp.loot;
      info.appendChild(loot);
    }

    card.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "exp-actions";

    // Toggle complete
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn " + (exp.is_completed ? "btn-secondary" : "btn-success");
    toggleBtn.textContent = exp.is_completed ? "Вернуть" : "Выполнено";
    toggleBtn.addEventListener("click", () => toggleComplete(exp.id, !exp.is_completed));
    actions.appendChild(toggleBtn);

    // Edit
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline";
    editBtn.textContent = "Изменить";
    editBtn.addEventListener("click", () => fillEditForm(exp));
    actions.appendChild(editBtn);

    // Delete
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "Удалить";
    delBtn.addEventListener("click", () => deleteExp(exp.id));
    actions.appendChild(delBtn);

    card.appendChild(actions);
    list.appendChild(card);
  });
}

function fillEditForm(exp) {
  document.getElementById("exp-id").value = exp.id;
  document.getElementById("exp-title").value = exp.title;
  document.getElementById("exp-location").value = exp.location;
  document.getElementById("exp-difficulty").value = exp.difficulty;
  document.getElementById("exp-note").value = exp.note || "";
  document.getElementById("exp-loot").value = exp.loot || "";
  document.getElementById("exp-submit-btn").textContent = "Сохранить изменения";
  document.getElementById("exp-cancel-btn").style.display = "";
  document.getElementById("exp-title").focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetExpForm() {
  document.getElementById("exp-id").value = "";
  document.getElementById("exp-form").reset();
  document.getElementById("exp-submit-btn").textContent = "Добавить запись";
  document.getElementById("exp-cancel-btn").style.display = "none";
}

function initExpForm() {
  const form = document.getElementById("exp-form");
  if (!form || form._bound) return;
  form._bound = true;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("exp-id").value;
    const payload = {
      title: document.getElementById("exp-title").value.trim(),
      location: document.getElementById("exp-location").value,
      difficulty: document.getElementById("exp-difficulty").value,
      note: document.getElementById("exp-note").value.trim(),
      loot: document.getElementById("exp-loot").value.trim(),
    };

    try {
      if (id) {
        await api(`/api/expeditions/${id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showToast("Запись обновлена");
      } else {
        await api("/api/expeditions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast("Запись добавлена");
      }
      resetExpForm();
      loadExpeditions();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  const cancelBtn = document.getElementById("exp-cancel-btn");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", resetExpForm);
  }
}

function initExpFilters() {
  const apply = document.getElementById("filter-apply");
  if (apply && !apply._bound) {
    apply._bound = true;
    apply.addEventListener("click", loadExpeditions);
  }
  const search = document.getElementById("filter-search");
  if (search && !search._bound) {
    search._bound = true;
    search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") loadExpeditions();
    });
  }
}

async function toggleComplete(id, isCompleted) {
  try {
    await api(`/api/expeditions/${id}`, {
      method: "PUT",
      body: JSON.stringify({ is_completed: isCompleted }),
    });
    showToast(isCompleted ? "Отмечено как выполненное" : "Возвращено в активные");
    loadExpeditions();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function deleteExp(id) {
  if (!confirm("Удалить эту запись?")) return;
  try {
    await api(`/api/expeditions/${id}`, { method: "DELETE" });
    showToast("Запись удалена");
    loadExpeditions();
  } catch (err) {
    showToast(err.message, true);
  }
}

// ─── Boot ────────────────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  initBurger();
  initModals();
  initTabs();
  initRecipeFilter();
  initFeedbackForm();
  initDownloadBtn();
  initAuthModal();
  renderAuthArea();
  initJournal();
});
