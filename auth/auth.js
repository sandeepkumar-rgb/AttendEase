
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Use the SAME Firebase instance from firebase-config.js
import { auth, db, firebaseConfig } from "./firebase-config.js";

// ======================================
// FIREBASE VERIFICATION
// ======================================

console.log("========== FIREBASE CHECK ==========");
console.log("Project:", firebaseConfig.projectId);
console.log("Auth Initialized:", !!auth);
console.log("Firestore Initialized:", !!db);
console.log("====================================");

// ======================================
// HTML ELEMENTS
// ======================================

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const forgotForm = document.getElementById("forgotForm");
const message = document.getElementById("authMessage");

// ======================================
// DISPLAY MESSAGES
// ======================================

function showMessage(text, type = "error") {
  if (!message) return;

  message.textContent = text;
  message.className = `auth-message ${type}`;
}

// ======================================
// ERROR HANDLING
// ======================================

function friendlyError(error) {
  const errors = {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/email-already-in-use": "This email is already registered. Please login.",
    "auth/weak-password": "Password must contain at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "auth/operation-not-allowed": "Enable Email/Password sign-in in Firebase Console.",
    "auth/invalid-api-key": "Firebase API key is invalid.",
    "auth/api-key-not-valid": "Firebase API key is not valid.",
    "permission-denied": "Firestore permission denied. Check Firestore Rules.",
    "unavailable": "Firestore is unavailable. Check your internet connection.",
    "failed-precondition": "Firestore database setup needs to be checked."
  };

  return errors[error.code] || error.message || "Something went wrong.";
}

// ======================================
// SWITCH AUTH PANELS
// ======================================

function showPanel(panelId) {
  document.querySelectorAll(".auth-panel").forEach(panel => {
    panel.hidden = true;
  });

  const panel = document.getElementById(panelId);

  if (panel) {
    panel.hidden = false;
  }

  showMessage("");
}

// ======================================
// PANEL NAVIGATION
// ======================================

document.querySelectorAll("[data-show]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPanel(link.dataset.show);
  });
});

// ======================================
// AUTHENTICATION STATE
// ======================================

onAuthStateChanged(auth, user => {
  if (
    user &&
    !window.location.pathname.endsWith("dashboard.html")
  ) {
    window.location.replace("../dashboard.html");
  }
});

// ======================================
// SIGNUP
// ======================================

if (signupForm) {
  signupForm.addEventListener("submit", async event => {
    event.preventDefault();

    const firstName = document.getElementById("signupFirstName").value.trim();
    const lastName = document.getElementById("signupLastName").value.trim();
    const mobile = document.getElementById("signupMobile").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirm = document.getElementById("confirmPassword").value;

    if (!firstName || !lastName) {
      return showMessage("Please enter first name and last name.");
    }

    if (
      !/^[\p{L}\s'-]+$/u.test(firstName) ||
      !/^[\p{L}\s'-]+$/u.test(lastName)
    ) {
      return showMessage("Please enter valid names.");
    }

    if (!/^\+?[0-9]{10,15}$/.test(mobile)) {
      return showMessage("Enter a valid mobile number (10–15 digits).");
    }

    if (password.length < 6) {
      return showMessage("Password must contain at least 6 characters.");
    }

    if (password !== confirm) {
      return showMessage("Passwords do not match.");
    }

    const button = signupForm.querySelector('button[type="submit"]');

    if (button) {
      button.disabled = true;
      button.textContent = "Creating account...";
    }

    try {
      // 1. Create Authentication account
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = credential.user;
      const displayName = `${firstName} ${lastName}`;

      console.log("Authentication account created:", user.uid);

      // 2. Update display name
      await updateProfile(user, {
        displayName: displayName
      });

      // 3. Save profile in Firestore
      const userRef = doc(db, "users", user.uid);

      await setDoc(userRef, {
        uid: user.uid,
        firstName: firstName,
        lastName: lastName,
        displayName: displayName,
        mobileNumber: mobile,
        email: email,
        createdAt: serverTimestamp()
      });

      console.log("SUCCESS: User profile saved in Firestore!");

      showMessage("Account created successfully!", "success");

      // 4. Redirect after successful Firestore save
      window.location.replace("../dashboard.html");

    } catch (error) {
      console.error("SIGNUP ERROR:", error);
      console.error("ERROR CODE:", error.code);
      console.error("ERROR MESSAGE:", error.message);

      showMessage(friendlyError(error));

      if (button) {
        button.disabled = false;
        button.textContent = "Create Account";
      }
    }
  });
}

// ======================================
// LOGIN
// ======================================

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const button = loginForm.querySelector('button[type="submit"]');

    if (button) {
      button.disabled = true;
      button.textContent = "Logging in...";
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);

      window.location.replace("../dashboard.html");

    } catch (error) {
      console.error("LOGIN ERROR:", error);
      showMessage(friendlyError(error));

      if (button) {
        button.disabled = false;
        button.textContent = "Login";
      }
    }
  });
}

// ======================================
// FORGOT PASSWORD
// ======================================

if (forgotForm) {
  forgotForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("forgotEmail").value.trim();
    const button = forgotForm.querySelector('button[type="submit"]');

    if (button) {
      button.disabled = true;
      button.textContent = "Sending...";
    }

    try {
      await sendPasswordResetEmail(auth, email);

      showMessage(
        "Password reset email sent. Check your inbox.",
        "success"
      );

    } catch (error) {
      console.error("RESET PASSWORD ERROR:", error);
      showMessage(friendlyError(error));

    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "Reset Password";
      }
    }
  });
}

// ======================================
// LOGOUT
// ======================================

window.logoutUser = async function () {
  try {
    await signOut(auth);
    window.location.replace("auth/index.html");

  } catch (error) {
    console.error("LOGOUT ERROR:", error);
    alert(friendlyError(error));
  }
};

console.log("Firebase Authentication Script Loaded Successfully");
