// ==========================================================
// HelpDesk AI - app logic (v2)
// Files load in this order: icons.js → team.js → smart.js → app.js
// ==========================================================

// ---------- 1. Grab the elements we need from the page ----------
const form         = document.getElementById("ticketForm");
const nameInput    = document.getElementById("name");
const deptInput    = document.getElementById("department");
const titleInput   = document.getElementById("title");
const detailsInput = document.getElementById("details");
const submitNotice = document.getElementById("submitNotice");
const aiPreview    = document.getElementById("aiPreview");
const myTicketList = document.getElementById("myTicketList");
const myEmpty      = document.getElementById("myEmpty");

const queueList  = document.getElementById("queueList");
const queueEmpty = document.getElementById("queueEmpty");
const tableHead  = document.querySelector(".table-head");
const searchBox  = document.getElementById("searchBox");
const teamFilter = document.getElementById("teamFilter");
const queueBadge = document.getElementById("queueBadge");

const navLinks          = document.querySelectorAll(".nav-link");
const sections          = document.querySelectorAll(".section");
const roleButtons       = document.querySelectorAll(".role-btn");
const pageTitle         = document.getElementById("pageTitle");
const pageSubtitle      = document.getElementById("pageSubtitle");
const signedInBox       = document.getElementById("signedInBox");
const currentUserSelect = document.getElementById("currentUser");
const meAvatar          = document.getElementById("meAvatar");
const meTeam            = document.getElementById("meTeam");

const urgentList    = document.getElementById("urgentList");
const teamStats     = document.getElementById("teamStats");
const categoryStats = document.getElementById("categoryStats");
const teamTabs      = document.getElementById("teamTabs");
const teamsContent  = document.getElementById("teamsContent");
const kbTabs        = document.getElementById("kbTabs");
const kbContent     = document.getElementById("kbContent");

const overlay  = document.getElementById("overlay");
const drawer   = document.getElementById("drawer");
const modal    = document.getElementById("modal");
const modalBox = document.getElementById("modalBox");
const toasts   = document.getElementById("toasts");

// ---------- 2. Our data and the app's current state ----------
const STORAGE_KEY = "helpdesk-tickets";
const USER_KEY    = "helpdesk-user";
const LOAD_DELAY  = 450;   // how long the "loading" animation shows (milliseconds)

let tickets        = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentUserId  = localStorage.getItem(USER_KEY) || "lerato";
let queueFilter    = "All";     // which queue sub-tab is selected
let currentTeamTab = "All";     // which Teams & People sub-tab is selected
let openTicketId   = null;      // the ticket shown in the drawer
let drawerMode     = "it";      // "it" (can act) or "employee" (read only)
let modalTicketId  = null;      // the ticket in the escalate/resolve window

// Older tickets were created before newer features existed, so fill in the gaps
tickets.forEach(function (ticket) {
  if (!ticket.category) Object.assign(ticket, analyseTicket(ticket.title + " " + ticket.details));
  if (!ticket.suggestedTeam) ticket.suggestedTeam = TEAM_BY_CATEGORY[ticket.category] || "IT Support";
  if (!TEAM_NAMES.includes(ticket.team)) ticket.team = "Service Desk";
  if (!ticket.history) ticket.history = [{ at: ticket.createdAt, text: "Ticket logged and sent to the Service Desk" }];
  if (!ticket.department) ticket.department = "Not specified";
  if (ticket.assignee === undefined) ticket.assignee = null;
});

// The IT person who is "signed in"
function me() {
  return findPerson(currentUserId) || ALL_STAFF[0];
}

// ---------- 3. Employee submits the form ----------
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const title    = titleInput.value.trim();
  const details  = detailsInput.value.trim();
  const analysis = analyseTicket(title + " " + details);

  const ticket = {
    id: Date.now(),
    name: nameInput.value.trim(),
    department: deptInput.value,
    title: title,
    details: details,
    status: "Open",
    createdAt: new Date().toISOString(),
    resolution: "",
    category: analysis.category,
    priority: analysis.priority,
    slaMinutes: analysis.slaMinutes,
    suggestions: analysis.suggestions,
    suggestedTeam: analysis.suggestedTeam,
    team: "Service Desk",       // every ticket lands at the Service Desk first
    assignee: null,             // nobody picked it up yet
    escalated: false,
    history: []
  };
  addHistory(ticket, `Logged by ${ticket.name} (${ticket.department}). Sent to the Service Desk.`);

  tickets.unshift(ticket);
  saveTickets();
  form.reset();
  updateAiPreview();
  renderAll();

  submitNotice.innerHTML = `
    ${icon("checkCircle", 20)}
    <div>
      <strong>Ticket ${ticketNo(ticket)} was sent to the IT Service Desk.</strong><br>
      AI triage: ${ticket.category} · ${ticket.priority} priority · fix within ${formatDuration(ticket.slaMinutes)} ·
      suggested team <strong>${ticket.suggestedTeam}</strong>.<br>
      Switch to <strong>IT Staff</strong> at the top right to see it arrive in the Ticket Queue.
    </div>`;
  submitNotice.hidden = false;

  openPanel("req-mine");
  toast(`Ticket ${ticketNo(ticket)} submitted`);
});

// ---------- 4. Live AI preview while the employee types ----------
function updateAiPreview() {
  const text = titleInput.value + " " + detailsInput.value;

  if (text.trim() === "") {
    aiPreview.innerHTML = `<p class="ai-placeholder">Start typing and the AI will suggest the category, priority,
      target fix time and the IT team that should handle it.</p>`;
    return;
  }

  const a = analyseTicket(text);
  aiPreview.innerHTML = `
    <div class="ai-row"><span>Category</span><b class="t-subject">${icon(categoryIcon(a.category), 16)} ${a.category}</b></div>
    <div class="ai-row"><span>Priority</span><span class="prio prio-${a.priority.toLowerCase()}">${a.priority}</span></div>
    <div class="ai-row"><span>Target fix time</span><b>${formatDuration(a.slaMinutes)}</b></div>
    <div class="ai-row"><span>Likely IT team</span><b>${a.suggestedTeam}</b></div>
    <div class="ai-tip">${icon("lightbulb", 18)}<span><strong>Try this first:</strong> ${a.suggestions[0]}</span></div>`;
}

