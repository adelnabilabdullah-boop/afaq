import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBpwiowm0_7N61-ISQ4zCNttdsE8EbElqI",
  authDomain: "afaq-platform-ae922.firebaseapp.com",
  projectId: "afaq-platform-ae922",
  storageBucket: "afaq-platform-ae922.firebasestorage.app",
  messagingSenderId: "1043075378064",
  appId: "1:1043075378064:web:f815eb6f68cdcdc483e115"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const SUPER_ADMIN_EMAIL = "adelnabilabdullah@gmail.com";

let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch (_) {
  firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
