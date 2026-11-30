
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

if (!config.projectId || !config.apiKey || !config.appId) {
  throw new Error('Firebase configuration is missing. Check admin/.env.local');
}

const app = getApps().length ? getApp() : initializeApp(config);

console.log('Admin Firebase project:', app.options.projectId);

export const auth = getAuth(app);
export const db = getFirestore(app);
