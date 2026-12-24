
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  updateProfile,
  updateEmail
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const form = document.getElementById("profileForm");
const message = document.getElementById("profileMessage");
const themeSelect = document.getElementById("themeSelect");

let currentUser = null;
let savedMobile = "";

console.log("AttendEase Profile JS Loaded");

function showMessage(text, type = "success") {
  if (!message) return;
  message.textContent = text;
  message.className = `profile-message ${type}`;
}

function initials(name) {
  return (name || "Admin")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join("") || "AD";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("attendease-theme", theme);

  if (themeSelect) themeSelect.value = theme;
}

// Load account details
onAuthStateChanged(auth, async user => {

  console.log("Authentication state:", user ? "Logged in" : "Not logged in");

  if (!user) {
    document.getElementById("profileEmailSummary").textContent =
      "Please sign in to view your profile.";
    window.location.replace("index.html");
    return;
  }

  currentUser = user;

  const heading = document.getElementById("profileHeading");
  const summary = document.getElementById("profileEmailSummary");

  try {
    let profileData = {};

    const snapshot = await getDoc(doc(db, "users", user.uid));

    if (snapshot.exists()) {
      profileData = snapshot.data();
    }

    const name =
      profileData.displayName ||
      [profileData.firstName, profileData.lastName]
        .filter(Boolean).join(" ") ||
      user.displayName ||
      user.email?.split("@")[0] ||
      "Admin";

    savedMobile = profileData.mobileNumber || "";

    document.getElementById("profileName").value = name;
    document.getElementById("profileEmail").value = user.email || "";
    document.getElementById("profileMobile").value =
      savedMobile || "Not provided";

    heading.textContent = name;
    document.getElementById("profileInitials").textContent = initials(name);
    summary.textContent = user.email || "No email available";

    console.log("Profile loaded successfully:", name);

  } catch (error) {

    console.error("Profile loading error:", error);

    // Still show Firebase Authentication details
    const name = user.displayName || user.email?.split("@")[0] || "Admin";

    document.getElementById("profileName").value = name;
    document.getElementById("profileEmail").value = user.email || "";
    document.getElementById("profileMobile").value = "Not provided";

    heading.textContent = name;
    document.getElementById("profileInitials").textContent = initials(name);
    summary.textContent = user.email || "";

    showMessage(
      "Account loaded, but saved profile details could not be retrieved. Check Firestore permissions.",
      "error"
    );
  }

  if (themeSelect) {
    themeSelect.value = localStorage.getItem("attendease-theme") || "light";
  }

});

// Save profile
form?.addEventListener("submit", async event => {

  event.preventDefault();

  if (!currentUser) {
    return showMessage("Please login again.", "error");
  }

  const name = document.getElementById("profileName").value.trim();
  const email = document.getElementById("profileEmail").value.trim();

  if (!name || !email) {
    return showMessage("Please enter valid name and email.", "error");
  }

  const button = document.getElementById("saveProfileButton");

  button.disabled = true;
  button.innerHTML = "Saving...";

  try {

    if (email !== currentUser.email) {
      await updateEmail(currentUser, email);
    }

    await updateProfile(currentUser, {
      displayName: name
    });

    await setDoc(doc(db, "users", currentUser.uid), {
      displayName: name,
      firstName: name.split(/\s+/)[0],
      lastName: name.split(/\s+/).slice(1).join(" "),
      email,
      mobileNumber: savedMobile,
      updatedAt: serverTimestamp()
    }, { merge: true });

    document.getElementById("profileHeading").textContent = name;
    document.getElementById("profileInitials").textContent = initials(name);
    document.getElementById("profileEmailSummary").textContent = email;

    showMessage("Profile updated successfully!");

  } catch (error) {

    console.error("Profile save error:", error);

    if (error.code === "auth/requires-recent-login") {
      showMessage("Please logout and login again before changing your email.", "error");
    } else {
      showMessage(error.message, "error");
    }

  } finally {

    button.disabled = false;
    button.innerHTML =
      '<i class="fa-regular fa-floppy-disk"></i> Save changes';

  }

});

// Theme settings
themeSelect?.addEventListener("change", () => {
  applyTheme(themeSelect.value);
});

document.addEventListener("attendease-theme-changed", event => {
  if (themeSelect) themeSelect.value = event.detail.theme;
});

if (window.location.hash === "#settings") {
  setTimeout(() => {
    document.getElementById("settings")?.scrollIntoView({
      behavior: "smooth"
    });
  }, 250);
}
