
import { initializeApp, getApps }
from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  verifyPasswordResetCode,
  confirmPasswordReset
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import { firebaseConfig }
from "./auth/firebase-config.js";

// Firebase initialization
const app = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

const auth = getAuth(app);

// HTML elements
const loading = document.getElementById("loading");
const resetForm = document.getElementById("resetForm");
const result = document.getElementById("result");
const message = document.getElementById("message");

const params = new URLSearchParams(window.location.search);

const mode = params.get("mode");
const oobCode = params.get("oobCode");

const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");
const resetButton = document.getElementById("resetButton");

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = type;
}

function showResult(title, text) {
  loading.hidden = true;
  resetForm.hidden = true;
  result.hidden = false;

  document.getElementById("resultTitle").textContent = title;
  document.getElementById("resultText").textContent = text;
}

function getErrorMessage(error) {
  if (error.code === "auth/expired-action-code") {
    return "Reset link expired. Please request a new email.";
  }

  if (error.code === "auth/invalid-action-code") {
    return "Invalid or already used reset link. Request a new email.";
  }

  if (error.code === "auth/weak-password") {
    return "Password must contain at least 6 characters.";
  }

  if (error.code === "auth/network-request-failed") {
    return "Network error. Please try again.";
  }

  return error.message || "Something went wrong.";
}

// Verify reset link
async function verifyLink() {

  if (mode !== "resetPassword" || !oobCode) {
    showResult(
      "Invalid Link",
      "Please request a new password reset email."
    );
    return;
  }

  try {

    await verifyPasswordResetCode(auth, oobCode);

    loading.hidden = true;
    resetForm.hidden = false;

  } catch (error) {

    console.error("Link verification error:", error);

    showResult(
      "Reset Link Error",
      getErrorMessage(error)
    );

  }
}

// Update password
resetForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  const password = newPassword.value;
  const confirm = confirmPassword.value;

  if (password.length < 6) {
    showMessage("Password must contain at least 6 characters.");
    return;
  }

  if (password !== confirm) {
    showMessage("Passwords do not match.");
    return;
  }

  resetButton.disabled = true;
  resetButton.textContent = "Updating Password...";

  try {

    await confirmPasswordReset(auth, oobCode, password);

    showResult(
      "Password Updated!",
      "Your AttendEase password has been successfully changed. You can now login with your new password."
    );

  } catch (error) {

    console.error("Password update error:", error);

    showMessage(getErrorMessage(error));

    resetButton.disabled = false;
    resetButton.textContent = "Reset Password";

  }

});


verifyLink();
