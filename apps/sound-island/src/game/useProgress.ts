import { useCallback, useEffect, useRef, useState } from "react";
import { learningProgressSchema, type LearningProgress } from "@contracts/progress";
import { trpc } from "@/providers/trpc";
import { createDefaultProgress } from "./engine";
import type { SyncState } from "./types";
import { CLOUD_SYNC_ENABLED } from "@/config";

const PROGRESS_KEY = "sound-island-progress-v1";
const LEARNER_KEY = "sound-island-learner-v1";

function loadLocalProgress(): LearningProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (raw) return learningProgressSchema.parse(JSON.parse(raw));
  } catch {
    // A clean local profile is safer than blocking play on damaged storage.
  }
  return createDefaultProgress();
}

function getLearnerId(): string {
  try {
    const existing = window.localStorage.getItem(LEARNER_KEY);
    if (existing) return existing;
    const id = window.crypto.randomUUID();
    window.localStorage.setItem(LEARNER_KEY, id);
    return id;
  } catch {
    return `learner-${Date.now()}`;
  }
}

export function useProgress() {
  const [learnerId] = useState(getLearnerId);
  const [progress, setProgress] = useState<LearningProgress>(loadLocalProgress);
  const [hydrated, setHydrated] = useState(!CLOUD_SYNC_ENABLED);
  const [syncState, setSyncState] = useState<SyncState>(CLOUD_SYNC_ENABLED ? "loading" : "local");
  const didHydrate = useRef(false);
  const saveMutation = trpc.progress.save.useMutation({
    onSuccess: () => setSyncState("saved"),
    onError: () => setSyncState("local"),
  });
  const saveRef = useRef(saveMutation.mutate);
  saveRef.current = saveMutation.mutate;

  const cloudQuery = trpc.progress.get.useQuery(
    { learnerId },
    { enabled: CLOUD_SYNC_ENABLED, retry: 1, refetchOnWindowFocus: false, staleTime: Infinity },
  );

  useEffect(() => {
    if (didHydrate.current || !cloudQuery.data) return;
    didHydrate.current = true;
    const cloud = cloudQuery.data.progress;
    if (cloud && new Date(cloud.updatedAt).getTime() > new Date(progress.updatedAt).getTime()) {
      setProgress(cloud);
    }
    setHydrated(true);
    setSyncState("saved");
    // The initial local snapshot is intentionally retained when it is newer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudQuery.data]);

  useEffect(() => {
    if (!cloudQuery.error || didHydrate.current) return;
    didHydrate.current = true;
    setHydrated(true);
    setSyncState("local");
  }, [cloudQuery.error]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      setSyncState("local");
    }
    if (!hydrated) return;
    if (!CLOUD_SYNC_ENABLED) {
      setSyncState("local");
      return;
    }
    setSyncState("syncing");
    const timer = window.setTimeout(() => {
      saveRef.current({ learnerId, progress });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [progress, hydrated, learnerId]);

  const updateProgress = useCallback(
    (updater: (current: LearningProgress) => LearningProgress) => {
      setProgress((current) => updater(current));
    },
    [],
  );

  const resetProgress = useCallback(() => {
    setProgress(createDefaultProgress());
  }, []);

  return { progress, updateProgress, resetProgress, syncState, hydrated };
}
