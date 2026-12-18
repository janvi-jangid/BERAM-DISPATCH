import { useEffect, useState } from "react";

const BASE = import.meta.env.VITE_API_URL || "/api";

export const getToken = () => localStorage.getItem("token");

export async function api(path, method = "GET", body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() && { Authorization: "Bearer " + getToken() }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== "/auth/login") {
      localStorage.removeItem("token");
      location.reload();
    }
    const d = data.detail;
    throw new Error(Array.isArray(d) ? d.map((e) => `${e.loc.at(-1)}: ${e.msg}`).join(", ") : d || "Request failed");
  }
  return data;
}

// Live updates by polling (every 2s). Returns [data, refresh].
export function usePoll(path, ms = 2000) {
  const [data, setData] = useState(null);
  const load = () => api(path).then(setData).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, ms);
    return () => clearInterval(t);
  }, [path]);
  return [data, load];
}
