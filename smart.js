// ==========================================================
// HelpDesk AI - smart sorting (my IT support knowledge, written as code)
// In Stage 3 this file gets replaced by a real AI model.
// ==========================================================

// ---------- 1. Knowledge base: categories, keywords, default priority, fixes ----------
const KNOWLEDGE_BASE = [
  {
    category: "Security", icon: "shield", priority: "High",
    keywords: ["virus", "malware", "phishing", "hacked", "suspicious", "ransomware", "scam", "spam", "fraud"],
    fixes: [
      "Disconnect the device from the network (unplug the cable or turn off Wi-Fi).",
      "Do not click any more links or enter any passwords.",
      "Run a full antivirus scan.",
      "Reset the user's password and report the incident to the security team."
    ]
  },
  {
    category: "Account & Access", icon: "key", priority: "High",
    keywords: ["password", "login", "log in", "locked", "account", "access", "permission", "mfa", "sign in"],
    fixes: [
      "Check whether the account is locked in Active Directory and unlock it.",
      "Reset the password and ask the user to change it at next sign-in.",
      "Confirm the user is in the correct security groups for the access they need.",
      "If MFA fails, re-register the user's authenticator app."
    ]
  },
  {
    category: "Network", icon: "wifi", priority: "Medium",
    keywords: ["wifi", "wi-fi", "internet", "network", "vpn", "lan", "connect", "connection", "dns", "ip"],
    fixes: [
      "Check if other users are affected (one user or the whole office?).",
      "Forget the Wi-Fi network and reconnect, or check the network cable.",
      "Run: ipconfig /release then ipconfig /renew in Command Prompt.",
      "Restart the router or switch if several users are affected."
    ]
  },
  {
    category: "Email & Office 365", icon: "mail", priority: "Medium",
    keywords: ["email", "outlook", "teams", "office", "word", "excel", "onedrive", "sharepoint", "mailbox"],
    fixes: [
      "Check the Microsoft 365 service health page for outages.",
      "Restart Outlook/Teams, or open Outlook in safe mode (outlook.exe /safe).",
      "Sign out and sign back in to Microsoft 365.",
      "Check the mailbox is not full and the licence is assigned."
    ]
  },
  {
    category: "Hardware", icon: "laptop", priority: "Medium",
    keywords: ["laptop", "computer", "pc", "keyboard", "mouse", "screen", "monitor", "battery", "charger", "power", "broken",
               "sound", "audio", "speaker", "speakers", "headset", "headphones", "microphone", "mic", "webcam", "camera"],
    fixes: [
      "Check the cables and the volume/mute settings (for sound: right-click the speaker icon → Sound settings).",
      "Restart the device, or hold the power button for 15 seconds and start it again.",
      "Update or reinstall the driver in Device Manager (audio, display or USB).",
      "Try a spare device or port to find the faulty part, then log it for repair or replacement."
    ]
  },
  {
    category: "Printer", icon: "printer", priority: "Low",
    keywords: ["printer", "print", "printing", "scan", "scanner", "toner", "jam"],
    fixes: [
      "Check the printer has paper and toner, and clear any paper jam.",
      "Restart the printer and the computer.",
      "Clear the print queue (Settings → Printers → Open queue → Cancel all).",
      "Reinstall or update the printer driver."
    ]
  },
  {
    category: "Website & Applications", icon: "globe", priority: "Medium",
    keywords: ["link", "website", "web", "portal", "page", "careers", "vacancy", "vacancies", "job", "position", "advert", "form", "button", "bug", "404"],
    fixes: [
      "Ask for the exact link (URL) and a screenshot of the error.",
      "Test the link in another browser or a private (incognito) window.",
      "Check if the page fails for everyone or only for this user.",
      "If the page or form is broken for everyone, escalate to Software Development."
    ]
  },
  {
    category: "Software", icon: "app", priority: "Low",
    keywords: ["install", "software", "app", "application", "update", "licence", "license", "crash", "crashes", "error"],
    fixes: [
      "Close and reopen the application, then restart the computer.",
      "Check for and install available updates.",
      "Repair or reinstall the application.",
      "Confirm the user has a valid licence for the software."
    ]
  }
];

// Used when no keyword matches
const GENERAL_CATEGORY = {
  category: "General", icon: "help", priority: "Low",
  fixes: ["Contact the user to get more details about the problem."]
};

// Words that make ANY ticket urgent
const URGENT_WORDS = ["urgent", "asap", "everyone", "all users", "whole office", "nobody", "outage", "server", "cannot work", "can't work"];

// How long each priority gets to be resolved (in minutes)
const SLA_BY_PRIORITY = { High: 4 * 60, Medium: 8 * 60, Low: 24 * 60 };

// Which IT team the AI suggests for each category
const TEAM_BY_CATEGORY = {
  "Security":               "Cyber Security",
  "Account & Access":       "IT Support",
  "Network":                "Network & Infrastructure",
  "Email & Office 365":     "IT Support",
  "Hardware":               "IT Support",
  "Printer":                "IT Support",
  "Website & Applications": "Software Development",
  "Software":               "IT Support",
  "General":                "IT Support"
};

// ---------- 2. Read a ticket's text and decide category, priority, team and fixes ----------
function analyseTicket(text) {
  let bestMatch = null;
  let bestScore = 0;

  // score each category: how many of its keywords appear in the text?
  KNOWLEDGE_BASE.forEach(function (entry) {
    const score = entry.keywords.filter(function (word) { return hasWord(text, word); }).length;
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  });

  if (!bestMatch) bestMatch = GENERAL_CATEGORY;

  // urgent words push the priority to High
  const isUrgent = URGENT_WORDS.some(function (word) { return hasWord(text, word); });
  const priority = isUrgent ? "High" : bestMatch.priority;

  return {
    category: bestMatch.category,
    priority: priority,
    slaMinutes: SLA_BY_PRIORITY[priority],
    suggestedTeam: TEAM_BY_CATEGORY[bestMatch.category],
    suggestions: bestMatch.fixes
  };
}

// The icon name for a category, e.g. "Hardware" → "laptop"
function categoryIcon(category) {
  const entry = KNOWLEDGE_BASE.find(function (e) { return e.category === category; });
  return entry ? entry.icon : GENERAL_CATEGORY.icon;
}

// true if the WHOLE word appears (so "app" does not match "happen")
function hasWord(text, word) {
  return new RegExp("\\b" + word + "\\b", "i").test(text);
}
