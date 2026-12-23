
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const forgotForm = document.getElementById("forgotForm");
const message = document.getElementById("authMessage");

// Display messages
function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = `auth-message ${type}`;
}

// Firebase error handling
function friendlyError(error) {
  const map = {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/email-already-in-use": "This email is already registered. Please log in.",
    "auth/weak-password": "Password must contain at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your internet connection."
  };

  return map[error.code] || error.message || "Something went wrong. Please try again.";
}

// Switch authentication panels
function showPanel(panel) {
  document.querySelectorAll(".auth-panel").forEach(item => {
    item.hidden = true;
  });

  document.getElementById(panel).hidden = false;
  message.textContent = "";
  message.className = "auth-message";
}

document.querySelectorAll("[data-show]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPanel(link.dataset.show);
  });
});

// Redirect logged-in users
onAuthStateChanged(auth, user => {
  if (user) {
    window.location.replace("dashboard.html");
  }
});


// CREATE ACCOUNT - FIRST NAME + LAST NAME


signupForm.addEventListener("submit", async event => {
  event.preventDefault();

  const firstName = document
    .getElementById("signupFirstName")
    .value.trim();

  const lastName = document
    .getElementById("signupLastName")
    .value.trim();

  const mobile = document
    .getElementById("signupMobile")
    .value.trim();

  const email = document
    .getElementById("signupEmail")
    .value.trim();

  const password = document
    .getElementById("signupPassword")
    .value;

  const confirm = document
    .getElementById("confirmPassword")
    .value;

  // Name validation
  if (!firstName || !lastName) {
    return showMessage("Please enter your first name and last name.");
  }

  if (!/^[\p{L}\s'-]+$/u.test(firstName)) {
    return showMessage("Please enter a valid first name.");
  }

  if (!/^[\p{L}\s'-]+$/u.test(lastName)) {
    return showMessage("Please enter a valid last name.");
  }

  // Mobile validation
  if (!/^\+?[0-9]{10,15}$/.test(mobile)) {
    return showMessage("Enter a valid mobile number (10–15 digits).");
  }

  // Password validation
  if (password.length < 6) {
    return showMessage("Password must contain at least 6 characters.");
  }

  if (password !== confirm) {
    return showMessage("Password and Confirm Password do not match.");
  }

  const displayName = `${firstName} ${lastName}`;

  const button = signupForm.querySelector("button[type=submit]");

  button.disabled = true;
  button.textContent = "Creating account...";

  try {
    // Create Firebase Authentication account
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    // Save full name in Firebase Authentication
    await updateProfile(credential.user, {
      displayName: displayName
    });

    // Save user details in Firestore
    await setDoc(doc(db, "users", credential.user.uid), {
      firstName: firstName,
      lastName: lastName,
      displayName: displayName,
      mobileNumber: mobile,
      email: email,
      createdAt: serverTimestamp()
    });

    showMessage(
      "Account created successfully. Opening AttendEase...",
      "success"
    );

    window.location.replace("dashboard.html");

  } catch (error) {
    console.error("Signup error:", error);

    showMessage(friendlyError(error));

    button.disabled = false;
    button.textContent = "Create account";
  }
});

// LOGIN

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const button = loginForm.querySelector("button[type=submit]");

  button.disabled = true;
  button.textContent = "Logging in...";

  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("loginEmail").value.trim(),
      document.getElementById("loginPassword").value
    );

    window.location.replace("dashboard.html");

  } catch (error) {
    showMessage(friendlyError(error));

    button.disabled = false;
    button.textContent = "Login";
  }
});
// FORGOT PASSWORD

forgotForm.addEventListener("submit", async event => {
  event.preventDefault();

  const email = document
    .getElementById("forgotEmail")
    .value.trim();

  try {
    await sendPasswordResetEmail(auth, email);

    showMessage(
      "Password reset email sent. Open your inbox and follow the secure link to set a new password.",
      "success"
    );

  } catch (error) {
    showMessage(friendlyError(error));
  }
});
