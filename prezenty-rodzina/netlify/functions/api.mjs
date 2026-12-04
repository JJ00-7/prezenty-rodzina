import { getStore } from "@netlify/blobs";
import { handle } from "../lib/lib.mjs";

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Niedozwolona metoda." }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: "Zły format danych." }, 400); }
  try {
    const store = getStore({ name: "families", consistency: "strong" });
    const r = await handle(body, store);
    return r.error ? json({ error: r.error }, r.status || 400) : json(r);
  } catch (e) {
    console.error(e);
    return json({ error: "Błąd serwera. Spróbuj ponownie." }, 500);
  }
};

export const config = { path: "/api" };
