import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  retryAuth: () => void;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true, error: null, retryAuth: () => {} });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authKey, setAuthKey] = useState(0);

  const retryAuth = () => setAuthKey(prev => prev + 1);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    setLoading(true);
    setError(null);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // Clear any existing timer
      if (timeoutId) clearTimeout(timeoutId);

      // Set up a 10s timeout
      timeoutId = setTimeout(() => {
        if (loading) {
          setError("Authentication is taking too long. Please check your network connection.");
          setLoading(false);
        }
      }, 10000);

      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const profileDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (profileDoc.exists()) {
            setProfile({ id: firebaseUser.uid, ...profileDoc.data() } as UserProfile);
          } else {
            console.error("Profile document missing for user:", firebaseUser.uid);
            setProfile(null);
          }
        } catch (e: any) {
          console.error("Auth fetch error:", e);
          if (e.code === 'permission-denied') {
            setError("Permission denied. Database configuration may be invalid.");
          } else {
            setError("Failed to load user profile.");
          }
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
      clearTimeout(timeoutId);
    });

    return () => {
      unsubscribe();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [authKey]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, error, retryAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
