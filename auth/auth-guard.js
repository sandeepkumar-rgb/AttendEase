
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Apply saved appearance
const savedTheme = localStorage.getItem("attendease-theme") || "light";
document.documentElement.dataset.theme = savedTheme;

function addAccountMenu(user, savedName = "", firstName = "", lastName = "") {
  const topbarRight = document.querySelector(".topbar-right");

  if (!topbarRight || document.getElementById("attendEaseAccountMenu")) return;

  const avatar = topbarRight.querySelector(".avatar");

  const displayName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    savedName ||
    user.displayName ||
    user.email?.split("@")[0] ||
    "Admin";

  // First letter of first name + first letter of last name
  const initials = firstName && lastName
    ? firstName.trim()[0].toUpperCase() + lastName.trim()[0].toUpperCase()
    : displayName
        .trim()
        .split(/[\s._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join("") || "AD";

  const wrapper = document.createElement("div");

  wrapper.className = "account-menu-wrap";
  wrapper.id = "attendEaseAccountMenu";

  wrapper.innerHTML = `
    <button class="avatar account-avatar"
      id="accountMenuButton"
      type="button"
      aria-label="Open profile and settings"
      aria-expanded="false">
      ${escapeText(initials)}
    </button>

    <div class="account-dropdown" id="accountDropdown" hidden>

      <div class="account-dropdown-user">
        <strong>${escapeText(displayName)}</strong>
        <small>${escapeText(user.email || "")}</small>
      </div>

      <a href="profile.html">
        <i class="fa-regular fa-user"></i> My Profile
      </a>

      <a href="profile.html#settings">
        <i class="fa-solid fa-gear"></i> Settings
      </a>

      <button type="button" id="quickThemeToggle">
        <i class="fa-regular fa-moon"></i>
        <span>${savedTheme === "dark" ? "Light theme" : "Dark theme"}</span>
      </button>

      <button type="button" class="account-logout" id="attendEaseLogout">
        <i class="fa-solid fa-arrow-right-from-bracket"></i> Logout
      </button>

    </div>
  `;

  if (avatar) avatar.replaceWith(wrapper);
  else topbarRight.appendChild(wrapper);

  const menuButton = document.getElementById("accountMenuButton");
  const dropdown = document.getElementById("accountDropdown");

  menuButton.addEventListener("click", () => {
    const open = dropdown.hidden;
    dropdown.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", event => {
    if (!wrapper.contains(event.target)) {
      dropdown.hidden = true;
      menuButton.setAttribute("aria-expanded", "false");
    }
  });

  // Theme toggle
  document.getElementById("quickThemeToggle").addEventListener("click", () => {
    setTheme(
      document.documentElement.dataset.theme === "dark"
        ? "light"
        : "dark"
    );

    const isDark = document.documentElement.dataset.theme === "dark";

    document.querySelector("#quickThemeToggle span").textContent =
      isDark ? "Light theme" : "Dark theme";

    document.querySelector("#quickThemeToggle i").className =
      isDark ? "fa-regular fa-sun" : "fa-regular fa-moon";
  });

  // Logout
  document.getElementById("attendEaseLogout").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;

    try {
      await signOut(auth);
      window.location.replace("index.html");
    } catch (error) {
      alert("Logout failed: " + error.message);
      button.disabled = false;
    }
  });
}

// Prevent HTML injection
function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[character]));
}

// Set theme
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("attendease-theme", theme);

  document.dispatchEvent(
    new CustomEvent("attendease-theme-changed", {
      detail: { theme }
    })
  );
}

// Authentication check + Firestore profile details
onAuthStateChanged(auth, async user => {
  if (!user) {
    window.location.replace("index.html");
    return;
  }

  let savedName = "";
  let firstName = "";
  let lastName = "";

  try {
    const snapshot = await getDoc(doc(db, "users", user.uid));

    if (snapshot.exists()) {
      const data = snapshot.data();

      firstName = data.firstName || "";
      lastName = data.lastName || "";

      savedName = [firstName, lastName]
        .filter(Boolean)
        .join(" ") || data.displayName || "";
    }

  } catch (error) {
    console.warn("Could not load account profile:", error);
  }

  addAccountMenu(user, savedName, firstName, lastName);

  if (savedName) {
    document.documentElement.dataset.accountName = savedName;
  }
});

window.attendEaseSetTheme = setTheme;
