import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, updateProfile, updateEmail } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const form = document.getElementById("profileForm");
const message = document.getElementById("profileMessage");
const themeSelect = document.getElementById("themeSelect");
let currentUser = null;
let savedMobile = "";

function showMessage(text, type = "success") {
  message.textContent = text;
  message.className = `profile-message ${type}`;
}
function initials(name) {
  return (name || "Admin").trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "AD";
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("attendease-theme", theme);
  themeSelect.value = theme;
}

onAuthStateChanged(auth, async user => {
  if (!user) return;
  currentUser = user;
  let profileData = {};
  try {
    const snapshot = await getDoc(doc(db, "users", user.uid));
    if (snapshot.exists()) profileData = snapshot.data();
  } catch (error) { console.warn("Could not read saved profile:", error); }
  const name = profileData.displayName || user.displayName || user.email?.split("@")[0] || "Admin";
  savedMobile = profileData.mobileNumber || "";
  document.getElementById("profileName").value = name;
  document.getElementById("profileEmail").value = user.email || "";
  document.getElementById("profileMobile").value = savedMobile;
  document.getElementById("profileHeading").textContent = name;
  document.getElementById("profileInitials").textContent = initials(name);
  document.getElementById("profileEmailSummary").textContent = user.email || "";
  themeSelect.value = localStorage.getItem("attendease-theme") || "light";
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;
  const name = document.getElementById("profileName").value.trim();
  const email = document.getElementById("profileEmail").value.trim();
  if (!name) return showMessage("Please enter your name.", "error");
  if (!email) return showMessage("Please enter a valid email address.", "error");
  const button = document.getElementById("saveProfileButton");
  button.disabled = true;
  button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
  try {
    if (email !== currentUser.email) await updateEmail(currentUser, email);
    await updateProfile(currentUser, { displayName: name });
    await setDoc(doc(db, "users", currentUser.uid), {
      displayName: name,
      email,
      mobileNumber: savedMobile,
      updatedAt: serverTimestamp()
    }, { merge: true });
    document.getElementById("profileHeading").textContent = name;
    document.getElementById("profileInitials").textContent = initials(name);
    document.getElementById("profileEmailSummary").textContent = email;
    showMessage("Profile updated successfully.");
  } catch (error) {
    const friendly = error.code === "auth/requires-recent-login"
      ? "For security, please log out and log in again before changing your email. Your name may already be updated."
      : (error.code === "auth/email-already-in-use" ? "That email is already used by another account." : error.message);
    showMessage(friendly, "error");
  } finally {
    button.disabled = false;
    button.innerHTML = '<i class="fa-regular fa-floppy-disk"></i> Save changes';
  }
});

themeSelect.addEventListener("change", () => applyTheme(themeSelect.value));
document.addEventListener("attendease-theme-changed", event => { themeSelect.value = event.detail.theme; });
if (window.location.hash === "#settings") setTimeout(() => document.getElementById("settings").scrollIntoView({ behavior: "smooth" }), 250);
