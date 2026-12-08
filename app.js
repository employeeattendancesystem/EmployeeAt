let KEY = "employee-time-attendance-calculator-v1";
const form = document.querySelector("#shift-form");
const employeeInput = document.querySelector("#employee-name");
const dateInput = document.querySelector("#shift-date");
const startInput = document.querySelector("#start-time");
const endInput = document.querySelector("#end-time");
const breakInput = document.querySelector("#break-minutes");
const limitInput = document.querySelector("#regular-limit");
const recordsBody = document.querySelector("#records-body");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
const sortSelect = document.querySelector("#sort-select");
const errorMessage = document.querySelector("#form-error");
const installButton = document.querySelector("#install-button");
let installPrompt = null;
let state = { limit: 8, records: [] };

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { limit: Number(saved.limit) > 0 ? Number(saved.limit) : 8, records: Array.isArray(saved.records) ? saved.records : [] };
  } catch { return { limit: 8, records: [] }; }
}
function saveState() { localStorage.setItem(KEY, JSON.stringify(state)); }
function toMinutes(value) { const [hour, minute] = value.split(":").map(Number); return hour * 60 + minute; }
function hoursText(value) { return Number(value).toFixed(2); }

function updateSummary() {
  const totalRegular = state.records.reduce((sum, row) => sum + row.regular, 0);
  const totalOvertime = state.records.reduce((sum, row) => sum + row.overtime, 0);
  document.querySelector("#shift-count").textContent = state.records.length;
  document.querySelector("#regular-total").textContent = hoursText(totalRegular);
  document.querySelector("#overtime-total").textContent = hoursText(totalOvertime);
  document.querySelector("#worked-total").textContent = hoursText(totalRegular + totalOvertime);
  limitInput.value = String(state.limit);
}

function renderRecords() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const records = [...state.records].filter((row) => row.employee.toLocaleLowerCase().includes(query));
  if (sortSelect.value === "oldest") records.sort((a, b) => a.date.localeCompare(b.date));
  else if (sortSelect.value === "name") records.sort((a, b) => a.employee.localeCompare(b.employee) || b.date.localeCompare(a.date));
  else records.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  document.querySelector("#record-count").textContent = `${records.length} ${records.length === 1 ? "record" : "records"}`;
  recordsBody.replaceChildren();
  emptyState.hidden = records.length > 0;

  records.forEach((row) => {
    const tr = document.createElement("tr");
    const person = document.createElement("td");
    person.textContent = row.employee;
    const date = document.createElement("small");
    date.textContent = row.date;
    person.append(date);
    const shift = document.createElement("td");
    shift.textContent = `${row.start}–${row.end}`;
    const reg = document.createElement("td");
    reg.textContent = `${hoursText(row.regular)} h`;
    const overtime = document.createElement("td");
    overtime.className = row.overtime > 0 ? "overtime-cell" : "";
    overtime.textContent = `${hoursText(row.overtime)} h`;
    const action = document.createElement("td");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-record";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete shift for ${row.employee} on ${row.date}`);
    remove.addEventListener("click", () => deleteRecord(row.id));
    action.append(remove);
    tr.append(person, shift, reg, overtime, action);
    recordsBody.append(tr);
  });
}

function render() { updateSummary(); renderRecords(); }
function deleteRecord(id) { state.records = state.records.filter((row) => row.id !== id); saveState(); render(); }

form.addEventListener("submit", (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  const employee = employeeInput.value.trim();
  const date = dateInput.value;
  const start = startInput.value;
  const end = endInput.value;
  const unpaidBreak = Number(breakInput.value || 0);
  const regularLimit = Number(state.limit);
  if (!employee || !date || !start || !end) {
    errorMessage.textContent = "Enter an employee name, work date, start time, and end time.";
    errorMessage.hidden = false;
    return;
  }
  if (!Number.isInteger(unpaidBreak) || unpaidBreak < 0 || !Number.isFinite(regularLimit) || regularLimit <= 0) {
    errorMessage.textContent = "Break minutes must be zero or more, and the regular-hours limit must be above zero.";
    errorMessage.hidden = false;
    return;
  }
  const startMinutes = toMinutes(start);
  let endMinutes = toMinutes(end);
  if (endMinutes < startMinutes) endMinutes += 24 * 60;
  const totalMinutes = endMinutes - startMinutes - unpaidBreak;
  if (totalMinutes <= 0) {
    errorMessage.textContent = "The shift must be longer than the unpaid break.";
    errorMessage.hidden = false;
    return;
  }
  const worked = totalMinutes / 60;
  const regular = Math.min(worked, regularLimit);
  const overtime = Math.max(0, worked - regularLimit);
  state.records.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, employee, date, start, end, breakMinutes: unpaidBreak, worked, regular, overtime });
  saveState();
  form.reset();
  dateInput.value = today();
  breakInput.value = "0";
  employeeInput.focus();
  render();
});

