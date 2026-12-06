# HelpDesk AI: Enterprise IT Service Desk

An AI-assisted IT ticketing system, built the way a real corporate IT department works. Employees log IT problems in plain language. The system classifies each ticket, sets its priority and SLA, and suggests the right IT team. IT staff then review, escalate and resolve tickets across teams.

**Live demo:** https://linconnkavi.github.io/helpdesk-ticket-sytem/

> **Try it in 30 seconds:** open the live demo, click **IT Staff** (top right), go to **Dashboard** and click **Load demo tickets**. Then open any ticket in the **Ticket Queue**.

---

## Why I built it

I worked for two years as an ICT Helpdesk technician, logging, triaging and escalating tickets every day. HelpDesk AI turns that experience into software: the triage rules, the escalation path (Service Desk → specialist teams) and the SLA targets all come from real helpdesk work.

---

## Features

### For employees
- **Log a ticket** in plain language, with name and department.
- **Live AI triage preview** as you type: category, priority, target fix time, likely IT team and a first fix to try.
- **My tickets**: a progress tracker (Logged → Assigned → In progress → Resolved), the full activity history and IT's resolution notes.
- **Knowledge Base**: self-service fixes for common problems, by category.

### For IT staff
- **Ticket Queue**: a sortable work queue (High priority and oldest first) with search, team filter and tabs (All, Assigned to me, My team, Open, In progress, Resolved, SLA breached).
- **Ticket details panel**: everything about a ticket in one place, with AI-suggested fixes and a timeline.
- **Escalation workflow**: escalate to another team in 3 steps:
  1. Choose the team. The AI marks the suggested one, and each team shows its headcount and availability.
  2. Assign to the **whole team queue** or to a **specific person**. Each person shows their status and workload.
  3. Give a mandatory reason, which is recorded in the ticket history.
- **Resolve workflow**: record how the ticket was resolved (Fixed, Hardware replaced, Workaround, User guidance) and write notes for the employee.
- **Signed in as**: switch between 16 demo IT staff to see the system from any role, for example a Software Developer escalating to IT Support.
- **Dashboard**: KPIs (open, in progress, resolved, SLA breached, high priority), "Needs attention", and statistics by team and by category.
- **Teams & People**: 5 IT teams with their members, status and open tickets.

| Team | Level | People |
|---|---|---|
| Service Desk | 1 | 3 |
| IT Support | 2 | 4 |
| Network & Infrastructure | 2 | 3 |
| Software Development | 3 | 4 |
| Cyber Security | 3 | 2 |

---

## How the AI triage works

`smart.js` holds a **rule-based classifier** built from real IT support knowledge:

1. The ticket text is matched against keyword lists for 8 categories (Security, Account & Access, Network, Email & Office 365, Hardware, Printer, Website & Applications, Software). It uses whole-word regular expressions, so "app" does not match "happen".
2. The category with the most matches wins. Each category has a default priority, a suggested IT team and step-by-step fixes.
3. **Urgent words** ("urgent", "outage", "can't work", "everyone"…) raise any ticket to **High** priority.
4. Each priority sets the **SLA**: High 4 h, Medium 8 h, Low 24 h. A live timer shows time left, a warning at 75%, and a breach when the time runs out.

Example: *"My laptop doesn't have sound"* → **Hardware**, **Medium** priority, 8 h SLA, suggested team **IT Support**.

*Planned next step: replace the rule-based classifier with a real language model behind a Node.js API.*

---

## Tech stack

- **HTML5, CSS3, vanilla JavaScript (ES6)**: no frameworks or build step.
- **CSS Grid and Flexbox**, with a responsive layout for desktop, tablet and phone.
- **localStorage** for data, so it runs entirely in the browser.
- **SVG icons** from the open-source [Lucide](https://lucide.dev) set (ISC licence), embedded for offline use.
- **Security:** all user input is escaped before it is displayed, which prevents HTML/script injection (XSS).
- Hosted on **GitHub Pages**.

---

## Project structure

```
helpdesk-ticket-sytem/
├── index.html   Page structure: sidebar, sections, drawer and modal containers
├── style.css    Design system: colours, layout, components, responsive rules
├── icons.js     SVG icon set and helper functions
├── team.js      IT teams and staff (demo data)
├── smart.js     AI triage: categories, keywords, priorities, SLAs, team routing
└── app.js       App logic: tickets, queue, drawer, escalate/resolve, dashboard
```

Scripts load in this order: `icons.js → team.js → smart.js → app.js`.

---

## Run it locally

No installation needed:

1. Download or clone this repository.
2. Open `index.html` in a browser.

---

## Author

**Lincon Maluleke**, Graduate Trainee Software & AI Engineer at TechNov8, formerly ICT Helpdesk.

- Portfolio / CV: https://linconnkavi.github.io
- GitHub: https://github.com/LinconNkavi
