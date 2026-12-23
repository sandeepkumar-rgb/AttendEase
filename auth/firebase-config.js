
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Firebase Configuration
export const firebaseConfig = {
  apiKey: "AIzaSyBTX480U9yEwE8L2XwWgBW6rsD5qc5r5zw",
  authDomain: "attendease-519a3.firebaseapp.com",
  projectId: "attendease-519a3",
  storageBucket: "attendease-519a3.firebasestorage.app",
  messagingSenderId: "738780363320",
  appId: "1:738780363320:web:db8bbde42f7ab237c084cd",
  measurementId: "G-8GFM4ZLMRC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

console.log("Firebase initialized successfully!");
console.log("Project:", firebaseConfig.projectId);
