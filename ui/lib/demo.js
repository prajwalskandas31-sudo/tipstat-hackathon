"use client";
import { useCallback, useEffect, useState } from "react";

export async function post(path, body) {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { error: "The demo API is not reachable. Is python demo.py running?" };
  }
}

const EMPTY = { chat: [], facts: [], logs: [], incoming: {}, usage: { calls: 0, tokens: 0 } };

export function useDemoState() {
  const [state, setState] = useState(EMPTY);
  const [offline, setOffline] = useState(false);
  const load = useCallback(async () => {
    try {
      const res = await fetch("/demo/state", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setState(await res.json());
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 1500);
    return () => clearInterval(timer);
  }, [load]);
  return { state, offline, load };
}
