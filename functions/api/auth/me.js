import { json, getSession } from "../../_lib/auth.js";

export async function onRequest({ request, env }) {
  if (request.method !== "GET") return json({ error: "Metode tidak didukung." }, 405, { Allow: "GET" });
  if (!env.DB) return json({ error: "Database belum dikonfigurasi." }, 503);
  const user = await getSession(request, env);
  if (!user) return json({ authenticated: false }, 401);
  return json({ authenticated: true, user });
}
