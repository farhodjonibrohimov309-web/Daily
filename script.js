/* ==========================================================================
   DAY PLANNER — VANILLA JAVASCRIPT APPLICATION
   ========================================================================== */

(() => {
  "use strict";

  // Storage Keys
  const STORAGE_KEYS = {
    TASKS: "dayPlanner_tasks_v1",
    SETTINGS: "dayPlanner_settings_v1",
    THEME: "dayPlanner_theme_v1",
    INITIALIZED: "dayPlanner_initialized_v1"
  };

  // Date & Time Helpers (Local Timezone Safe)
  function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function parseLocalDate(dateStr) {
    if (!dateStr || typeof dateStr !== "string") return new Date();
    const parts = dateStr.split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date();
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatFullDateUz(dateStr) {
    const date = parseLocalDate(dateStr);
    return new Intl.DateTimeFormat("uz-UZ", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(date);
  }

  function formatShortDateUz(dateStr) {
    const date = parseLocalDate(dateStr);
    return new Intl.DateTimeFormat("uz-UZ", {
      month: "short",
      day: "numeric"
    }).format(date);
  }

  function formatMonthYearUz(year, monthIndex) {
    const date = new Date(year, monthIndex, 1);
    return new Intl.DateTimeFormat("uz-UZ", {
      year: "numeric",
      month: "long"
    }).format(date);
  }

  function getWeekdayShortUz(date) {
    const labels = ["Ya", "Du", "Se", "Cho", "Pa", "Ju", "Sha"];
    return labels[date.getDay()];
  }

  function escapeHTML(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function createDefaultTasks() {
    const today = getLocalDateString();
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = getLocalDateString(tomorrowDate);

    return [
      {
        id: generateId(),
        title: "Ertalabki rejalashtirish va ustuvor vazifalar",
        description: "Bugungi asosiy vazifalarni ko‘rib chiqish va vaqtni taqsimlash.",
        date: today,
        time: "09:00",
        category: "Work",
        priority: "High",
        completed: true,
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: "JavaScript va arxitektura bo‘yicha 50 daqiqa o‘qish",
        description: "Asinxron dasturlash va holat boshqaruvini mustahkamlash.",
        date: today,
        time: "11:30",
        category: "Study",
        priority: "High",
        completed: false,
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: "Kechki sayr va yengil mashq",
        description: "30 daqiqa faol harakat va havo almashinuvi.",
        date: today,
        time: "18:30",
        category: "Sport",
        priority: "Medium",
        completed: false,
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: "Haftalik hisobotni tayyorlash",
        description: "Bajarilgan ishlar natijalarini umumlashtirish.",
        date: tomorrow,
        time: "10:00",
        category: "Work",
        priority: "Medium",
        completed: false,
        createdAt: new Date().toISOString()
      }
    ];
  }

  // Application State
  const state = {
    activeView: "dashboard",
    tasks: [],
    settings: {
      userName: "Azizbek",
      workMinutes: 25,
      breakMinutes: 5
    },
    theme: "light",
    filter: "all",
    searchQuery: "",
    calendarYear: new Date().getFullYear(),
    calendarMonth: new Date().getMonth(),
    selectedCalendarDate: getLocalDateString(),
    confirmCallback: null
  };

  // Pomodoro State
  const pomodoro = {
    mode: "work", // "work" | "break"
    remainingSeconds: 25 * 60,
    isRunning: false,
    intervalId: null,
    targetEndTime: null
  };

  // DOM References
  const dom = {};

  function cacheDOM() {
    dom.themeToggleBtn = document.getElementById("themeToggleBtn");
    dom.mobileMenuBtn = document.getElementById("mobileMenuBtn");
    dom.mobileNavDrawer = document.getElementById("mobileNavDrawer");
    dom.navButtons = Array.from(document.querySelectorAll("[data-nav]"));
    dom.viewSections = Array.from(document.querySelectorAll(".view-section"));

    // Dashboard
    dom.greetingUserName = document.getElementById("greetingUserName");
    dom.todayDateText = document.getElementById("todayDateText");
    dom.liveClock = document.getElementById("liveClock");
    dom.openAddTaskHeroBtn = document.getElementById("openAddTaskHeroBtn");
    dom.dashTodayTotal = document.getElementById("dashTodayTotal");
    dom.dashTodayCompleted = document.getElementById("dashTodayCompleted");
    dom.dashTodayPending = document.getElementById("dashTodayPending");
    dom.dashDailyPercent = document.getElementById("dashDailyPercent");
    dom.dashProgressBar = document.getElementById("dashProgressBar");
    dom.dashProgressFill = document.getElementById("dashProgressFill");
    dom.dashboardTodayTasksList = document.getElementById("dashboardTodayTasksList");
    dom.dashViewAllTasksBtn = document.getElementById("dashViewAllTasksBtn");

    // Pomodoro
    dom.pomodoroStatusBadge = document.getElementById("pomodoroStatusBadge");
    dom.pomodoroWorkTab = document.getElementById("pomodoroWorkTab");
    dom.pomodoroBreakTab = document.getElementById("pomodoroBreakTab");
    dom.workDurationLabel = document.getElementById("workDurationLabel");
    dom.breakDurationLabel = document.getElementById("breakDurationLabel");
    dom.pomodoroDisplay = document.getElementById("pomodoroDisplay");
    dom.pomodoroCycleText = document.getElementById("pomodoroCycleText");
    dom.pomodoroStartBtn = document.getElementById("pomodoroStartBtn");
    dom.pomodoroPauseBtn = document.getElementById("pomodoroPauseBtn");
    dom.pomodoroResetBtn = document.getElementById("pomodoroResetBtn");
    dom.quickWorkInput = document.getElementById("quickWorkInput");
    dom.quickBreakInput = document.getElementById("quickBreakInput");
    dom.quickApplyTimerBtn = document.getElementById("quickApplyTimerBtn");

    // Tasks View
    dom.openAddTaskPageBtn = document.getElementById("openAddTaskPageBtn");
    dom.taskSearchInput = document.getElementById("taskSearchInput");
    dom.clearSearchBtn = document.getElementById("clearSearchBtn");
    dom.filterPills = Array.from(document.querySelectorAll(".filter-pill"));
    dom.allTasksContainer = document.getElementById("allTasksContainer");
    dom.countAll = document.getElementById("count-all");
    dom.countToday = document.getElementById("count-today");
    dom.countUpcoming = document.getElementById("count-upcoming");
    dom.countCompleted = document.getElementById("count-completed");
    dom.countPending = document.getElementById("count-pending");
    dom.countHigh = document.getElementById("count-high");

    // Calendar View
    dom.prevMonthBtn = document.getElementById("prevMonthBtn");
    dom.nextMonthBtn = document.getElementById("nextMonthBtn");
    dom.calendarTodayBtn = document.getElementById("calendarTodayBtn");
    dom.calendarAddForDateBtn = document.getElementById("calendarAddForDateBtn");
    dom.calendarMonthTitle = document.getElementById("calendarMonthTitle");
    dom.calendarGrid = document.getElementById("calendarGrid");
    dom.selectedDateHeading = document.getElementById("selectedDateHeading");
    dom.selectedDateCountBadge = document.getElementById("selectedDateCountBadge");
    dom.selectedDateTasksList = document.getElementById("selectedDateTasksList");

    // Statistics View
    dom.statTotalTasks = document.getElementById("statTotalTasks");
    dom.statCompletedTasks = document.getElementById("statCompletedTasks");
    dom.statPendingTasks = document.getElementById("statPendingTasks");
    dom.statOverallPercent = document.getElementById("statOverallPercent");
    dom.statOverallProgressFill = document.getElementById("statOverallProgressFill");
    dom.statDailyEfficiencyBadge = document.getElementById("statDailyEfficiencyBadge");
    dom.statDailyEfficiencyText = document.getElementById("statDailyEfficiencyText");
    dom.statDailyEfficiencyFill = document.getElementById("statDailyEfficiencyFill");
    dom.statEfficiencyMessage = document.getElementById("statEfficiencyMessage");
    dom.weeklyChart = document.getElementById("weeklyChart");
    dom.categoryBreakdownList = document.getElementById("categoryBreakdownList");
    dom.priorityBreakdownList = document.getElementById("priorityBreakdownList");

    // Settings View
    dom.profileSettingsForm = document.getElementById("profileSettingsForm");
    dom.settingsNameInput = document.getElementById("settingsNameInput");
    dom.nameErrorText = document.getElementById("nameErrorText");
    dom.selectLightModeBtn = document.getElementById("selectLightModeBtn");
    dom.selectDarkModeBtn = document.getElementById("selectDarkModeBtn");
    dom.timerSettingsForm = document.getElementById("timerSettingsForm");
    dom.settingsWorkMinutes = document.getElementById("settingsWorkMinutes");
    dom.settingsBreakMinutes = document.getElementById("settingsBreakMinutes");
    dom.timerErrorText = document.getElementById("timerErrorText");
    dom.clearAllTasksBtn = document.getElementById("clearAllTasksBtn");

    // Task Modal
    dom.taskModal = document.getElementById("taskModal");
    dom.taskModalTitle = document.getElementById("taskModalTitle");
    dom.closeTaskModalBtn = document.getElementById("closeTaskModalBtn");
    dom.cancelTaskModalBtn = document.getElementById("cancelTaskModalBtn");
    dom.taskForm = document.getElementById("taskForm");
    dom.taskIdInput = document.getElementById("taskIdInput");
    dom.taskTitleInput = document.getElementById("taskTitleInput");
    dom.taskTitleError = document.getElementById("taskTitleError");
    dom.taskDescInput = document.getElementById("taskDescInput");
    dom.taskDateInput = document.getElementById("taskDateInput");
    dom.taskDateError = document.getElementById("taskDateError");
    dom.taskTimeInput = document.getElementById("taskTimeInput");
    dom.taskCategoryInput = document.getElementById("taskCategoryInput");
    dom.taskPriorityInput = document.getElementById("taskPriorityInput");

    // Confirm Modal
    dom.confirmModal = document.getElementById("confirmModal");
    dom.confirmModalTitle = document.getElementById("confirmModalTitle");
    dom.confirmModalMessage = document.getElementById("confirmModalMessage");
    dom.closeConfirmModalBtn = document.getElementById("closeConfirmModalBtn");
    dom.cancelConfirmBtn = document.getElementById("cancelConfirmBtn");
    dom.acceptConfirmBtn = document.getElementById("acceptConfirmBtn");

    // Toast
    dom.toastContainer = document.getElementById("toastContainer");
  }

  // ==========================================================================
  // LOCAL STORAGE PERSISTENCE
  // ==========================================================================

  function loadFromStorage() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === "light" || savedTheme === "dark") {
        state.theme = savedTheme;
      }

      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (parsed && typeof parsed === "object") {
          if (typeof parsed.userName === "string" && parsed.userName.trim()) {
            state.settings.userName = parsed.userName.trim();
          }
          const wMin = Number(parsed.workMinutes);
          const bMin = Number(parsed.breakMinutes);
          if (Number.isInteger(wMin) && wMin >= 1 && wMin <= 120) {
            state.settings.workMinutes = wMin;
          }
          if (Number.isInteger(bMin) && bMin >= 1 && bMin <= 60) {
            state.settings.breakMinutes = bMin;
          }
        }
      }

      const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
      const savedTasks = localStorage.getItem(STORAGE_KEYS.TASKS);

      if (savedTasks) {
        const parsedTasks = JSON.parse(savedTasks);
        if (Array.isArray(parsedTasks)) {
          state.tasks = parsedTasks;
        }
      } else if (!isInitialized) {
        state.tasks = createDefaultTasks();
        saveTasksToStorage();
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, "true");
      }
    } catch (error) {
      console.error("LocalStorage o‘qishda xatolik:", error);
      state.tasks = createDefaultTasks();
    }
  }

  function saveTasksToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, "true");
    } catch (error) {
      console.error("Vazifalarni saqlashda xatolik:", error);
    }
  }

  function saveSettingsToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
    } catch (error) {
      console.error("Sozlamalarni saqlashda xatolik:", error);
    }
  }

  function saveThemeToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    } catch (error) {
      console.error("Mavzuni saqlashda xatolik:", error);
    }
  }

  // ==========================================================================
  // TOAST NOTIFICATIONS & SOUND
  // ==========================================================================

  function showToast(message, type = "info") {
    if (!dom.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", "status");
    toast.textContent = message;

    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(18px)";
      toast.style.transition = "all 240ms ease";
      setTimeout(() => {
        toast.remove();
      }, 250);
    }, 3600);
  }

  function playTimerChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;

        const startTime = ctx.currentTime + idx * 0.16;
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.14, startTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.58);
      });
    } catch {
      // Ignore audio block if autoplay policy restricts sound
    }
  }

  function triggerTimerNotification(title, body) {
    playTimerChime();
    showToast(`${title} — ${body}`, "warning");

    if ("Notification" in window) {
      if (Notification.permission === "granted") {
        try {
          new Notification(title, { body });
        } catch {
          // Ignore notification error
        }
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((perm) => {
          if (perm === "granted") {
            try {
              new Notification(title, { body });
            } catch {
              // Ignore
            }
          }
        }).catch(() => {});
      }
    }
  }

  // ==========================================================================
  // NAVIGATION & THEME
  // ==========================================================================

  function setActiveView(viewName) {
    const validViews = ["dashboard", "tasks", "calendar", "statistics", "settings"];
    const target = validViews.includes(viewName) ? viewName : "dashboard";
    state.activeView = target;

    dom.viewSections.forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${target}`);
    });

    dom.navButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === target);
    });

    closeMobileMenu();

    if (target === "calendar") {
      renderCalendar();
    } else if (target === "statistics") {
      renderStatistics();
    } else if (target === "tasks") {
      renderTasksPage();
    } else if (target === "dashboard") {
      renderDashboard();
    } else if (target === "settings") {
      syncSettingsInputs();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleMobileMenu(forceState) {
    const isOpen = dom.mobileMenuBtn.getAttribute("aria-expanded") === "true";
    const nextOpen = typeof forceState === "boolean" ? forceState : !isOpen;
    dom.mobileMenuBtn.setAttribute("aria-expanded", String(nextOpen));
    dom.mobileNavDrawer.hidden = !nextOpen;
  }

  function closeMobileMenu() {
    toggleMobileMenu(false);
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    saveThemeToStorage();

    if (dom.selectLightModeBtn && dom.selectDarkModeBtn) {
      dom.selectLightModeBtn.classList.toggle("active", state.theme === "light");
      dom.selectDarkModeBtn.classList.toggle("active", state.theme === "dark");
    }
  }

  // ==========================================================================
  // LIVE CLOCK & GREETING
  // ==========================================================================

  function updateClockAndDate() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");

    if (dom.liveClock) {
      dom.liveClock.textContent = `${hours}:${minutes}:${seconds}`;
    }

    if (dom.todayDateText) {
      dom.todayDateText.textContent = formatFullDateUz(getLocalDateString(now));
    }

    if (dom.greetingUserName) {
      dom.greetingUserName.textContent = state.settings.userName || "Foydalanuvchi";
    }
  }

  // ==========================================================================
  // TASK CRUD, FILTERING & RENDERING
  // ==========================================================================

  function sortTasks(list) {
    const priorityRank = { High: 1, Medium: 2, Low: 3 };
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }
      const timeA = a.time || "23:59";
      const timeB = b.time || "23:59";
      if (timeA !== timeB) {
        return timeA.localeCompare(timeB);
      }
      return (priorityRank[a.priority] || 4) - (priorityRank[b.priority] || 4);
    });
  }

  function getFilteredTasks() {
    const todayStr = getLocalDateString();
    const query = state.searchQuery.trim().toLowerCase();

    return sortTasks(state.tasks).filter((task) => {
      let matchesFilter = true;
      switch (state.filter) {
        case "today":
          matchesFilter = task.date === todayStr;
          break;
        case "upcoming":
          matchesFilter = task.date > todayStr && !task.completed;
          break;
        case "completed":
          matchesFilter = Boolean(task.completed);
          break;
        case "pending":
          matchesFilter = !task.completed;
          break;
        case "high":
          matchesFilter = task.priority === "High";
          break;
        case "all":
        default:
          matchesFilter = true;
          break;
      }

      if (!matchesFilter) return false;

      if (!query) return true;
      const haystack = `${task.title} ${task.description || ""} ${task.category} ${task.priority}`.toLowerCase();
      return haystack.includes(query);
    });
  }

  function updateFilterCounts() {
    const todayStr = getLocalDateString();
    const counts = {
      all: state.tasks.length,
      today: state.tasks.filter((t) => t.date === todayStr).length,
      upcoming: state.tasks.filter((t) => t.date > todayStr && !t.completed).length,
      completed: state.tasks.filter((t) => t.completed).length,
      pending: state.tasks.filter((t) => !t.completed).length,
      high: state.tasks.filter((t) => t.priority === "High").length
    };

    if (dom.countAll) dom.countAll.textContent = counts.all;
    if (dom.countToday) dom.countToday.textContent = counts.today;
    if (dom.countUpcoming) dom.countUpcoming.textContent = counts.upcoming;
    if (dom.countCompleted) dom.countCompleted.textContent = counts.completed;
    if (dom.countPending) dom.countPending.textContent = counts.pending;
    if (dom.countHigh) dom.countHigh.textContent = counts.high;
  }

  function getPriorityBadgeClass(priority) {
    if (priority === "High") return "badge-priority-high";
    if (priority === "Low") return "badge-priority-low";
    return "badge-priority-medium";
  }

  function createTaskCardElement(task) {
    const card = document.createElement("article");
    card.className = `task-card${task.completed ? " completed" : ""}`;
    card.dataset.taskId = task.id;

    const dateLabel = formatShortDateUz(task.date);
    const timeLabel = task.time ? ` • ${escapeHTML(task.time)}` : "";

    card.innerHTML = `
      <div class="task-main">
        <input
          type="checkbox"
          class="task-checkbox"
          ${task.completed ? "checked" : ""}
          aria-label="${escapeHTML(task.title)} vazifasini bajarilgan deb belgilash"
        />
        <div class="task-body">
          <div class="task-title">${escapeHTML(task.title)}</div>
          ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ""}
          <div class="task-meta-row">
            <span class="badge badge-cat">${escapeHTML(task.category)}</span>
            <span class="badge ${getPriorityBadgeClass(task.priority)}">${escapeHTML(task.priority)}</span>
            <span class="task-datetime">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              ${escapeHTML(dateLabel)}${timeLabel}
            </span>
          </div>
        </div>
      </div>
      <div class="task-actions">
        <button type="button" class="task-action-btn edit-btn" aria-label="Tahrirlash" title="Tahrirlash">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20h9"></path>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
          </svg>
        </button>
        <button type="button" class="task-action-btn delete-btn" aria-label="O‘chirish" title="O‘chirish">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    `;

    const checkbox = card.querySelector(".task-checkbox");
    checkbox.addEventListener("change", () => {
      toggleTaskCompleted(task.id);
    });

    const editBtn = card.querySelector(".edit-btn");
    editBtn.addEventListener("click", () => {
      openEditTaskModal(task.id);
    });

    const deleteBtn = card.querySelector(".delete-btn");
    deleteBtn.addEventListener("click", () => {
      openConfirmModal(
        "Vazifani o‘chirish",
        `"${task.title}" vazifasini o‘chirishni xohlaysizmi? Bu amalni ortga qaytarib bo‘lmaydi.`,
        () => {
          deleteTask(task.id);
        }
      );
    });

    return card;
  }

  function renderEmptyState(container, title, description, showAddBtn = true) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon" aria-hidden="true">✦</div>
        <h3 class="empty-state-title">${escapeHTML(title)}</h3>
        <p class="empty-state-desc">${escapeHTML(description)}</p>
        ${showAddBtn ? `<button type="button" class="btn btn-primary btn-sm empty-add-btn">+ Yangi vazifa qo‘shish</button>` : ""}
      </div>
    `;
    const addBtn = container.querySelector(".empty-add-btn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        openAddTaskModal(state.activeView === "calendar" ? state.selectedCalendarDate : getLocalDateString());
      });
    }
  }

  function renderTasksPage() {
    updateFilterCounts();
    const filtered = getFilteredTasks();
    dom.allTasksContainer.innerHTML = "";

    if (filtered.length === 0) {
      const msg = state.searchQuery.trim()
        ? "Qidiruv so‘roviga yoki tanlangan filtrga mos vazifa topilmadi."
        : "Ushbu bo‘limda hozircha vazifalar mavjud emas.";
      renderEmptyState(dom.allTasksContainer, "Vazifalar topilmadi", msg, true);
      return;
    }

    filtered.forEach((task) => {
      dom.allTasksContainer.appendChild(createTaskCardElement(task));
    });
  }

  function renderDashboard() {
    const todayStr = getLocalDateString();
    const todayTasks = sortTasks(state.tasks.filter((t) => t.date === todayStr));
    const totalToday = todayTasks.length;
    const completedToday = todayTasks.filter((t) => t.completed).length;
    const pendingToday = totalToday - completedToday;
    const percentToday = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

    if (dom.dashTodayTotal) dom.dashTodayTotal.textContent = totalToday;
    if (dom.dashTodayCompleted) dom.dashTodayCompleted.textContent = completedToday;
    if (dom.dashTodayPending) dom.dashTodayPending.textContent = pendingToday;
    if (dom.dashDailyPercent) dom.dashDailyPercent.textContent = `${percentToday}%`;

    if (dom.dashProgressBar) {
      dom.dashProgressBar.setAttribute("aria-valuenow", String(percentToday));
    }
    if (dom.dashProgressFill) {
      dom.dashProgressFill.style.width = `${percentToday}%`;
    }

    if (dom.dashboardTodayTasksList) {
      dom.dashboardTodayTasksList.innerHTML = "";
      if (todayTasks.length === 0) {
        renderEmptyState(
          dom.dashboardTodayTasksList,
          "Bugun uchun vazifalar yo‘q",
          "Bugungi kuningizni samarali rejalashtirish uchun yangi vazifa qo‘shing.",
          true
        );
      } else {
        todayTasks.slice(0, 6).forEach((task) => {
          dom.dashboardTodayTasksList.appendChild(createTaskCardElement(task));
        });
      }
    }
  }

  function onTasksMutated(toastMsg) {
    saveTasksToStorage();
    renderDashboard();
    renderTasksPage();
    renderCalendar();
    renderStatistics();
    if (toastMsg) {
      showToast(toastMsg, "success");
    }
  }

  function toggleTaskCompleted(taskId) {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) return;
    target.completed = !target.completed;
    onTasksMutated(
      target.completed ? "Vazifa bajarilgan deb belgilandi" : "Vazifa bajarilmagan holatga qaytarildi"
    );
  }

  function deleteTask(taskId) {
    const beforeLen = state.tasks.length;
    state.tasks = state.tasks.filter((t) => t.id !== taskId);
    if (state.tasks.length < beforeLen) {
      onTasksMutated("Vazifa o‘chirildi");
    }
  }

  function clearAllTasks() {
    state.tasks = [];
    onTasksMutated("Barcha vazifalar tozalandi");
  }

  // ==========================================================================
  // TASK MODAL & VALIDATION
  // ==========================================================================

  function clearTaskFormErrors() {
    dom.taskTitleError.textContent = "";
    dom.taskDateError.textContent = "";
  }

  function openAddTaskModal(defaultDateStr = getLocalDateString()) {
    clearTaskFormErrors();
    dom.taskModalTitle.textContent = "Yangi vazifa qo‘shish";
    dom.saveTaskModalBtn.textContent = "Vazifani saqlash";
    dom.taskIdInput.value = "";
    dom.taskTitleInput.value = "";
    dom.taskDescInput.value = "";
    dom.taskDateInput.value = defaultDateStr || getLocalDateString();
    dom.taskTimeInput.value = "";
    dom.taskCategoryInput.value = "Work";
    dom.taskPriorityInput.value = "Medium";

    dom.taskModal.hidden = false;
    setTimeout(() => dom.taskTitleInput.focus(), 40);
  }

  function openEditTaskModal(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    clearTaskFormErrors();
    dom.taskModalTitle.textContent = "Vazifani tahrirlash";
    dom.saveTaskModalBtn.textContent = "O‘zgarishlarni saqlash";
    dom.taskIdInput.value = task.id;
    dom.taskTitleInput.value = task.title;
    dom.taskDescInput.value = task.description || "";
    dom.taskDateInput.value = task.date;
    dom.taskTimeInput.value = task.time || "";
    dom.taskCategoryInput.value = task.category || "Work";
    dom.taskPriorityInput.value = task.priority || "Medium";

    dom.taskModal.hidden = false;
    setTimeout(() => dom.taskTitleInput.focus(), 40);
  }

  function closeTaskModal() {
    dom.taskModal.hidden = true;
    clearTaskFormErrors();
  }

  function handleTaskFormSubmit(e) {
    e.preventDefault();
    clearTaskFormErrors();

    const id = dom.taskIdInput.value.trim();
    const title = dom.taskTitleInput.value.trim();
    const description = dom.taskDescInput.value.trim();
    const date = dom.taskDateInput.value.trim();
    const time = dom.taskTimeInput.value.trim();
    const category = dom.taskCategoryInput.value;
    const priority = dom.taskPriorityInput.value;

    let isValid = true;

    if (!title) {
      dom.taskTitleError.textContent = "Iltimos, vazifa nomini kiriting.";
      isValid = false;
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      dom.taskDateError.textContent = "Iltimos, to‘g‘ri sanani tanlang.";
      isValid = false;
    }

    if (!isValid) return;

    if (id) {
      const existing = state.tasks.find((t) => t.id === id);
      if (existing) {
        existing.title = title;
        existing.description = description;
        existing.date = date;
        existing.time = time;
        existing.category = category;
        existing.priority = priority;
        closeTaskModal();
        onTasksMutated("Vazifa yangilandi");
        return;
      }
    }

    const newTask = {
      id: generateId(),
      title,
      description,
      date,
      time,
      category,
      priority,
      completed: false,
      createdAt: new Date().toISOString()
    };

    state.tasks.push(newTask);
    closeTaskModal();
    onTasksMutated("Yangi vazifa qo‘shildi");
  }

  // ==========================================================================
  // CONFIRMATION MODAL
  // ==========================================================================

  function openConfirmModal(title, message, onConfirm) {
    dom.confirmModalTitle.textContent = title;
    dom.confirmModalMessage.textContent = message;
    state.confirmCallback = typeof onConfirm === "function" ? onConfirm : null;
    dom.confirmModal.hidden = false;
    setTimeout(() => dom.acceptConfirmBtn.focus(), 40);
  }

  function closeConfirmModal() {
    dom.confirmModal.hidden = true;
    state.confirmCallback = null;
  }

  // ==========================================================================
  // CALENDAR ENGINE
  // ==========================================================================

  function renderCalendar() {
    if (!dom.calendarGrid || !dom.calendarMonthTitle) return;

    const year = state.calendarYear;
    const month = state.calendarMonth;
    dom.calendarMonthTitle.textContent = formatMonthYearUz(year, month);

    // Monday-first grid (0 = Mon ... 6 = Sun)
    const firstDayOfMonth = new Date(year, month, 1);
    const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const todayStr = getLocalDateString();
    const tasksByDate = new Map();

    state.tasks.forEach((task) => {
      if (!tasksByDate.has(task.date)) {
        tasksByDate.set(task.date, []);
      }
      tasksByDate.get(task.date).push(task);
    });

    dom.calendarGrid.innerHTML = "";

    // Total 42 cells (6 rows x 7 cols) for uniform height
    for (let cellIndex = 0; cellIndex < 42; cellIndex++) {
      let cellYear = year;
      let cellMonth = month;
      let cellDay = 1;
      let isOtherMonth = false;

      if (cellIndex < startWeekday) {
        cellMonth = month - 1;
        if (cellMonth < 0) {
          cellMonth = 11;
          cellYear = year - 1;
        }
        cellDay = daysInPrevMonth - startWeekday + 1 + cellIndex;
        isOtherMonth = true;
      } else if (cellIndex >= startWeekday + daysInMonth) {
        cellMonth = month + 1;
        if (cellMonth > 11) {
          cellMonth = 0;
          cellYear = year + 1;
        }
        cellDay = cellIndex - (startWeekday + daysInMonth) + 1;
        isOtherMonth = true;
      } else {
        cellDay = cellIndex - startWeekday + 1;
      }

      const dateStr = getLocalDateString(new Date(cellYear, cellMonth, cellDay));
      const dayTasks = tasksByDate.get(dateStr) || [];
      const hasHighPriority = dayTasks.some((t) => t.priority === "High" && !t.completed);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "calendar-day-btn";
      if (isOtherMonth) btn.classList.add("other-month");
      if (dateStr === todayStr) btn.classList.add("is-today");
      if (dateStr === state.selectedCalendarDate) btn.classList.add("is-selected");

      const dotsHtml = dayTasks.length > 0
        ? `<div class="calendar-dots">
            ${dayTasks.slice(0, 3).map(() => `<span class="calendar-dot${hasHighPriority ? " has-high" : ""}"></span>`).join("")}
          </div>`
        : `<div class="calendar-dots"></div>`;

      btn.innerHTML = `
        <span class="calendar-day-num">${cellDay}</span>
        ${dotsHtml}
        <span class="calendar-day-count">${dayTasks.length > 0 ? `${dayTasks.length} ta` : ""}</span>
      `;

      btn.addEventListener("click", () => {
        state.selectedCalendarDate = dateStr;
        if (isOtherMonth) {
          state.calendarYear = cellYear;
          state.calendarMonth = cellMonth;
        }
        renderCalendar();
      });

      dom.calendarGrid.appendChild(btn);
    }

    renderSelectedCalendarDateTasks();
  }

  function renderSelectedCalendarDateTasks() {
    const selectedStr = state.selectedCalendarDate || getLocalDateString();
    const dayTasks = sortTasks(state.tasks.filter((t) => t.date === selectedStr));

    if (dom.selectedDateHeading) {
      dom.selectedDateHeading.textContent = formatFullDateUz(selectedStr);
    }
    if (dom.selectedDateCountBadge) {
      dom.selectedDateCountBadge.textContent = `${dayTasks.length} ta vazifa`;
    }

    if (!dom.selectedDateTasksList) return;
    dom.selectedDateTasksList.innerHTML = "";

    if (dayTasks.length === 0) {
      renderEmptyState(
        dom.selectedDateTasksList,
        "Bu kunda vazifalar yo‘q",
        "Tanlangan sana uchun yangi vazifa qo‘shishingiz mumkin.",
        true
      );
      return;
    }

    dayTasks.forEach((task) => {
      dom.selectedDateTasksList.appendChild(createTaskCardElement(task));
    });
  }

  // ==========================================================================
  // STATISTICS ENGINE
  // ==========================================================================

  function renderStatistics() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const overallPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    if (dom.statTotalTasks) dom.statTotalTasks.textContent = total;
    if (dom.statCompletedTasks) dom.statCompletedTasks.textContent = completed;
    if (dom.statPendingTasks) dom.statPendingTasks.textContent = pending;
    if (dom.statOverallPercent) dom.statOverallPercent.textContent = `${overallPercent}%`;
    if (dom.statOverallProgressFill) dom.statOverallProgressFill.style.width = `${overallPercent}%`;

    // Daily productivity
    const todayStr = getLocalDateString();
    const todayTasks = state.tasks.filter((t) => t.date === todayStr);
    const todayCompleted = todayTasks.filter((t) => t.completed).length;
    const dailyPercent = todayTasks.length > 0 ? Math.round((todayCompleted / todayTasks.length) * 100) : 0;

    if (dom.statDailyEfficiencyBadge) dom.statDailyEfficiencyBadge.textContent = `${dailyPercent}%`;
    if (dom.statDailyEfficiencyText) {
      dom.statDailyEfficiencyText.textContent = `${todayCompleted} / ${todayTasks.length} vazifa`;
    }
    if (dom.statDailyEfficiencyFill) dom.statDailyEfficiencyFill.style.width = `${dailyPercent}%`;

    if (dom.statEfficiencyMessage) {
      if (todayTasks.length === 0) {
        dom.statEfficiencyMessage.textContent = "Bugun uchun vazifa qo‘shilmagan. Reja tuzib samaradorlikni oshiring.";
      } else if (dailyPercent === 100) {
        dom.statEfficiencyMessage.textContent = "Ajoyib natija! Bugungi barcha vazifalar 100% bajarildi.";
      } else if (dailyPercent >= 50) {
        dom.statEfficiencyMessage.textContent = "Yaxshi sur’at! Qolgan vazifalarni ham yakunlashga yaqinsiz.";
      } else {
        dom.statEfficiencyMessage.textContent = "Kichik qadamdan boshlang — eng muhim vazifani birinchi bajaring.";
      }
    }

    // Weekly stats (last 7 days)
    renderWeeklyChart();

    // Priority breakdown
    renderPriorityBreakdown();

    // Category breakdown
    renderCategoryBreakdown();
  }

  function renderWeeklyChart() {
    if (!dom.weeklyChart) return;
    dom.weeklyChart.innerHTML = "";

    const daysData = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const dateStr = getLocalDateString(d);
      const dayTasks = state.tasks.filter((t) => t.date === dateStr);
      const doneCount = dayTasks.filter((t) => t.completed).length;

      daysData.push({
        label: getWeekdayShortUz(d),
        total: dayTasks.length,
        done: doneCount
      });
    }

    const maxVal = Math.max(1, ...daysData.map((item) => item.total));

    daysData.forEach((day) => {
      const totalHeightPct = Math.round((day.total / maxVal) * 100);
      const doneHeightPct = Math.round((day.done / maxVal) * 100);

      const col = document.createElement("div");
      col.className = "week-col";
      col.title = `${day.label}: ${day.done}/${day.total} bajarilgan`;

      col.innerHTML = `
        <span class="week-val">${day.done}/${day.total}</span>
        <div class="week-bars-group">
          <div class="week-bar week-bar-total" style="height: ${day.total > 0 ? Math.max(10, totalHeightPct) : 4}%;"></div>
          <div class="week-bar week-bar-done" style="height: ${day.done > 0 ? Math.max(10, doneHeightPct) : 4}%;"></div>
        </div>
        <span class="week-day-label">${day.label}</span>
      `;
      dom.weeklyChart.appendChild(col);
    });
  }

  function renderPriorityBreakdown() {
    if (!dom.priorityBreakdownList) return;
    const priorities = ["High", "Medium", "Low"];
    const total = state.tasks.length;
    dom.priorityBreakdownList.innerHTML = "";

    priorities.forEach((prio) => {
      const count = state.tasks.filter((t) => t.priority === prio).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;

      const row = document.createElement("div");
      row.className = "breakdown-row";
      row.innerHTML = `
        <div class="breakdown-row-top">
          <span>${prio} Priority</span>
          <span>${count} ta (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${pct}%;"></div>
        </div>
      `;
      dom.priorityBreakdownList.appendChild(row);
    });
  }

  function renderCategoryBreakdown() {
    if (!dom.categoryBreakdownList) return;
    const categories = ["Work", "Study", "Personal", "Sport", "Other"];
    const total = state.tasks.length;
    dom.categoryBreakdownList.innerHTML = "";

    categories.forEach((cat) => {
      const count = state.tasks.filter((t) => t.category === cat).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;

      const row = document.createElement("div");
      row.className = "breakdown-row";
      row.innerHTML = `
        <div class="breakdown-row-top">
          <span>${cat}</span>
          <span>${count} ta (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${pct}%;"></div>
        </div>
      `;
      dom.categoryBreakdownList.appendChild(row);
    });
  }

  // ==========================================================================
  // POMODORO TIMER ENGINE
  // ==========================================================================

  function getModeDurationSeconds(mode = pomodoro.mode) {
    const mins = mode === "break" ? state.settings.breakMinutes : state.settings.workMinutes;
    return mins * 60;
  }

  function updatePomodoroLabels() {
    if (dom.workDurationLabel) dom.workDurationLabel.textContent = state.settings.workMinutes;
    if (dom.breakDurationLabel) dom.breakDurationLabel.textContent = state.settings.breakMinutes;
    if (dom.quickWorkInput) dom.quickWorkInput.value = state.settings.workMinutes;
    if (dom.quickBreakInput) dom.quickBreakInput.value = state.settings.breakMinutes;
  }

  function renderPomodoroDisplay() {
    const safeSec = Math.max(0, Math.floor(pomodoro.remainingSeconds));
    const mins = String(Math.floor(safeSec / 60)).padStart(2, "0");
    const secs = String(safeSec % 60).padStart(2, "0");

    if (dom.pomodoroDisplay) {
      dom.pomodoroDisplay.textContent = `${mins}:${secs}`;
    }

    if (dom.pomodoroWorkTab && dom.pomodoroBreakTab) {
      dom.pomodoroWorkTab.classList.toggle("active", pomodoro.mode === "work");
      dom.pomodoroBreakTab.classList.toggle("active", pomodoro.mode === "break");
    }

    if (dom.pomodoroCycleText) {
      dom.pomodoroCycleText.textContent =
        pomodoro.mode === "work" ? "Diqqat bilan ishlash vaqti" : "Qisqa tanaffus vaqti";
    }

    if (dom.pomodoroStatusBadge) {
      dom.pomodoroStatusBadge.classList.remove("running", "paused");
      if (pomodoro.isRunning) {
        dom.pomodoroStatusBadge.textContent = "Ishlamoqda";
        dom.pomodoroStatusBadge.classList.add("running");
      } else if (safeSec !== getModeDurationSeconds(pomodoro.mode)) {
        dom.pomodoroStatusBadge.textContent = "To‘xtatilgan";
        dom.pomodoroStatusBadge.classList.add("paused");
      } else {
        dom.pomodoroStatusBadge.textContent = "Tayyor";
      }
    }

    if (dom.pomodoroStartBtn) {
      dom.pomodoroStartBtn.disabled = pomodoro.isRunning;
    }
    if (dom.pomodoroPauseBtn) {
      dom.pomodoroPauseBtn.disabled = !pomodoro.isRunning;
    }
  }

  function setPomodoroMode(mode) {
    if (mode !== "work" && mode !== "break") return;
    pausePomodoro();
    pomodoro.mode = mode;
    pomodoro.remainingSeconds = getModeDurationSeconds(mode);
    renderPomodoroDisplay();
  }

  function startPomodoro() {
    if (pomodoro.isRunning) return;
    if (pomodoro.remainingSeconds <= 0) {
      pomodoro.remainingSeconds = getModeDurationSeconds(pomodoro.mode);
    }

    pomodoro.isRunning = true;
    pomodoro.targetEndTime = Date.now() + pomodoro.remainingSeconds * 1000;
    renderPomodoroDisplay();

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    pomodoro.intervalId = setInterval(() => {
      const diffMs = pomodoro.targetEndTime - Date.now();
      const nextSec = Math.max(0, Math.ceil(diffMs / 1000));
      pomodoro.remainingSeconds = nextSec;
      renderPomodoroDisplay();

      if (nextSec <= 0) {
        completePomodoroCycle();
      }
    }, 250);
  }

  function pausePomodoro() {
    pomodoro.isRunning = false;
    pomodoro.targetEndTime = null;
    if (pomodoro.intervalId) {
      clearInterval(pomodoro.intervalId);
      pomodoro.intervalId = null;
    }
    renderPomodoroDisplay();
  }

  function resetPomodoro() {
    pausePomodoro();
    pomodoro.remainingSeconds = getModeDurationSeconds(pomodoro.mode);
    renderPomodoroDisplay();
  }

  function completePomodoroCycle() {
    pausePomodoro();

    if (pomodoro.mode === "work") {
      triggerTimerNotification(
        "Pomodoro yakunlandi!",
        `${state.settings.workMinutes} daqiqalik ish vaqti tugadi. Endi ${state.settings.breakMinutes} daqiqa tanaffus qiling.`
      );
      pomodoro.mode = "break";
      pomodoro.remainingSeconds = getModeDurationSeconds("break");
    } else {
      triggerTimerNotification(
        "Tanaffus tugadi!",
        `${state.settings.breakMinutes} daqiqalik tanaffus yakunlandi. Yangi ish sessiyasini boshlashingiz mumkin.`
      );
      pomodoro.mode = "work";
      pomodoro.remainingSeconds = getModeDurationSeconds("work");
    }

    renderPomodoroDisplay();
  }

  function applyTimerDurations(workMin, breakMin) {
    const w = Number(workMin);
    const b = Number(breakMin);

    if (!Number.isInteger(w) || w < 1 || w > 120 || !Number.isInteger(b) || b < 1 || b > 60) {
      return {
        ok: false,
        error: "Ish vaqti 1–120 daqiqa, tanaffus vaqti esa 1–60 daqiqa oralig‘ida bo‘lishi kerak."
      };
    }

    state.settings.workMinutes = w;
    state.settings.breakMinutes = b;
    saveSettingsToStorage();
    updatePomodoroLabels();
    resetPomodoro();
    syncSettingsInputs();
    showToast(`Pomodoro vaqti yangilandi: ${w} / ${b} daqiqa`, "success");
    return { ok: true, error: "" };
  }

  // ==========================================================================
  // SETTINGS SYNC & HANDLERS
  // ==========================================================================

  function syncSettingsInputs() {
    if (dom.settingsNameInput) {
      dom.settingsNameInput.value = state.settings.userName;
    }
    if (dom.settingsWorkMinutes) {
      dom.settingsWorkMinutes.value = state.settings.workMinutes;
    }
    if (dom.settingsBreakMinutes) {
      dom.settingsBreakMinutes.value = state.settings.breakMinutes;
    }
    if (dom.nameErrorText) dom.nameErrorText.textContent = "";
    if (dom.timerErrorText) dom.timerErrorText.textContent = "";
    applyTheme(state.theme);
  }

  // ==========================================================================
  // EVENT LISTENERS BINDING
  // ==========================================================================

  function bindEvents() {
    // Navbar view switches
    dom.navButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveView(btn.dataset.nav);
      });
    });

    const brandLogo = document.querySelector(".brand-logo");
    if (brandLogo) {
      brandLogo.addEventListener("click", (e) => {
        e.preventDefault();
        setActiveView("dashboard");
      });
    }

    // Mobile menu
    dom.mobileMenuBtn.addEventListener("click", () => {
      toggleMobileMenu();
    });

    document.addEventListener("click", (e) => {
      const isExpanded = dom.mobileMenuBtn.getAttribute("aria-expanded") === "true";
      if (!isExpanded) return;
      const clickedInsideNav = dom.mobileNavDrawer.contains(e.target) || dom.mobileMenuBtn.contains(e.target);
      if (!clickedInsideNav) {
        closeMobileMenu();
      }
    });

    // Theme toggle button
    dom.themeToggleBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    // Dashboard actions
    dom.openAddTaskHeroBtn.addEventListener("click", () => {
      openAddTaskModal(getLocalDateString());
    });

    dom.dashViewAllTasksBtn.addEventListener("click", () => {
      setActiveView("tasks");
    });

    // Tasks page actions
    dom.openAddTaskPageBtn.addEventListener("click", () => {
      openAddTaskModal(getLocalDateString());
    });

    dom.taskSearchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      dom.clearSearchBtn.hidden = state.searchQuery.length === 0;
      renderTasksPage();
    });

    dom.clearSearchBtn.addEventListener("click", () => {
      dom.taskSearchInput.value = "";
      state.searchQuery = "";
      dom.clearSearchBtn.hidden = true;
      renderTasksPage();
      dom.taskSearchInput.focus();
    });

    dom.filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        state.filter = pill.dataset.filter || "all";
        dom.filterPills.forEach((p) => p.classList.toggle("active", p === pill));
        renderTasksPage();
      });
    });

    // Calendar actions
    dom.prevMonthBtn.addEventListener("click", () => {
      state.calendarMonth -= 1;
      if (state.calendarMonth < 0) {
        state.calendarMonth = 11;
        state.calendarYear -= 1;
      }
      renderCalendar();
    });

    dom.nextMonthBtn.addEventListener("click", () => {
      state.calendarMonth += 1;
      if (state.calendarMonth > 11) {
        state.calendarMonth = 0;
        state.calendarYear += 1;
      }
      renderCalendar();
    });

    dom.calendarTodayBtn.addEventListener("click", () => {
      const now = new Date();
      state.calendarYear = now.getFullYear();
      state.calendarMonth = now.getMonth();
      state.selectedCalendarDate = getLocalDateString(now);
      renderCalendar();
    });

    dom.calendarAddForDateBtn.addEventListener("click", () => {
      openAddTaskModal(state.selectedCalendarDate || getLocalDateString());
    });

    // Pomodoro actions
    dom.pomodoroWorkTab.addEventListener("click", () => setPomodoroMode("work"));
    dom.pomodoroBreakTab.addEventListener("click", () => setPomodoroMode("break"));
    dom.pomodoroStartBtn.addEventListener("click", startPomodoro);
    dom.pomodoroPauseBtn.addEventListener("click", pausePomodoro);
    dom.pomodoroResetBtn.addEventListener("click", resetPomodoro);

    dom.quickApplyTimerBtn.addEventListener("click", () => {
      const res = applyTimerDurations(dom.quickWorkInput.value, dom.quickBreakInput.value);
      if (!res.ok) {
        showToast(res.error, "danger");
      }
    });

    // Settings forms
    dom.profileSettingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      dom.nameErrorText.textContent = "";
      const nextName = dom.settingsNameInput.value.trim();
      if (!nextName) {
        dom.nameErrorText.textContent = "Iltimos, bo‘sh bo‘lmagan ism kiriting.";
        return;
      }
      state.settings.userName = nextName;
      saveSettingsToStorage();
      updateClockAndDate();
      showToast("Foydalanuvchi ismi saqlandi", "success");
    });

    dom.selectLightModeBtn.addEventListener("click", () => {
      applyTheme("light");
      showToast("Light Mode yoqildi", "info");
    });

    dom.selectDarkModeBtn.addEventListener("click", () => {
      applyTheme("dark");
      showToast("Dark Mode yoqildi", "info");
    });

    dom.timerSettingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      dom.timerErrorText.textContent = "";
      const res = applyTimerDurations(dom.settingsWorkMinutes.value, dom.settingsBreakMinutes.value);
      if (!res.ok) {
        dom.timerErrorText.textContent = res.error;
      }
    });

    dom.clearAllTasksBtn.addEventListener("click", () => {
      if (state.tasks.length === 0) {
        showToast("Tozalash uchun vazifalar mavjud emas", "info");
        return;
      }
      openConfirmModal(
        "Barcha vazifalarni tozalash",
        "Haqiqatan ham barcha vazifalarni o‘chirib tashlamoqchimisiz? Bu amal barcha rejalarni o‘chiradi.",
        () => {
          clearAllTasks();
        }
      );
    });

    // Task Modal events
    dom.closeTaskModalBtn.addEventListener("click", closeTaskModal);
    dom.cancelTaskModalBtn.addEventListener("click", closeTaskModal);
    dom.taskForm.addEventListener("submit", handleTaskFormSubmit);

    dom.taskModal.addEventListener("click", (e) => {
      if (e.target === dom.taskModal) {
        closeTaskModal();
      }
    });

    // Confirm Modal events
    dom.closeConfirmModalBtn.addEventListener("click", closeConfirmModal);
    dom.cancelConfirmBtn.addEventListener("click", closeConfirmModal);
    dom.acceptConfirmBtn.addEventListener("click", () => {
      const cb = state.confirmCallback;
      closeConfirmModal();
      if (typeof cb === "function") {
        cb();
      }
    });

    dom.confirmModal.addEventListener("click", (e) => {
      if (e.target === dom.confirmModal) {
        closeConfirmModal();
      }
    });

    // Escape key closes active modal or mobile menu
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.confirmModal.hidden) {
          closeConfirmModal();
        } else if (!dom.taskModal.hidden) {
          closeTaskModal();
        } else if (dom.mobileMenuBtn.getAttribute("aria-expanded") === "true") {
          closeMobileMenu();
        }
      }
    });
  }

  // ==========================================================================
  // INITIALIZATION
  // ==========================================================================

  function init() {
    cacheDOM();
    loadFromStorage();
    applyTheme(state.theme);

    pomodoro.remainingSeconds = getModeDurationSeconds("work");
    updatePomodoroLabels();
    renderPomodoroDisplay();
    syncSettingsInputs();

    updateClockAndDate();
    setInterval(updateClockAndDate, 1000);

    renderDashboard();
    renderTasksPage();
    renderCalendar();
    renderStatistics();

    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();