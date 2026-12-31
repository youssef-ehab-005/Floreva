import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyC4Wp9qW086Cy_JvM-PAIwiL0mbtFwBQYE",
  authDomain: "floreva-dcb08.firebaseapp.com",
  projectId: "floreva-dcb08",
  storageBucket: "floreva-dcb08.firebasestorage.app",
  messagingSenderId: "67773307800",
  appId: "1:67773307800:web:41d9528dc4d6376391e9ed",
  measurementId: "G-1R3HK7W25P"
};
export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
