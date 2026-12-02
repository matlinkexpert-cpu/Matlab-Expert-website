import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  auth,
  getCachedDriveAccessToken,
  isAuthorizedAdminUser,
  isSigningInWithGoogle,
  setCachedDriveAccessToken,
  signInWithGoogleWorkspace,
  signOutAdmin,
  testFirestoreConnection,
} from "../lib/firebase";

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  driveAccessToken: string | null;
  needsDriveAuth: boolean;
  signIn: () => Promise<{ user: User; accessToken: string | null }>;
  signOut: () => Promise<void>;
  invalidateDriveToken: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  isAdmin: false,
  driveAccessToken: null,
  needsDriveAuth: true,
  signIn: async () => {
    throw new Error("FirebaseProvider not mounted");
  },
  signOut: async () => {},
  invalidateDriveToken: () => {},
});

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const memToken = getCachedDriveAccessToken();
        if (memToken) {
          setDriveAccessToken(memToken);
        } else if (!isSigningInWithGoogle()) {
          setCachedDriveAccessToken(null);
          setDriveAccessToken(null);
        }
      } else {
        setCachedDriveAccessToken(null);
        setDriveAccessToken(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signIn = useCallback(async () => {
    const res = await signInWithGoogleWorkspace();
    setDriveAccessToken(res.accessToken);
    return res;
  }, []);

  const signOut = useCallback(async () => {
    setCachedDriveAccessToken(null);
    setDriveAccessToken(null);
    await signOutAdmin();
  }, []);

  const invalidateDriveToken = useCallback(() => {
    setCachedDriveAccessToken(null);
    setDriveAccessToken(null);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin: isAuthorizedAdminUser(user),
        driveAccessToken,
        needsDriveAuth: !user || !driveAccessToken,
        signIn,
        signOut,
        invalidateDriveToken,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  return useContext(FirebaseContext);
}
