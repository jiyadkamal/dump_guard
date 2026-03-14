import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDW5SUlOEa9n8F-IdqCVGgV1Z2mhoHHHI8",
  authDomain: "dumpguard.firebaseapp.com",
  projectId: "dumpguard",
  storageBucket: "dumpguard.firebasestorage.app",
  messagingSenderId: "878577367343",
  appId: "1:878577367343:web:7a0cf58faf189b8e3689da",
  measurementId: "G-0QRHB1RR09",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);

let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { app, auth, db, analytics };
