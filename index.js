// HealthFlow - a small personal wellness tracker.
// Information is saved in this browser using localStorage.

const STORAGE_KEY = "healthFlowData";

const todayKey = new Date().toLocaleDateString("en-CA");

const defaultData = {
  days: {},
  activities: [],
  waterEntries: [],
  journal: {}
};

let data = loadData();

// Load saved information from the browser.
function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return structuredClone(defaultData);
    }

    const parsed = JSON.parse(saved);

    return {
      days: parsed.days || {},
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      waterEntries: Array.isArray(parsed.waterEntries)
        ? parsed.waterEntries
        : [],
      journal: parsed.journal || {}
    };

  } catch (error) {
    console.warn("Could not read saved HealthFlow data.", error);
    return structuredClone(defaultData);
  }
}

// Save information in the browser.
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Get today's information.
function getToday() {
  if (!data.days[todayKey]) {
    data.days[todayKey] = {
      sleep: "",
      steps: 0,
      water: 0,
      waterGoal: 2000,
      mood: ""
    };
  }

  return data.days[todayKey];
}

// Prevent user-entered text from being treated as HTML.
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Format numbers using Indian number formatting.
function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

// Switch between dashboard pages.
function showPage(pageName) {
  const pages = ["home", "activity", "water", "journal"];

  const page = pages.includes(pageName) ? pageName : "home";

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle(
      "active",
      section.id === `page-${page}`
    );
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const titles = {
    home: "Good day, take care of yourself.",
    activity: "Make room for a little movement.",
    water: "A little hydration goes a long way.",
    journal: "Take a moment for yourself."
  };

  document.getElementById("pageTitle").textContent = titles[page];
}

// Navigation buttons.
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

// Update the dashboard summary.
function renderSummary() {
  const today = getToday();

  document.getElementById("sleepSummary").textContent =
    today.sleep === "" ? "—" : today.sleep;

  document.getElementById("waterSummary").innerHTML =
    `${formatNumber(today.water)} <em>ml</em>`;

  document.getElementById("stepsSummary").textContent =
    formatNumber(today.steps);

  document.getElementById("moodSummary").textContent =
    today.mood || "Not set";

  document.getElementById("activitySteps").textContent =
    formatNumber(today.steps);

  // Show saved values inside the form.
  document.getElementById("sleepInput").value = today.sleep;

  document.getElementById("stepsInput").value =
    today.steps || "";

  document.getElementById("waterGoalInput").value =
    today.waterGoal;

  renderWater();
  renderMood();
}

// Update the water tracker.
function renderWater() {
  const today = getToday();

  const goal = Math.max(
    1,
    Number(today.waterGoal) || 2000
  );

  const amount = Number(today.water) || 0;

  const percent = Math.min(
    100,
    Math.round((amount / goal) * 100)
  );

  const remaining = Math.max(0, goal - amount);

  document.getElementById("waterAmount").textContent =
    `${formatNumber(amount)} ml`;

  document.getElementById("waterPercent").textContent =
    `${percent}%`;

  document.getElementById("waterRemaining").textContent =
    remaining
      ? `${formatNumber(remaining)} ml to go`
      : "Daily goal reached";

  // Dashboard progress bar.
  document.getElementById("waterBar").style.width =
    `${percent}%`;

  // Circular progress indicator.
  document.getElementById("waterCircle").style.background =
    `conic-gradient(#56b4a1 ${percent * 3.6}deg, #e8f3f0 0deg)`;

  // Water page values.
  document.getElementById("waterPageAmount").textContent =
    `${formatNumber(amount)} ml`;

  document.getElementById("waterPageGoal").textContent =
    `Daily goal: ${formatNumber(goal)} ml`;

  document.getElementById("waterPageBar").style.width =
    `${percent}%`;

  document.getElementById("waterPagePercent").textContent =
    `${percent}% of your daily goal`;

  // Show today's water entries.
  const entries = data.waterEntries.filter(entry => {
    return entry.date === todayKey;
  });

  document.getElementById("waterEntryCount").textContent =
    `${entries.length} entries`;

  document.getElementById("waterEmpty").hidden =
    entries.length > 0;

  document.getElementById("waterEntryList").innerHTML =
    [...entries].reverse().map(entry => `
      <div class="entry-row">
        <div>
          <strong>${formatNumber(entry.amount)} ml</strong>
          <small>Added at ${escapeHTML(entry.time)}</small>
        </div>

        <button
          class="remove-entry"
          type="button"
          data-remove-water="${entry.id}"
          aria-label="Remove water entry"
        >×</button>
      </div>
    `).join("");
}

// Add water to today's total.
function addWater(amount) {
  const today = getToday();
  const value = Number(amount);

  if (
    !Number.isFinite(value) ||
    value <= 0 ||
    value > 5000
  ) {
    alert("Please enter an amount between 1 and 5,000 ml.");
    return;
  }

  today.water += value;

  data.waterEntries.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: todayKey,
    amount: value,
    time: new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit"
    })
  });

  saveData();
  renderSummary();
}

// Quick water buttons.
document.querySelectorAll("[data-water]").forEach(button => {
  button.addEventListener("click", () => {
    addWater(button.dataset.water);
  });
});

// Add a custom water amount.
function customWater() {
  const amount = prompt(
    "How much water did you drink? Enter ml:"
  );

  if (amount === null || amount.trim() === "") {
    return;
  }

  addWater(amount);
}

document.getElementById("customWaterButton")
  .addEventListener("click", customWater);

