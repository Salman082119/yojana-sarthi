import { useCallback, useState } from "react";

const STORAGE_KEY = "ys_doc_checklist";

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function useDocChecklist() {
  const [checkedMap, setCheckedMap] = useState(readStore);

  const toggleDoc = useCallback((schemeId, docIndex) => {
    setCheckedMap((prev) => {
      const current = prev[schemeId] || {};
      const next = {
        ...prev,
        [schemeId]: { ...current, [docIndex]: !current[docIndex] },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const replaceChecklist = useCallback((nextMap) => {
    const safe = nextMap && typeof nextMap === "object" && !Array.isArray(nextMap) ? nextMap : {};
    setCheckedMap(safe);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const isDocChecked = useCallback(
    (schemeId, docIndex) => Boolean(checkedMap[schemeId]?.[docIndex]),
    [checkedMap]
  );

  return { checkedMap, isDocChecked, toggleDoc, replaceChecklist };
}