limitInput.addEventListener("input", () => {
  const limit = Number(limitInput.value);
  if (Number.isFinite(limit) && limit > 0) {
    state.limit = limit;
    state.records = state.records.map((row) => ({ ...row, regular: Math.min(row.worked, limit), overtime: Math.max(0, row.worked - limit) }));
    saveState();
    render();
  }
});
searchInput.addEventListener("input", renderRecords);
sortSelect.addEventListener("change", renderRecords);
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installPrompt = event; });
installButton.addEventListener("click", async () => {
  if (!installPrompt) { alert("To install, use your browser menu and choose Install app or Add to Home Screen."); return; }
  await installPrompt.prompt();
  installPrompt = null;
});
window.addEventListener("appinstalled", () => { installButton.textContent = "App installed"; installButton.disabled = true; });
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch((error) => console.error("Offline support could not start:", error)));
}
dateInput.value = today();

const authPanel = document.querySelector("#auth-panel");
const authForm = document.querySelector("#auth-form");
const authEmail = document.querySelector("#auth-email");
const authPassword = document.querySelector("#auth-password");
const authSubmit = document.querySelector("#auth-submit");
const authMode = document.querySelector("#auth-mode");
const authMessage = document.querySelector("#auth-message");
const appContent = document.querySelector("#app-content");
const signedIn = document.querySelector("#signed-in");
let isSignUp = false;
let supabaseClient;

function showAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("is-error", isError);
  authMessage.hidden = !message;
}
function setSignedIn(session) {
  const user = session?.user;
  authForm.hidden = Boolean(user);
  signedIn.hidden = !user;
  appContent.hidden = !user;
  if (!user) return;
  document.querySelector("#signed-in-email").textContent = `Signed in as ${user.email}`;
  KEY = `employee-time-attendance-calculator-v1:${user.id}`;
  state = loadState();
  render();
}

authMode.addEventListener("click", () => {
  isSignUp = !isSignUp;
  document.querySelector("#auth-title").textContent = isSignUp ? "Create your account" : "Sign in or create an account";
  authSubmit.textContent = isSignUp ? "Create account" : "Sign in";
  authMode.textContent = isSignUp ? "Already have an account? Sign in" : "Create account";
  authPassword.autocomplete = isSignUp ? "new-password" : "current-password";
  showAuthMessage("");
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showAuthMessage("");
  authSubmit.disabled = true;
  try {
    const email = authEmail.value.trim();
    const password = authPassword.value;
    const result = isSignUp
      ? await supabaseClient.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href.split("#")[0].split("?")[0] } })
      : await supabaseClient.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (isSignUp) showAuthMessage("Account created. Check your email and confirm your address before signing in.");
    else showAuthMessage("Signed in successfully.");
  } catch (error) {
    showAuthMessage(error.message || "Authentication failed. Please try again.", true);
  } finally {
    authSubmit.disabled = false;
  }
});

document.querySelector("#reset-password").addEventListener("click", async () => {
  const email = authEmail.value.trim();
  if (!email) { showAuthMessage("Enter your email address first.", true); authEmail.focus(); return; }
  try {
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split("#")[0].split("?")[0] });
    if (error) throw error;
    showAuthMessage("If an account exists for that address, a password reset email is on its way.");
  } catch (error) { showAuthMessage(error.message || "Could not send the reset email.", true); }
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();
  if (error) showAuthMessage(error.message, true);
});

async function initializeAuth() {
  const config = window.SUPABASE_CONFIG || {};
  if (!config.url || !config.anonKey || config.url.includes("YOUR_PROJECT") || config.anonKey.includes("YOUR_SUPABASE")) {
    showAuthMessage("Set your Supabase project URL and anon key in supabase-config.js to enable accounts.", true);
    return;
  }
  if (!window.supabase?.createClient) {
    showAuthMessage("Could not load Supabase. Check your internet connection and refresh.", true);
    return;
  }
  supabaseClient = window.supabase.createClient(config.url, config.anonKey);
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) showAuthMessage(error.message, true);
  setSignedIn(data?.session);
  supabaseClient.auth.onAuthStateChange((_event, session) => setSignedIn(session));
}
initializeAuth();
