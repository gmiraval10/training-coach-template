const toast = document.getElementById("toast");
const form = document.getElementById("form");
const dayGrid = document.getElementById("dayGrid");
const coachGrid = document.getElementById("coachGrid");
const experienceSelect = document.getElementById("experienceSelect");
const goalSelect = document.getElementById("goalSelect");
const networkUrl = document.getElementById("networkUrl");
const hevyStatus = document.getElementById("hevyStatus");
const hevyFile = document.getElementById("hevyFile");
const hevyForce = document.getElementById("hevyForce");
const hevyImportBtn = document.getElementById("hevyImportBtn");

let meta = {};
let athlete = {};
let coaches = [];
let selectedDays = new Set();

function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.hidden = false;
  toast.classList.toggle("error", isError);
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}

function setNested(obj, path, value) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur[parts[i]] = cur[parts[i]] ?? {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function getNested(obj, path) {
  return path.split(".").reduce((a, k) => (a == null ? undefined : a[k]), obj);
}

function renderDays() {
  dayGrid.innerHTML = "";
  (meta.dayOptions || []).forEach((day) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "day-chip" + (selectedDays.has(day) ? " active" : "");
    btn.textContent = day.charAt(0).toUpperCase() + day.slice(1);
    btn.addEventListener("click", () => {
      if (selectedDays.has(day)) selectedDays.delete(day);
      else selectedDays.add(day);
      renderDays();
    });
    dayGrid.appendChild(btn);
  });
}

function renderCoaches() {
  coachGrid.innerHTML = "";
  const defaultId = athlete?.coaching?.defaultCoachId || "general";
  coaches.forEach((c) => {
    const label = document.createElement("label");
    label.className = "coach-option";
    label.innerHTML = `
      <input type="radio" name="defaultCoach" value="${c.id}" ${c.id === defaultId ? "checked" : ""} />
      <div class="meta">
        <div class="name">${c.emoji || ""} ${c.name}${c.id === defaultId ? " · predeterminado" : ""}</div>
        <div class="desc">${c.description || ""}</div>
      </div>`;
    coachGrid.appendChild(label);
  });
}

function fillSelect(select, options, selected) {
  select.innerHTML = "";
  options.forEach((opt) => {
    const el = document.createElement("option");
    if (typeof opt === "string") {
      el.value = opt;
      el.textContent = opt.charAt(0).toUpperCase() + opt.slice(1);
    } else {
      el.value = opt.id;
      el.textContent = opt.label;
    }
    if (el.value === selected) el.selected = true;
    select.appendChild(el);
  });
}

function populateForm() {
  form.querySelectorAll("[name]").forEach((el) => {
    if (el.name === "health.injuriesText") {
      el.value = (athlete.health?.injuries || []).join("\n");
      return;
    }
    const val = getNested(athlete, el.name);
    if (val != null && val !== "") el.value = val;
  });
  selectedDays = new Set(athlete.schedule?.preferredDays || []);
  renderDays();
  renderCoaches();
}

function collectForm() {
  const data = JSON.parse(JSON.stringify(athlete));
  form.querySelectorAll("[name]").forEach((el) => {
    if (el.name === "health.injuriesText") return;
    let val = el.value;
    if (el.type === "number" && val !== "") val = Number(val);
    if (el.type === "number" && val === "") val = null;
    if (el.name === "profile.age" && val === "") val = null;
    setNested(data, el.name, val);
  });
  data.health.injuries = (form.querySelector('[name="health.injuriesText"]').value || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  delete data.health.injuriesText;
  data.schedule.preferredDays = [...selectedDays];
  const coachRadio = form.querySelector('input[name="defaultCoach"]:checked');
  data.coaching.defaultCoachId = coachRadio?.value || data.coaching?.defaultCoachId || "general";
  data.coaching.language = data.coaching?.language || "es";
  return data;
}

async function load() {
  const [metaRes, athleteRes, coachesRes] = await Promise.all([
    fetch("/api/meta"),
    fetch("/api/athlete"),
    fetch("/api/coaches"),
  ]);
  meta = await metaRes.json();
  athlete = await athleteRes.json();
  const coachesData = await coachesRes.json();
  coaches = coachesData.coaches || [];

  if (meta.networkUrl && meta.networkUrl !== meta.localUrl) {
    networkUrl.hidden = false;
    networkUrl.innerHTML = `Desde el celular (misma Wi‑Fi): <strong>${meta.networkUrl}</strong>`;
  }
  if (meta.coachLabUrl) {
    const link = document.querySelector('header .subtitle a');
    if (link) link.href = meta.coachLabUrl;
  }

  fillSelect(experienceSelect, meta.experienceOptions, athlete.profile?.experience || "intermedio");
  fillSelect(goalSelect, meta.goalOptions, athlete.goals?.primary || "hypertrophy");
  populateForm();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = collectForm();
  try {
    const res = await fetch("/api/athlete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Error al guardar");
    athlete = data;
    renderCoaches();
    showToast("Guardado. El agente y memory/athlete-profile.md están actualizados.");
  } catch {
    showToast("No se pudo guardar.", true);
  }
});

load().catch(() => showToast("No se pudo conectar al servidor.", true));

async function refreshHevyStatus() {
  if (!hevyStatus) return;
  try {
    const res = await fetch("/api/hevy/status");
    const data = await res.json();
    if (data.hasCsv) {
      hevyStatus.textContent = `CSV en repo · ~${data.csvLines} líneas · ${data.workoutFiles} entrenamientos en workouts/`;
    } else {
      hevyStatus.textContent = "Sin CSV aún. Subí el export de Hevy (Settings → Export Data → Workouts).";
    }
  } catch {
    hevyStatus.textContent = "No se pudo leer el estado del import.";
  }
}

refreshHevyStatus();

hevyImportBtn?.addEventListener("click", async () => {
  const file = hevyFile?.files?.[0];
  if (!file) {
    showToast("Elegí un archivo .csv", true);
    return;
  }
  hevyImportBtn.disabled = true;
  const fd = new FormData();
  fd.append("file", file);
  if (hevyForce?.checked) fd.append("force", "true");
  try {
    const res = await fetch("/api/hevy/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || "Import falló");
    showToast(`Importado: ${data.created} nuevos, ${data.skipped} omitidos (${data.workouts} sesiones).`);
    refreshHevyStatus();
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Error al importar", true);
  } finally {
    hevyImportBtn.disabled = false;
  }
});