document.getElementById("waterCustomPage")
  .addEventListener("click", customWater);

// Remove a water entry.
document.getElementById("waterEntryList")
  .addEventListener("click", event => {

    const button = event.target.closest("[data-remove-water]");

    if (!button) {
      return;
    }

    const entryId = Number(button.dataset.removeWater);

    const entry = data.waterEntries.find(item => {
      return item.id === entryId;
    });

    if (!entry) {
      return;
    }

    const today = getToday();

    today.water = Math.max(
      0,
      today.water - entry.amount
    );

    data.waterEntries = data.waterEntries.filter(item => {
      return item.id !== entryId;
    });

    saveData();
    renderSummary();
  });

// Update the selected mood.
function renderMood() {
  const today = getToday();

  document.querySelectorAll("[data-mood]").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.mood === today.mood
    );
  });

  document.getElementById("moodSaved").textContent =
    today.mood
      ? `Today's mood saved as: ${today.mood}`
      : "Your check-in is just for you.";
}

// Mood selection buttons.
document.getElementById("moodOptions")
  .addEventListener("click", event => {

    const button = event.target.closest("[data-mood]");

    if (!button) {
      return;
    }

    getToday().mood = button.dataset.mood;

    saveData();
    renderSummary();
  });

// Save sleep, steps and water goal.
document.getElementById("dailyForm")
  .addEventListener("submit", event => {

    event.preventDefault();

    const sleep =
      document.getElementById("sleepInput").value;

    const steps =
      document.getElementById("stepsInput").value;

    const goal =
      document.getElementById("waterGoalInput").value;

    if (
      sleep !== "" &&
      (Number(sleep) < 0 || Number(sleep) > 24)
    ) {
      alert("Sleep hours must be between 0 and 24.");
      return;
    }

    if (
      steps !== "" &&
      (Number(steps) < 0 || Number(steps) > 100000)
    ) {
      alert("Please enter a valid step count.");
      return;
    }

    if (
      !goal ||
      Number(goal) < 250 ||
      Number(goal) > 10000
    ) {
      alert("Your water goal must be between 250 and 10,000 ml.");
      return;
    }

    const today = getToday();

    today.sleep = sleep;
    today.steps = Number(steps) || 0;
    today.waterGoal = Number(goal);

    saveData();
    renderSummary();

    alert("Today's wellness log has been saved.");
  });

// Display today's activities.
function renderActivities() {
  const entries = data.activities.filter(item => {
    return item.date === todayKey;
  });

  document.getElementById("activityCount").textContent =
    `${entries.length} ${
      entries.length === 1 ? "activity" : "activities"
    }`;

  document.getElementById("activityEmpty").hidden =
    entries.length > 0;

  document.getElementById("activityList").innerHTML =
    [...entries].reverse().map(item => `
      <div class="activity-row">
        <div>
          <strong>${escapeHTML(item.name)}</strong>
          <small>${formatNumber(item.duration)} minutes</small>
        </div>

        <span class="row-value">
          ${
            item.steps
              ? `${formatNumber(item.steps)} steps`
              : "Logged"
          }
        </span>

        <button
          class="remove-entry"
          type="button"
          data-remove-activity="${item.id}"
          aria-label="Remove activity"
        >×</button>
      </div>
    `).join("");
}

// Add a new activity.
document.getElementById("activityForm")
  .addEventListener("submit", event => {

    event.preventDefault();

    const name =
      document.getElementById("activityName").value.trim();

    const duration =
      Number(document.getElementById("activityDuration").value);

    const steps =
      Number(document.getElementById("activityStepsInput").value) || 0;

    if (
      !name ||
      duration < 1 ||
      duration > 1440 ||
      steps < 0
    ) {
      alert("Please enter a valid activity and duration.");
      return;
    }

    data.activities.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      date: todayKey,
      name,
      duration,
      steps
    });

    // Add activity steps to the daily step count.
    if (steps > 0) {
      getToday().steps += steps;
    }

    saveData();

    event.target.reset();

    renderActivities();
    renderSummary();
  });

// Remove an activity.
document.getElementById("activityList")
  .addEventListener("click", event => {

    const button = event.target.closest("[data-remove-activity]");

    if (!button) {
      return;
    }

    const id = Number(button.dataset.removeActivity);

    const activity = data.activities.find(item => {
      return item.id === id;
    });

    if (activity && activity.steps) {
      getToday().steps = Math.max(
        0,
        getToday().steps - activity.steps
      );
    }

    data.activities = data.activities.filter(item => {
      return item.id !== id;
    });

    saveData();

    renderActivities();
    renderSummary();
  });

// Load today's journal entry.
function renderJournal() {
  const note = data.journal[todayKey] || "";

  document.getElementById("journalText").value = note;

  document.getElementById("characterCount").textContent =
    `${note.length} / 1200`;
}

// Update the journal character count.
document.getElementById("journalText")
  .addEventListener("input", event => {

    document.getElementById("characterCount").textContent =
      `${event.target.value.length} / 1200`;
  });

// Save the journal entry.
document.getElementById("journalForm")
  .addEventListener("submit", event => {

    event.preventDefault();

    data.journal[todayKey] =
      document.getElementById("journalText").value.trim();

    saveData();

    document.getElementById("journalSaved").textContent =
      "Your journal entry has been saved on this device.";
  });

// Display today's date.
document.getElementById("todayDate").textContent =
  new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

// Load saved information when the website opens.
renderSummary();
renderActivities();
renderJournal();