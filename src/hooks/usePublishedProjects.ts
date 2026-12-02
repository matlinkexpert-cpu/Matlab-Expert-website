import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import type { PublishedProjectRecord } from "../types/project";

export function usePublishedProjects() {
  const [projects, setProjects] = useState<PublishedProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const colPath = "published_projects";
    const q = query(
      collection(db, colPath),
      where("status", "==", "published")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: PublishedProjectRecord[] = snapshot.docs.map((docSnap) => ({
          ...(docSnap.data() as PublishedProjectRecord),
          id: docSnap.id,
        }));
        items.sort((a, b) => {
          const tA =
            typeof (a.updatedAt as { toMillis?: () => number })?.toMillis ===
            "function"
              ? (a.updatedAt as { toMillis: () => number }).toMillis()
              : 0;
          const tB =
            typeof (b.updatedAt as { toMillis?: () => number })?.toMillis ===
            "function"
              ? (b.updatedAt as { toMillis: () => number }).toMillis()
              : 0;
          return tB - tA;
        });
        setProjects(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setLoading(false);
        setError(err.message);
        try {
          handleFirestoreError(err, OperationType.LIST, colPath);
        } catch {
          // Handled via error state for public pages
        }
      }
    );

    return () => unsubscribe();
  }, []);

  return { projects, loading, error };
}
