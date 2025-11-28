import * as firebaseApp from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// FOURCI CFM Production Config
const firebaseConfig = {
  apiKey: "AIzaSyCHnfQN9kbJN_5QQ1pOSvmqDvR_61LULSo",
  authDomain: "cmf-feedback.firebaseapp.com",
  projectId: "cmf-feedback",
  storageBucket: "cmf-feedback.firebasestorage.app",
  messagingSenderId: "833200663940",
  appId: "1:833200663940:web:89e32eace0f23a964441d1"
};

// Initialize Firebase using ES Module imports for optimal bundling
// Using type casting to bypass potential TypeScript definition mismatch for initializeApp
const app = (firebaseApp as any).initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);