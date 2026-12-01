import { initializeApp, getApps, getApp } from "firebase/app"
import {
  getDatabase,
  ref,
  onValue,
  set,
  push,
  update,
  get,
  child,
  remove,
  onDisconnect,
} from "firebase/database"

const firebaseConfig = {
  apiKey: "AIzaSyB61LimokjAIYNGUnMXxMVn6iiBD2Bz52Y",
  authDomain: "portfolio-864d7.firebaseapp.com",
  databaseURL: "https://portfolio-864d7-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "portfolio-864d7",
  storageBucket: "portfolio-864d7.firebasestorage.app",
  messagingSenderId: "22543342391",
  appId: "1:22543342391:web:e350fcd1c9d608c23b18b2",
  measurementId: "G-0JN0E2LN8N",
}

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()
export const rtdb = getDatabase(app)

export { ref, onValue, set, push, update, get, child, remove, onDisconnect }
