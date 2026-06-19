// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as fbSignOut, 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged 
} from 'firebase/auth';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFirebaseEnabled, setIsFirebaseEnabled] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authInstance, setAuthInstance] = useState(null);

  // Initialize Auth (either Firebase or Local Mock)
  useEffect(() => {
    const firebaseConfig = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

    // Check if Firebase config is fully provided in environment
    const hasFirebaseEnv = firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId;

    if (hasFirebaseEnv) {
      try {
        const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
        const auth = getAuth(app);
        setAuthInstance(auth);
        setIsFirebaseEnabled(true);

        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
          if (firebaseUser) {
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || firebaseUser.email.split('@')[0],
              photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(firebaseUser.email)}`,
              provider: 'firebase'
            });
          } else {
            setUser(null);
          }
          setLoading(false);
        });

        return () => unsubscribe();
      } catch (err) {
        console.error("Firebase Auth Init Failed. Falling back to local storage auth.", err);
        initializeMockAuth();
      }
    } else {
      console.log("No Firebase Env found. Using Mock client-side LocalAuth.");
      initializeMockAuth();
    }
  }, []);

  const initializeMockAuth = () => {
    setIsFirebaseEnabled(false);
    // Check if there's a stored mock session
    const storedUser = localStorage.getItem('truthengine_mock_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('truthengine_mock_user');
      }
    }
    setLoading(false);
  };

  // 1. Email/Password Register
  const registerWithEmail = async (email, password, displayName) => {
    setAuthError(null);
    if (isFirebaseEnabled && authInstance) {
      try {
        const userCredential = await createUserWithEmailAndPassword(authInstance, email, password);
        // Firebase doesn't set displayName on registry, but we mock it inside user state
        setUser({
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          displayName: displayName || email.split('@')[0],
          photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
          provider: 'firebase'
        });
        return userCredential.user;
      } catch (err) {
        setAuthError(err.message);
        throw err;
      }
    } else {
      // Mock client registry using localStorage
      const mockUsers = JSON.parse(localStorage.getItem('truthengine_mock_users') || '{}');
      if (mockUsers[email]) {
        const err = new Error("Email already registered");
        setAuthError(err.message);
        throw err;
      }

      mockUsers[email] = { password, displayName: displayName || email.split('@')[0] };
      localStorage.setItem('truthengine_mock_users', JSON.stringify(mockUsers));

      const mockUser = {
        uid: 'mock_' + Date.now(),
        email,
        displayName: displayName || email.split('@')[0],
        photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
        provider: 'mock'
      };

      setUser(mockUser);
      localStorage.setItem('truthengine_mock_user', JSON.stringify(mockUser));
      return mockUser;
    }
  };

  // 2. Email/Password Login
  const loginWithEmail = async (email, password) => {
    setAuthError(null);
    if (isFirebaseEnabled && authInstance) {
      try {
        const userCredential = await signInWithEmailAndPassword(authInstance, email, password);
        return userCredential.user;
      } catch (err) {
        setAuthError(err.message);
        throw err;
      }
    } else {
      // Mock login check
      const mockUsers = JSON.parse(localStorage.getItem('truthengine_mock_users') || '{}');
      const registeredUser = mockUsers[email];

      if (!registeredUser || registeredUser.password !== password) {
        const err = new Error("Invalid email or password");
        setAuthError(err.message);
        throw err;
      }

      const mockUser = {
        uid: 'mock_' + Date.now(),
        email,
        displayName: registeredUser.displayName || email.split('@')[0],
        photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
        provider: 'mock'
      };

      setUser(mockUser);
      localStorage.setItem('truthengine_mock_user', JSON.stringify(mockUser));
      return mockUser;
    }
  };

  // 3. Google Login
  const loginWithGoogle = async () => {
    setAuthError(null);
    if (isFirebaseEnabled && authInstance) {
      try {
        const provider = new GoogleAuthProvider();
        const userCredential = await signInWithPopup(authInstance, provider);
        return userCredential.user;
      } catch (err) {
        setAuthError(err.message);
        throw err;
      }
    } else {
      // Simulated Google OAuth Popup
      return new Promise((resolve) => {
        setTimeout(() => {
          const mockEmail = 'samit@google.com';
          const mockUser = {
            uid: 'mock_google_' + Date.now(),
            email: mockEmail,
            displayName: 'Samit (Google User)',
            photoURL: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(mockEmail)}`,
            provider: 'mock_google'
          };
          setUser(mockUser);
          localStorage.setItem('truthengine_mock_user', JSON.stringify(mockUser));
          resolve(mockUser);
        }, 1000);
      });
    }
  };

  // 4. Logout
  const logout = async () => {
    if (isFirebaseEnabled && authInstance) {
      try {
        await fbSignOut(authInstance);
        setUser(null);
      } catch (err) {
        console.error("Signout Error", err);
      }
    } else {
      setUser(null);
      localStorage.removeItem('truthengine_mock_user');
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isFirebaseEnabled,
      authError,
      registerWithEmail,
      loginWithEmail,
      loginWithGoogle,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};
