// ==========================================================
// HelpDesk AI - IT teams and the people in them (demo data)
// In a real company this list would come from Active Directory / HR.
// ==========================================================

const TEAMS = [
  {
    name: "Service Desk", level: "Level 1", icon: "headset", color: "#2563eb",
    description: "First point of contact. Receives every ticket, fixes quick issues and escalates the rest.",
    members: [
      { id: "lerato",  name: "Lerato Mokoena",  role: "Service Desk Lead",          status: "Available" },
      { id: "thabo",   name: "Thabo Nkosi",     role: "Service Desk Agent",         status: "Available" },
      { id: "ayanda",  name: "Ayanda Dlamini",  role: "Service Desk Agent",         status: "Busy" }
    ]
  },
  {
    name: "IT Support", level: "Level 2", icon: "monitor", color: "#0891b2",
    description: "Laptops, desktops, audio, accounts, Microsoft 365 and everyday software on site.",
    members: [
      { id: "sipho",   name: "Sipho Mahlangu",  role: "Senior Desktop Support",     status: "Available" },
      { id: "naledi",  name: "Naledi Khumalo",  role: "Desktop Support Technician", status: "Available" },
      { id: "kagiso",  name: "Kagiso Molefe",   role: "Desktop Support Technician", status: "Busy" },
      { id: "zanele",  name: "Zanele Sithole",  role: "End-User Support Analyst",   status: "Away" }
    ]
  },
  {
    name: "Network & Infrastructure", level: "Level 2", icon: "server", color: "#7c3aed",
    description: "Wi-Fi, VPN, switches, servers and connectivity across all offices.",
    members: [
      { id: "bongani", name: "Bongani Zulu",    role: "Network Engineer",           status: "Available" },
      { id: "pieter",  name: "Pieter van Wyk",  role: "Systems Administrator",      status: "Busy" },
      { id: "refilwe", name: "Refilwe Mabaso",  role: "Infrastructure Engineer",    status: "Available" }
    ]
  },
  {
    name: "Software Development", level: "Level 3", icon: "code", color: "#ea580c",
    description: "Company websites, the careers portal, internal systems and bug fixes.",
    members: [
      { id: "tumelo",  name: "Tumelo Baloyi",   role: "Senior Software Engineer",   status: "Available" },
      { id: "ashley",  name: "Ashley Naidoo",   role: "Full-Stack Developer",       status: "Busy" },
      { id: "mpho",    name: "Mpho Rakgoale",   role: "Frontend Developer",         status: "Available" },
      { id: "kabelo",  name: "Kabelo Mthembu",  role: "QA Engineer",                status: "Away" }
    ]
  },
  {
    name: "Cyber Security", level: "Level 3", icon: "shield", color: "#dc2626",
    description: "Phishing, malware, suspicious activity and access investigations.",
    members: [
      { id: "nomsa",   name: "Nomsa Ngcobo",    role: "Security Analyst",           status: "Available" },
      { id: "johan",   name: "Johan Pretorius", role: "SOC Engineer",               status: "Busy" }
    ]
  }
];

// Just the team names, e.g. ["Service Desk", "IT Support", ...]
const TEAM_NAMES = TEAMS.map(function (team) { return team.name; });

// Every person in one list, each with their team name added
const ALL_STAFF = [];
TEAMS.forEach(function (team) {
  team.members.forEach(function (member) {
    ALL_STAFF.push(Object.assign({ team: team.name }, member));
  });
});

function findTeam(name) {
  return TEAMS.find(function (team) { return team.name === name; }) || TEAMS[0];
}

function findPerson(id) {
  return ALL_STAFF.find(function (person) { return person.id === id; }) || null;
}

// "Lerato Mokoena" → "LM"
function initials(name) {
  return name.split(" ").map(function (word) { return word[0]; }).join("").slice(0, 2).toUpperCase();
}
