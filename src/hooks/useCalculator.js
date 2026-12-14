import { useCallback, useEffect, useMemo, useState } from 'react';

const RECENT_TOOLS_KEY = 'autoverse_recent_tools_v1';

/**
 * Safely loads persisted calculator inputs from versioned localStorage.
 */
function loadStoredInputs(storageKey, defaultValues) {
  if (!storageKey) return defaultValues;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return defaultValues;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaultValues;
    }
    return { ...defaultValues, ...parsed };
  } catch {
    return defaultValues;
  }
}

export function recordRecentTool(toolId) {
  if (!toolId) return;
  try {
    const raw = window.localStorage.getItem(RECENT_TOOLS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const current = Array.isArray(parsed) ? parsed : [];
    const next = [toolId, ...current.filter((id) => id !== toolId)].slice(0, 4);
    window.localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function getRecentToolIds() {
  try {
    const raw = window.localStorage.getItem(RECENT_TOOLS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Reusable controlled calculator state hook with localStorage persistence,
 * instant pure calculation, reset support, and recent-tool recording.
 */
export function useCalculator({
  toolId,
  storageKey,
  defaultValues,
  computeFn,
}) {
  const [inputs, setInputs] = useState(() =>
    loadStoredInputs(storageKey, defaultValues)
  );

  useEffect(() => {
    recordRecentTool(toolId);
  }, [toolId]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(inputs));
    } catch {
      // Ignore storage errors
    }
  }, [storageKey, inputs]);

  const updateInput = useCallback((field, value) => {
    setInputs((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const patchInputs = useCallback((partial) => {
    setInputs((prev) => ({
      ...prev,
      ...partial,
    }));
  }, []);

  const resetInputs = useCallback(() => {
    setInputs(defaultValues);
    if (storageKey) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
    }
  }, [defaultValues, storageKey]);

  const results = useMemo(() => computeFn(inputs), [computeFn, inputs]);

  return {
    inputs,
    setInputs,
    updateInput,
    patchInputs,
    resetInputs,
    results,
  };
}