titleInput.addEventListener("input", updateAiPreview);
detailsInput.addEventListener("input", updateAiPreview);

// ---------- 5. Navigation: roles, sidebar, sub-tabs ----------

// 5a. Sidebar: show the clicked section, hide the others
navLinks.forEach(function (link) {
  link.addEventListener("click", function () {
    navLinks.forEach(function (l) { l.classList.remove("active"); });
    link.classList.add("active");

    sections.forEach(function (section) {
      section.classList.toggle("active", section.id === link.dataset.section);
    });

    pageTitle.textContent    = link.dataset.title;
    pageSubtitle.textContent = link.dataset.subtitle;
    closeDrawer();
    window.scrollTo(0, 0);
  });
});

// 5b. Sub-tabs that switch panels (data-panel)
function openPanel(panelId) {
  const panel   = document.getElementById(panelId);
  const section = panel.closest(".section");

  section.querySelectorAll(".subtab[data-panel]").forEach(function (tab) {
    tab.classList.toggle("active", tab.dataset.panel === panelId);
  });
  section.querySelectorAll(".panel").forEach(function (p) {
    p.classList.toggle("active", p === panel);
  });
}

document.addEventListener("click", function (event) {
  const tab = event.target.closest(".subtab[data-panel]");
  if (tab) openPanel(tab.dataset.panel);
});

// 5c. "Employee / IT Staff" switch
function setRole(role) {
  roleButtons.forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.role === role);
  });

  document.querySelectorAll(".sidebar [data-role]").forEach(function (item) {
    item.classList.toggle("role-hidden", item.dataset.role !== role);
  });

  signedInBox.classList.toggle("role-hidden", role !== "it");
  document.querySelector(`.nav-link[data-role="${role}"]`).click();
}

roleButtons.forEach(function (btn) {
  btn.addEventListener("click", function () { setRole(btn.dataset.role); });
});

// 5d. "Signed in as": which IT person is using the system
currentUserSelect.innerHTML = TEAMS.map(function (team) {
  const options = team.members.map(function (m) {
    return `<option value="${m.id}">${m.name}</option>`;
  }).join("");
  return `<optgroup label="${team.name}">${options}</optgroup>`;
}).join("");

currentUserSelect.addEventListener("change", function () {
  currentUserId = currentUserSelect.value;
  localStorage.setItem(USER_KEY, currentUserId);
  updateMe();
  renderAll();
  toast(`Signed in as ${me().name} (${me().role})`);
});

function updateMe() {
  const person = me();
  currentUserSelect.value  = person.id;
  meAvatar.textContent     = initials(person.name);
  meAvatar.style.background = findTeam(person.team).color;
  meTeam.textContent       = `Signed in · ${person.team}`;
}

// ---------- 6. Ticket queue (IT staff) ----------
const filterTabs = document.querySelectorAll(".subtab[data-filter]");

filterTabs.forEach(function (tab) {
  tab.addEventListener("click", function () {
    filterTabs.forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");
    queueFilter = tab.dataset.filter;
    renderQueue();
  });
});

teamFilter.innerHTML += TEAM_NAMES.map(function (name) { return `<option>${name}</option>`; }).join("");
teamFilter.addEventListener("change", renderQueue);
searchBox.addEventListener("input", renderQueue);

// Does a ticket belong in a queue sub-tab?
function passesTab(ticket, tab) {
  if (tab === "All")      return true;
  if (tab === "Mine")     return ticket.assignee === currentUserId;
  if (tab === "MyTeam")   return ticket.team === me().team;
  if (tab === "Breached") return isBreached(ticket);
  return ticket.status === tab;
}

function matchesFilters(ticket) {
  const query = searchBox.value.trim().toLowerCase();
  const text  = (ticketNo(ticket) + " " + ticket.title + " " + ticket.name + " " + ticket.department).toLowerCase();

  if (query && !text.includes(query)) return false;
  if (teamFilter.value !== "All" && ticket.team !== teamFilter.value) return false;
  return passesTab(ticket, queueFilter);
}

function renderQueue() {
  const list = tickets.slice().sort(agentOrder).filter(matchesFilters);
  queueList.innerHTML = list.map(queueRowHTML).join("");
  queueEmpty.classList.toggle("show", list.length === 0);
  tableHead.style.display = list.length === 0 ? "none" : "";
}

function queueRowHTML(t) {
  return `
    <button class="trow" data-open="${t.id}">
      <span class="t-id">${ticketNo(t)}</span>
      <span class="t-subject">
        <span class="cat-ico">${icon(categoryIcon(t.category))}</span>
        <span class="t-text">
          <strong>${escapeHTML(t.title)}</strong>
          <small>${escapeHTML(t.name)} · ${escapeHTML(t.department)} · ${timeAgo(t.createdAt)}</small>
        </span>
      </span>
      <span class="t-prio"><span class="prio prio-${t.priority.toLowerCase()}">${t.priority}</span></span>
      <span class="t-assignee">${assigneeHTML(t)}</span>
      <span class="t-sla">${slaHTML(t)}</span>
      <span class="t-status"><span class="badge ${statusClass(t.status)}">${t.status}</span></span>
    </button>`;
}

// Who has the ticket: a person, or the whole team queue
function assigneeHTML(t) {
  const person = t.assignee ? findPerson(t.assignee) : null;
  if (person) {
    return `${avatarHTML(person, "avatar-sm")}
      <span class="t-text"><strong>${person.name}</strong><small>${t.team}</small></span>`;
  }
  return `${teamIconHTML(t.team, 16)}
    <span class="t-text"><strong>${t.team}</strong><small>Team queue</small></span>`;
}

// The order IT should work in: unresolved first, High priority on top, oldest first
const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };

