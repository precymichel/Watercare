
import { initializeApp, getApp, getApps } from 'firebase/app';

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  getIdToken
} from 'firebase/auth';

import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Replace these with your actual Firebase Console values.
const firebaseConfig = {
  apiKey: "AIzaSyAl7pXJcifvsAE6FCAGzYm1lanLCRqqhtc",
  authDomain: "watercare-af06d.firebaseapp.com",
  projectId: "watercare-af06d",
  storageBucket: "watercare-af06d.firebasestorage.app",
  messagingSenderId: "516494070323",
  appId: "1:516494070323:web:57327cb0a0bf3c33de8946"
};



const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

let auth;

if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    });
  } catch (error) {
    if (error.code === 'auth/already-initialized') {
      auth = getAuth(app);
    } else {
      throw error;
    }
  }
}

const db = getFirestore(app);

export { app, auth, db };
