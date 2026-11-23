import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCbaJBwFzk-vCkfdk8JO0fRY1OiHGfpNTU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "shopstack-dev-afb2f.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "shopstack-dev-afb2f",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "shopstack-dev-afb2f.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "207816663362",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:207816663362:web:1ab1b282994dfe25b068db"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

export { auth };
export default app;