function agentOrder(a, b) {
  const aDone = a.status === "Resolved";
  const bDone = b.status === "Resolved";
  if (aDone !== bDone) return aDone ? 1 : -1;

  const byPriority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  if (byPriority !== 0) return byPriority;

  return a.id - b.id;
}

// Clicking a row (in the queue or on the dashboard) opens the ticket
queueList.addEventListener("click", function (event) {
  const row = event.target.closest("[data-open]");
  if (row) openTicket(Number(row.dataset.open), "it");
});

urgentList.addEventListener("click", function (event) {
  const row = event.target.closest("[data-open]");
  if (row) openTicket(Number(row.dataset.open), "it");
});

// ---------- 7. Employee "My tickets" ----------
function renderMyTickets() {
  myTicketList.innerHTML = tickets.map(function (t) {
    const person = t.assignee ? findPerson(t.assignee) : null;
    return `
      <button class="my-ticket" data-open="${t.id}">
        <span class="my-ticket-top">
          <span class="t-subject">
            <span class="cat-ico">${icon(categoryIcon(t.category))}</span>
            <span class="t-text">
              <strong>${escapeHTML(t.title)}</strong>
              <small>${ticketNo(t)} · logged ${formatDate(t.createdAt)}</small>
            </span>
          </span>
          <span class="badge ${statusClass(t.status)}">${t.status}</span>
        </span>
        <span class="my-ticket-meta">
          <span class="t-subject">${icon("users", 14)} With ${t.team}${person ? " · " + person.name : ""}</span>
          <span class="prio prio-${t.priority.toLowerCase()}">${t.priority} priority</span>
          ${slaHTML(t)}
        </span>
        ${trackerHTML(t)}
      </button>`;
  }).join("");

  myEmpty.classList.toggle("show", tickets.length === 0);
}

myTicketList.addEventListener("click", function (event) {
  const card = event.target.closest("[data-open]");
  if (card) openTicket(Number(card.dataset.open), "employee");
});

// Progress bar: Logged → Assigned → In progress → Resolved
function trackerHTML(t) {
  const assigned = t.assignee || t.escalated || t.status !== "Open";
  const working  = t.status !== "Open";
  const resolved = t.status === "Resolved";
  return `
    <span class="tracker">
      <span class="done">Logged</span>
      <span class="${assigned ? "done" : ""}">Assigned</span>
      <span class="${working ? "done" : ""}">In progress</span>
      <span class="${resolved ? "done" : ""}">Resolved</span>
    </span>`;
}

// ---------- 8. Ticket details drawer (slides in from the right) ----------
function openTicket(id, mode) {
  openTicketId = id;
  drawerMode   = mode;

  drawer.innerHTML = `
    <div class="drawer-head"><div class="skeleton w40" style="width:140px"></div>
      <button class="icon-btn" data-close aria-label="Close">${icon("x")}</button></div>
    <div class="drawer-body">${loadingHTML()}</div>`;
  drawer.classList.add("open");
  overlay.classList.add("open");

  // show the loading animation for a moment, then the real content
  setTimeout(function () {
    if (openTicketId === id) renderDrawer();
  }, LOAD_DELAY);
}

function closeDrawer() {
  drawer.classList.remove("open");
  overlay.classList.remove("open");
  openTicketId = null;
}

overlay.addEventListener("click", closeDrawer);

function renderDrawer() {
  const t = findTicket(openTicketId);
  if (!t) { closeDrawer(); return; }

  const isIT   = drawerMode === "it";
  const person = t.assignee ? findPerson(t.assignee) : null;

  const timeline = t.history.slice().reverse().map(function (h) {
    return `<li><time>${formatDate(h.at)}</time>${escapeHTML(h.text)}</li>`;
  }).join("");

  drawer.innerHTML = `
    <div class="drawer-head">
      <div class="drawer-head-left">
        <span class="t-id">${ticketNo(t)}</span>
        <span class="badge ${statusClass(t.status)}">${t.status}</span>
        ${t.escalated ? `<span class="chip chip-escalated">${icon("forward", 12)} Escalated</span>` : ""}
      </div>
      <button class="icon-btn" data-close aria-label="Close">${icon("x")}</button>
    </div>

    <div class="drawer-body">
      <div>
        <h3 class="drawer-title">${escapeHTML(t.title)}</h3>
        <p class="drawer-sub">Logged by <b>${escapeHTML(t.name)}</b> · ${escapeHTML(t.department)} · ${formatDate(t.createdAt)}</p>
      </div>

      <div class="detail-grid">
        ${detailHTML("tag", "Category", `${icon(categoryIcon(t.category), 16)} ${t.category}`)}
        ${detailHTML("flag", "Priority", `<span class="prio prio-${t.priority.toLowerCase()}">${t.priority}</span>`)}
        ${detailHTML("clock", "SLA", slaHTML(t))}
        ${detailHTML("calendar", "Target fix time", formatDuration(t.slaMinutes))}
        ${detailHTML("users", "Team", `${teamIconHTML(t.team, 14, "mini")} ${t.team}`)}
        ${detailHTML("userCheck", "Assigned to", person ? `${avatarHTML(person, "avatar-sm")} ${person.name}` : "Team queue")}
      </div>

      ${isIT ? "" : `<div class="block"><h4>${icon("listCheck", 14)} Progress</h4>${trackerHTML(t)}</div>`}

      ${t.details ? `<div class="block"><h4>${icon("message", 14)} Description</h4><p>${escapeHTML(t.details)}</p></div>` : ""}

      ${t.resolution ? `
        <div class="resolution">${icon("checkCircle", 20)}
          <div><strong>Resolved${t.resolutionType ? " · " + t.resolutionType : ""}</strong><br>${escapeHTML(t.resolution)}</div>
        </div>` : ""}

      ${aiBlockHTML(t, isIT)}

      <div class="block">
        <h4>${icon("history", 14)} Activity</h4>
        <ul class="timeline">${timeline}</ul>
      </div>
    </div>

    ${isIT ? drawerActionsHTML(t) : ""}`;
}

