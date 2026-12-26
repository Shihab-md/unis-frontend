import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { getBaseUrl } from "./CommonHelper";

const sources = {
  schools: ["school", "nameEnglish"],
  courses: ["course", "name"],
  institutes: ["institute", "name"],
  academicYears: ["academicYear", "acYear"],
};

// This loader never opens its own alert: doing so would dismiss a visible
// SweetAlert (including the initial student Niswan selector).
async function readOptions(key, signal) {
  const [route, label] = sources[key];
  const { data } = await axios.get(String(await getBaseUrl()) + route + "/fromCache/", {
    headers: { Authorization: "Bearer " + localStorage.getItem("token") },
    timeout: 8000, signal,
  });
  const rows = data?.[key];
  if (!data?.success || !Array.isArray(rows) ||
      rows.some(row => !row?._id || typeof row[label] !== "string")) {
    throw new Error(key);
  }
  return rows;
}

// A session belongs to one mounted list and user. Concurrent opens share
// requests. Recheck the academic year on each open to support rollover.
export function useFilterLookups(userId, keys, enabled = true) {
  const session = useRef(null);
  const [rows, setRows] = useState({});
  const [loading, setLoading] = useState(false);
  const keyList = keys.join(",");
  useEffect(() => {
    setRows({});
    setLoading(false);
    if (!enabled) return;
    const controller = new AbortController();
    const pending = new Map();
    const load = key => {
      if (!pending.has(key)) {
        const request = readOptions(key, controller.signal).then(items => {
          if (!controller.signal.aborted) setRows(prev => ({ ...prev, [key]: items }));
          return items;
        }).catch(() => {
          if (key !== "academicYears") pending.delete(key);
          return null;
        }).finally(() => {
          if (key === "academicYears") pending.delete(key);
        });
        pending.set(key, request);
      }
      return pending.get(key);
    };
    const read = async () => Object.fromEntries(await Promise.all(
      keyList.split(",").map(async key => [key, await load(key)])
    ));
    session.current = { read, busy: false };
    void read();
    return () => {
      session.current = null;
      controller.abort();
    };
  }, [enabled, userId, keyList]);

  const open = async show => {
    const current = session.current;
    if (!current || current.busy) return;
    current.busy = true;
    setLoading(true);
    try {
      const result = await current.read();
      const isCurrent = () => current === session.current;
      if (!isCurrent()) return;
      setLoading(false);
      await show(result, isCurrent);
    } finally {
      current.busy = false;
    }
  };
  return { rows, loading, open, refresh: () => session.current?.read() };
}