function detailHTML(iconName, label, value) {
  return `<div><small>${icon(iconName, 14)} ${label}</small><b>${value}</b></div>`;
}

// AI suggestions inside the drawer (hidden once resolved)
function aiBlockHTML(t, isIT) {
  if (t.status === "Resolved" || !t.suggestions) return "";
  const steps = t.suggestions.map(function (s) { return `<li>${s}</li>`; }).join("");

  return `
    <div class="ai-block">
      <div class="ai-block-top">
        <h4 class="t-subject" style="margin:0">${icon("sparkles", 16)} ${isIT ? "AI triage" : "Try this while you wait"}</h4>
        ${isIT ? `<span class="chip chip-ai">Suggested team: ${t.suggestedTeam}</span>` : ""}
      </div>
      <ol>${steps}</ol>
    </div>`;
}

// The buttons at the bottom of the drawer depend on the ticket's status
function drawerActionsHTML(t) {
  const deleteBtn = `<span class="spacer"></span>
    <button class="btn btn-ghost-danger" data-act="delete">${icon("trash", 16)} Delete</button>`;

  if (t.status === "Open") {
    return `<div class="drawer-actions">
      <button class="btn btn-primary" data-act="start">${icon("play", 16)} Start work</button>
      <button class="btn btn-warn" data-act="escalate">${icon("forward", 16)} Escalate</button>
      ${deleteBtn}</div>`;
  }
  if (t.status === "In progress") {
    return `<div class="drawer-actions">
      <button class="btn btn-success" data-act="resolve">${icon("check", 16)} Resolve</button>
      <button class="btn btn-warn" data-act="escalate">${icon("forward", 16)} Escalate</button>
      ${deleteBtn}</div>`;
  }
  return `<div class="drawer-actions">
    <button class="btn btn-secondary" data-act="reopen">${icon("reopen", 16)} Reopen</button>
    ${deleteBtn}</div>`;
}

drawer.addEventListener("click", function (event) {
  if (event.target.closest("[data-close]")) { closeDrawer(); return; }

  const btn = event.target.closest("[data-act]");
  if (!btn) return;
  const t = findTicket(openTicketId);
  const act = btn.dataset.act;

  if (act === "start")    startWork(t, btn);
  if (act === "escalate") openEscalate(t);
  if (act === "resolve")  openResolve(t);
  if (act === "reopen")   reopenTicket(t, btn);
  if (act === "delete")   deleteTicket(t);
});

// ---------- 9. Actions ----------
function startWork(t, btn) {
  busy(btn, function () {
    const person = me();
    if (t.team !== person.team) {
      addHistory(t, `${person.name} took the ticket from ${t.team} to ${person.team}`);
      t.team = person.team;
    }
    t.status    = "In progress";
    t.assignee  = person.id;
    t.startedAt = new Date().toISOString();
    addHistory(t, `${person.name} (${person.role}) started working on it`);
    afterChange(`You are now working on ${ticketNo(t)}`);
  });
}

function reopenTicket(t, btn) {
  busy(btn, function () {
    t.status = "Open";
    t.resolution = "";
    t.resolutionType = "";
    t.resolvedAt = null;
    addHistory(t, `${me().name} reopened the ticket`);
    afterChange(`${ticketNo(t)} reopened`);
  });
}

function deleteTicket(t) {
  if (!confirm(`Delete ${ticketNo(t)}? This cannot be undone.`)) return;
  tickets = tickets.filter(function (x) { return x.id !== t.id; });
  saveTickets();
  closeDrawer();
  renderAll();
  toast(`${ticketNo(t)} deleted`);
}

// Save, redraw everything and show a confirmation
function afterChange(message) {
  saveTickets();
  renderAll();
  if (openTicketId) renderDrawer();
  toast(message);
}

// Turns a button into a spinner for a moment, then runs the action
function busy(btn, action) {
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Working…`;
  setTimeout(action, 550);
}

// ---------- 10. Escalate window ----------
function openEscalate(t) {
  modalTicketId = t.id;
  showModalLoading();
  setTimeout(function () { renderEscalate(t); }, LOAD_DELAY);
}

function renderEscalate(t) {
  // pre-select the AI's suggested team (or the first other team)
  const firstOther  = TEAMS.find(function (team) { return team.name !== t.team; }).name;
  const defaultTeam = t.suggestedTeam !== t.team ? t.suggestedTeam : firstOther;

  const teamPicks = TEAMS.map(function (team) {
    const isCurrent = team.name === t.team;
    const available = team.members.filter(function (m) { return m.status === "Available"; }).length;
    let label = "";
    if (isCurrent) label = `<span class="chip">Current team</span>`;
    else if (team.name === t.suggestedTeam) label = `<span class="chip chip-ai">${icon("sparkles", 12)} AI suggested</span>`;

    return `
      <label class="pick ${isCurrent ? "disabled" : ""}">
        <input type="radio" name="escTeam" value="${team.name}" ${team.name === defaultTeam ? "checked" : ""} ${isCurrent ? "disabled" : ""}>
        ${teamIconHTML(team.name)}
        <span class="t-text">
          <strong>${team.name}</strong>
          <small>${team.level} · ${team.members.length} people · ${available} available</small>
          ${label}
        </span>
      </label>`;
  }).join("");

  modalBox.innerHTML = `
    <div class="modal-head">
      <div class="modal-icon tone-amber">${icon("forward", 20)}</div>
      <div><h3>Escalate ticket</h3><p>${ticketNo(t)} · ${escapeHTML(t.title)}</p></div>
      <button class="icon-btn" data-modal-close aria-label="Close">${icon("x")}</button>
    </div>
    <div class="modal-body">
      <p class="step-label"><span>1</span> Choose the team</p>
      <div class="pick-grid">${teamPicks}</div>

      <p class="step-label"><span>2</span> Assign to</p>
      <div class="people-pick" id="peoplePick"></div>

      <p class="step-label"><span>3</span> Reason for escalating</p>
      <textarea id="escReason" rows="3" placeholder="e.g. Audio driver reinstall did not help. Needs hands-on desktop support."></textarea>
      <p class="form-error" id="escError">Please write a reason so the next team understands the problem.</p>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-modal-close>Cancel</button>
      <button class="btn btn-primary" data-modal-act="escalate">${icon("forward", 16)} Escalate ticket</button>
    </div>`;

  renderPeoplePick(defaultTeam);
}

// The list of people in the chosen team (or "whole team")
function renderPeoplePick(teamName) {
  const team = findTeam(teamName);

  const people = team.members.map(function (m) {
    const person = findPerson(m.id);
    return `
      <label class="pick">
        <input type="radio" name="escPerson" value="${m.id}">
        ${avatarHTML(person)}
        <span class="t-text"><strong>${m.name}</strong><small>${m.role}</small></span>
        <span class="pick-meta">
          <span class="status-dot ${m.status.toLowerCase()}">${m.status}</span>
          <small>${openCountFor(m.id)} open tickets</small>
        </span>
      </label>`;
  }).join("");

  document.getElementById("peoplePick").innerHTML = `
    <label class="pick">
      <input type="radio" name="escPerson" value="" checked>
      ${teamIconHTML(team.name)}
      <span class="t-text">
        <strong>Whole ${team.name} team</strong>
        <small>Goes to the team queue. The next available person picks it up.</small>
      </span>
    </label>
    ${people}`;
}

function confirmEscalate(btn) {
  const t        = findTicket(modalTicketId);
  const teamName = modalBox.querySelector('input[name="escTeam"]:checked').value;
  const personId = modalBox.querySelector('input[name="escPerson"]:checked').value;
  const reason   = document.getElementById("escReason").value.trim();

  if (reason === "") {
    document.getElementById("escError").classList.add("show");
    document.getElementById("escReason").focus();
    return;
  }

  busy(btn, function () {
    const person   = personId ? findPerson(personId) : null;
    const fromTeam = t.team;

    t.team      = teamName;
    t.assignee  = personId || null;
    t.status    = "Open";          // the new team must pick it up
    t.escalated = true;
    addHistory(t, `${me().name} (${me().team}) escalated from ${fromTeam} to ${teamName}${person ? " → " + person.name : " (team queue)"}: ${reason}`);

    closeModal();
    afterChange(`Escalated to ${person ? person.name + ", " : ""}${teamName}`);
  });
}

// ---------- 11. Resolve window ----------
const RESOLUTION_TYPES = [
  { name: "Fixed",               icon: "wrench",    hint: "The problem was repaired" },
  { name: "Hardware replaced",   icon: "laptop",    hint: "A faulty part or device was swapped" },
  { name: "Workaround provided", icon: "lightbulb", hint: "User can work while a permanent fix follows" },
  { name: "User guidance",       icon: "message",   hint: "Explained how to do it correctly" }
];

function openResolve(t) {
  modalTicketId = t.id;
  showModalLoading();
  setTimeout(function () { renderResolve(t); }, LOAD_DELAY);
}

function renderResolve(t) {
  const picks = RESOLUTION_TYPES.map(function (r, i) {
    return `
      <label class="pick">
        <input type="radio" name="resType" value="${r.name}" ${i === 0 ? "checked" : ""}>
        <span class="cat-ico">${icon(r.icon)}</span>
        <span class="t-text"><strong>${r.name}</strong><small>${r.hint}</small></span>
      </label>`;
  }).join("");

  modalBox.innerHTML = `
    <div class="modal-head">
      <div class="modal-icon tone-green">${icon("checkCircle", 20)}</div>
      <div><h3>Resolve ticket</h3><p>${ticketNo(t)} · ${escapeHTML(t.title)}</p></div>
      <button class="icon-btn" data-modal-close aria-label="Close">${icon("x")}</button>
    </div>
    <div class="modal-body">
      <p class="step-label"><span>1</span> How was it resolved?</p>
      <div class="pick-grid">${picks}</div>

      <p class="step-label"><span>2</span> Resolution notes (the employee will see this)</p>
      <textarea id="resNote" rows="4" placeholder="e.g. The audio driver was corrupted. Reinstalled the Realtek driver and tested sound with the user."></textarea>
      <p class="form-error" id="resError">Please describe how you fixed the problem.</p>
    </div>
    <div class="modal-foot">
      <button class="btn btn-secondary" data-modal-close>Cancel</button>
      <button class="btn btn-success" data-modal-act="resolve">${icon("check", 16)} Resolve ticket</button>
    </div>`;
}

function confirmResolve(btn) {
  const t    = findTicket(modalTicketId);
  const type = modalBox.querySelector('input[name="resType"]:checked').value;
  const note = document.getElementById("resNote").value.trim();

  if (note === "") {
    document.getElementById("resError").classList.add("show");
    document.getElementById("resNote").focus();
    return;
  }

  busy(btn, function () {
    t.status         = "Resolved";
    t.resolution     = note;
    t.resolutionType = type;
    t.resolvedAt     = new Date().toISOString();
    if (!t.assignee) t.assignee = me().id;
    addHistory(t, `${me().name} resolved it (${type}): ${note}`);

    closeModal();
    afterChange(`${ticketNo(t)} resolved`);
  });
}

// ---------- 12. Modal helpers ----------
function showModalLoading() {
  modalBox.innerHTML = `<div class="modal-body">${loadingHTML()}</div>`;
  modal.classList.add("open");
}

function closeModal() {
  modal.classList.remove("open");
  modalTicketId = null;
}

modal.addEventListener("click", function (event) {
  if (event.target === modal || event.target.closest("[data-modal-close]")) { closeModal(); return; }

  const btn = event.target.closest("[data-modal-act]");
  if (!btn) return;
  if (btn.dataset.modalAct === "escalate") confirmEscalate(btn);
  if (btn.dataset.modalAct === "resolve")  confirmResolve(btn);
});

// Picking another team in the escalate window updates the list of people
modal.addEventListener("change", function (event) {
  if (event.target.name === "escTeam") renderPeoplePick(event.target.value);
});

// Esc key closes the window on top
document.addEventListener("keydown", function (event) {
  if (event.key !== "Escape") return;
  if (modal.classList.contains("open")) closeModal();
  else closeDrawer();
});

// ---------- 13. Dashboard ----------
function updateCounts() {
  const count = function (test) { return tickets.filter(test).length; };

  const open     = count(function (t) { return t.status === "Open"; });
  const progress = count(function (t) { return t.status === "In progress"; });

  document.getElementById("statTotal").textContent    = tickets.length;
  document.getElementById("statOpen").textContent     = open;
  document.getElementById("statProgress").textContent = progress;
  document.getElementById("statResolved").textContent = count(function (t) { return t.status === "Resolved"; });
  document.getElementById("statBreached").textContent = count(isBreached);
  document.getElementById("statHigh").textContent     = count(function (t) { return t.status !== "Resolved" && t.priority === "High"; });

  // the small numbers on the queue sub-tabs
  document.querySelectorAll("[data-count]").forEach(function (el) {
    el.textContent = count(function (t) { return passesTab(t, el.dataset.count); });
  });

  queueBadge.textContent = open + progress;
}

function renderUrgentList() {
  const urgent = tickets
    .filter(function (t) { return t.status !== "Resolved"; })
    .sort(agentOrder)
    .slice(0, 5);

  if (urgent.length === 0) {
    urgentList.innerHTML = `<p class="mini-empty">Nothing urgent right now.</p>`;
    return;
  }

  urgentList.innerHTML = urgent.map(function (t) {
    return `
      <button class="mini-row" data-open="${t.id}">
        <span class="cat-ico">${icon(categoryIcon(t.category))}</span>
        <span class="t-text">
          <strong>${escapeHTML(t.title)}</strong>
          <small>${ticketNo(t)} · ${escapeHTML(t.department)} · ${t.team}</small>
        </span>
        <span class="prio prio-${t.priority.toLowerCase()}">${t.priority}</span>
        ${slaHTML(t)}
        ${icon("chevron", 16)}
      </button>`;
  }).join("");
}

// One card per team (used on the Dashboard and on Teams & People)
function teamCardHTML(team, clickable) {
  const open     = tickets.filter(function (t) { return t.team === team.name && t.status !== "Resolved"; }).length;
  const resolved = tickets.filter(function (t) { return t.team === team.name && t.status === "Resolved"; }).length;
  const faces    = team.members.map(function (m) { return avatarHTML(findPerson(m.id)); }).join("");
  const tag      = clickable ? "button" : "div";

  return `
    <${tag} class="team-card" ${clickable ? `data-team-tab="${team.name}"` : ""}>
      <span class="team-card-top">
        ${teamIconHTML(team.name)}
        <span class="t-text"><h4>${team.name}</h4><small>${team.level}</small></span>
      </span>
      <p>${team.description}</p>
      <span class="team-numbers">
        <span class="t-text"><strong>${team.members.length}</strong><span>People</span></span>
        <span class="t-text"><strong>${open}</strong><span>Open</span></span>
        <span class="t-text"><strong>${resolved}</strong><span>Resolved</span></span>
      </span>
      <span class="avatar-stack">${faces}</span>
    </${tag}>`;
}

function renderTeamStats() {
  teamStats.innerHTML = TEAMS.map(function (team) { return teamCardHTML(team, false); }).join("");
}

function renderCategoryStats() {
  const categories = KNOWLEDGE_BASE.concat([GENERAL_CATEGORY]);

  categoryStats.innerHTML = categories.map(function (c) {
    const inCategory = tickets.filter(function (t) { return t.category === c.category; });
    const stillOpen  = inCategory.filter(function (t) { return t.status !== "Resolved"; }).length;
    const percent    = tickets.length ? Math.round(inCategory.length / tickets.length * 100) : 0;

    return `
      <div class="cat-card">
        <div class="cat-card-top"><span class="cat-ico">${icon(c.icon, 16)}</span> ${c.category}</div>
        <div class="cat-count">${inCategory.length}</div>
        <div class="muted">${stillOpen} still open · ${percent}% of all tickets</div>
        <div class="bar"><div class="bar-fill" style="width: ${percent}%"></div></div>
      </div>`;
  }).join("");
}

// ---------- 14. Teams & People ----------
teamTabs.innerHTML =
  `<button class="subtab active" data-team-tab="All">${icon("users", 16)} All teams</button>` +
  TEAMS.map(function (team) {
    return `<button class="subtab" data-team-tab="${team.name}">${icon(team.icon, 16)} ${team.name}</button>`;
  }).join("");

function showTeamTab(name, withLoading) {
  currentTeamTab = name;
  teamTabs.querySelectorAll(".subtab").forEach(function (tab) {
    tab.classList.toggle("active", tab.dataset.teamTab === name);
  });

  if (!withLoading) { renderTeamsContent(); return; }
  teamsContent.innerHTML = `<div class="card">${loadingHTML()}</div>`;
  setTimeout(renderTeamsContent, 350);
}

function renderTeamsContent() {
  if (currentTeamTab === "All") {
    teamsContent.innerHTML = `<div class="team-grid">${TEAMS.map(function (team) { return teamCardHTML(team, true); }).join("")}</div>`;
    return;
  }

  const team     = findTeam(currentTeamTab);
  const open     = tickets.filter(function (t) { return t.team === team.name && t.status !== "Resolved"; }).length;
  const resolved = tickets.filter(function (t) { return t.team === team.name && t.status === "Resolved"; }).length;

  const people = team.members.map(function (m) {
    const person      = findPerson(m.id);
    const personOpen  = openCountFor(m.id);
    const personDone  = tickets.filter(function (t) { return t.assignee === m.id && t.status === "Resolved"; }).length;
    return `
      <div class="person-card">
        <div class="person-top">
          ${avatarHTML(person, "avatar-lg")}
          <div><strong>${m.name}${m.id === currentUserId ? ` <span class="chip chip-ai">You</span>` : ""}</strong><small>${m.role}</small></div>
        </div>
        <span class="status-dot ${m.status.toLowerCase()}">${m.status}</span>
        <div class="person-stats"><span>Open tickets <b>${personOpen}</b></span><span>Resolved <b>${personDone}</b></span></div>
      </div>`;
  }).join("");

  teamsContent.innerHTML = `
    <div class="stack">
      <div class="team-header">
        ${teamIconHTML(team.name, 24)}
        <div><h3>${team.name} <span class="chip">${team.level}</span></h3><p>${team.description}</p></div>
        <span class="team-numbers">
          <span class="t-text"><strong>${team.members.length}</strong><span>People</span></span>
          <span class="t-text"><strong>${open}</strong><span>Open</span></span>
          <span class="t-text"><strong>${resolved}</strong><span>Resolved</span></span>
        </span>
      </div>
      <div class="people-grid">${people}</div>
    </div>`;
}

teamTabs.addEventListener("click", function (event) {
  const tab = event.target.closest("[data-team-tab]");
  if (tab) showTeamTab(tab.dataset.teamTab, true);
});

teamsContent.addEventListener("click", function (event) {
  const card = event.target.closest("[data-team-tab]");
  if (card) showTeamTab(card.dataset.teamTab, true);
});

// ---------- 15. Knowledge Base ----------
kbTabs.innerHTML = KNOWLEDGE_BASE.map(function (entry, index) {
  return `<button class="subtab" data-kb="${index}">${icon(entry.icon, 16)} ${entry.category}</button>`;
}).join("");

function showArticle(index, withLoading) {
  kbTabs.querySelectorAll(".subtab").forEach(function (tab) {
    tab.classList.toggle("active", Number(tab.dataset.kb) === index);
  });

  if (withLoading) {
    kbContent.innerHTML = loadingHTML();
    setTimeout(function () { renderArticle(index); }, 350);
  } else {
    renderArticle(index);
  }
}

function renderArticle(index) {
  const entry = KNOWLEDGE_BASE[index];
  const steps = entry.fixes.map(function (fix) { return `<li>${fix}</li>`; }).join("");

  kbContent.innerHTML = `
    <div class="kb-intro">
      <span class="cat-ico">${icon(entry.icon, 24)}</span>
      <div>
        <h3>${entry.category}</h3>
        <p class="muted">${entry.priority} priority · target fix time ${formatDuration(SLA_BY_PRIORITY[entry.priority])} · handled by ${TEAM_BY_CATEGORY[entry.category]}</p>
      </div>
    </div>
    <ol class="kb-steps">${steps}</ol>
    <div class="kb-footer">
      <span class="muted">Still not working after these steps?</span>
      <button class="btn btn-primary" id="kbLogTicket">${icon("plus", 16)} Log a ticket</button>
    </div>`;
}

kbTabs.addEventListener("click", function (event) {
  const tab = event.target.closest(".subtab");
  if (tab) showArticle(Number(tab.dataset.kb), true);
});

kbContent.addEventListener("click", function (event) {
  if (event.target.closest("#kbLogTicket")) {
    setRole("employee");
    openPanel("req-new");
    titleInput.focus();
  }
});

// ---------- 16. Demo tickets (for presentations) ----------
function loadDemoTickets() {
  if (tickets.length > 0 && !confirm("Replace the current tickets with demo tickets?")) return;

  const now  = Date.now();
  const HOUR = 60 * 60 * 1000;

  const demo = [
    { name: "Thandi Mokoena",   department: "Finance",         hoursAgo: 1.5,
      title: "My laptop doesn't have sound", details: "No sound from the speakers or my headset since this morning. I have a Teams meeting at 2pm." },
    { name: "Naledi Shabalala", department: "Human Resources", hoursAgo: 5,
      title: "The link for the job application on our careers page is not working", details: "Applicants say the Apply button gives a 404 error.",
      team: "Software Development", assignee: "ashley", status: "In progress", escalatedBy: "thabo", reason: "Careers form returns 404 for everyone. Needs a developer." },
    { name: "Peter Jacobs",     department: "Finance",         hoursAgo: 0.8,
      title: "Suspicious email asking me to confirm my banking details", details: "It looks like it comes from our bank, but the address is strange. I did not click anything.",
      team: "Cyber Security", escalatedBy: "lerato", reason: "Possible phishing campaign targeting Finance." },
    { name: "Grace Molefe",     department: "Operations",      hoursAgo: 6.5,
      title: "VPN keeps disconnecting when I work from home", details: "",
      team: "Network & Infrastructure", assignee: "bongani", status: "In progress", escalatedBy: "ayanda", reason: "VPN drops every 10 minutes. Service Desk checks done." },
    { name: "Sibusiso Dube",    department: "Sales",           hoursAgo: 5.2,
      title: "Locked out of my account after a password change", details: "I can't log in to my PC or email. Urgent, I have client calls." },
    { name: "Anele Zungu",      department: "Legal",           hoursAgo: 26,
      title: "Outlook is not syncing new emails", details: "",
      team: "IT Support", assignee: "naledi", status: "Resolved", escalatedBy: "thabo", reason: "Mailbox problem. Needs desktop support.",
      resolvedAfter: 3, resolution: "Rebuilt the Outlook profile and cleared the offline cache. Emails are syncing again." },
    { name: "Johan Botha",      department: "Marketing",       hoursAgo: 3,
      title: "Printer on the 2nd floor keeps jamming", details: "" },
    { name: "Lindiwe Nkosi",    department: "Operations",      hoursAgo: 20,
      title: "Excel crashes when I open the monthly report", details: "The file is about 40 MB.",
      assignee: "thabo", status: "In progress" }
  ];

  tickets = demo.map(function (d, index) {
    const a       = analyseTicket(d.title + " " + d.details);
    const created = Math.round(now - d.hoursAgo * HOUR);
    const at      = function (hoursLater) { return new Date(created + hoursLater * HOUR).toISOString(); };
    const person  = d.assignee ? findPerson(d.assignee) : null;

    const t = {
      id: created + index,
      name: d.name, department: d.department, title: d.title, details: d.details,
      status: d.status || "Open",
      createdAt: at(0),
      resolution: "",
      category: a.category, priority: a.priority, slaMinutes: a.slaMinutes,
      suggestions: a.suggestions, suggestedTeam: a.suggestedTeam,
      team: d.team || "Service Desk",
      assignee: d.assignee || null,
      escalated: Boolean(d.escalatedBy),
      history: [{ at: at(0), text: `Logged by ${d.name} (${d.department}). Sent to the Service Desk.` }]
    };

    if (d.escalatedBy) {
      t.history.push({ at: at(0.3), text: `${findPerson(d.escalatedBy).name} (Service Desk) escalated to ${t.team}${person ? " → " + person.name : " (team queue)"}: ${d.reason}` });
    }
    if (person && t.status !== "Open") {
      t.history.push({ at: at(0.6), text: `${person.name} (${person.role}) started working on it` });
    }
    if (d.status === "Resolved") {
      t.resolvedAt = at(d.resolvedAfter);
      t.resolution = d.resolution;
      t.resolutionType = "Fixed";
      t.history.push({ at: t.resolvedAt, text: `${person.name} resolved it (Fixed): ${d.resolution}` });
    }
    return t;
  });

  tickets.sort(function (a, b) { return b.id - a.id; });   // newest first
  saveTickets();
  renderAll();
  toast(`${tickets.length} demo tickets loaded`);
}

document.addEventListener("click", function (event) {
  if (event.target.closest("[data-demo]")) loadDemoTickets();
});

// ---------- 17. Small helpers ----------
function renderAll() {
  renderQueue();
  renderMyTickets();
  updateCounts();
  renderUrgentList();
  renderTeamStats();
  renderCategoryStats();
  renderTeamsContent();
}

function findTicket(id) {
  return tickets.find(function (t) { return t.id === id; });
}

function ticketNo(t) {
  return "TCK-" + String(t.id).slice(-5);
}

function addHistory(ticket, text) {
  ticket.history = ticket.history || [];
  ticket.history.push({ at: new Date().toISOString(), text: text });
}

function openCountFor(personId) {
  return tickets.filter(function (t) { return t.assignee === personId && t.status !== "Resolved"; }).length;
}

// Round coloured circle with initials, in the person's team colour
function avatarHTML(person, extraClass) {
  return `<span class="avatar ${extraClass || ""}" style="background:${findTeam(person.team).color}" title="${person.name}">${initials(person.name)}</span>`;
}

// Coloured square with the team's icon
function teamIconHTML(teamName, size, variant) {
  const team = findTeam(teamName);
  const style = variant === "mini" ? "width:22px;height:22px;border-radius:6px;" : "";
  return `<span class="team-ico" style="background:${team.color};${style}">${icon(team.icon, size || 18)}</span>`;
}

function loadingHTML() {
  return `<div class="loading">
    <div class="skeleton lg"></div><div class="skeleton w60"></div><div class="skeleton box"></div>
    <div class="skeleton"></div><div class="skeleton w40"></div><div class="skeleton box"></div>
  </div>`;
}

function toast(message) {
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `${icon("checkCircle", 18)}<span>${escapeHTML(message)}</span>`;
  toasts.appendChild(el);
  setTimeout(function () { el.remove(); }, 3200);
}

// SLA: how much time is left (or how late it is)
function slaInfo(t) {
  const limit   = t.slaMinutes || 8 * 60;
  const end     = t.resolvedAt ? new Date(t.resolvedAt) : new Date();
  const minutes = Math.floor((end - new Date(t.createdAt)) / 60000);
  const used    = minutes / limit;

  if (t.status === "Resolved") {
    return used <= 1
      ? { text: `Met · ${formatDuration(minutes)}`,    cls: "sla-ok",   icon: "checkCircle" }
      : { text: `Missed · ${formatDuration(minutes)}`, cls: "sla-late", icon: "alert" };
  }
  if (used >= 1)    return { text: `Breached · ${formatDuration(minutes - limit)} late`, cls: "sla-late", icon: "alert" };
  if (used >= 0.75) return { text: `${formatDuration(limit - minutes)} left`, cls: "sla-warn", icon: "clock" };
  return { text: `${formatDuration(limit - minutes)} left`, cls: "sla-ok", icon: "clock" };
}

function slaHTML(t) {
  const info = slaInfo(t);
  return `<span class="sla ${info.cls}" data-id="${t.id}">${icon(info.icon, 14)}<span>${info.text}</span></span>`;
}

function isBreached(t) {
  return t.status !== "Resolved" && slaInfo(t).cls === "sla-late";
}

// 135 → "2h 15m"
function formatDuration(totalMinutes) {
  const days    = Math.floor(totalMinutes / 1440);
  const hours   = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0)  return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

// "5m ago", "3h ago", "2d ago"
function timeAgo(isoString) {
  const minutes = Math.floor((Date.now() - new Date(isoString)) / 60000);
  if (minutes < 1)    return "just now";
  if (minutes < 60)   return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function statusClass(status) {
  if (status === "In progress") return "status-progress";
  if (status === "Resolved")    return "status-resolved";
  return "status-open";
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// SECURITY: stops users from injecting HTML/JavaScript through the form
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function saveTickets() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

// ---------- 18. Start the app (always LAST) ----------
renderIcons();
document.getElementById("todayDate").textContent = new Date().toLocaleDateString("en-ZA", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

saveTickets();
updateMe();
updateAiPreview();
showArticle(0, false);
renderAll();
setRole("employee");

// Every 30 seconds, refresh the SLA timers and counts
setInterval(function () {
  document.querySelectorAll(".sla[data-id]").forEach(function (label) {
    const t = findTicket(Number(label.dataset.id));
    if (!t) return;
    const info = slaInfo(t);
    label.className = "sla " + info.cls;
    label.innerHTML = `${icon(info.icon, 14)}<span>${info.text}</span>`;
  });
  updateCounts();
}, 30000);
