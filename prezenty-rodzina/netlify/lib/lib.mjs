import { randomBytes } from "node:crypto";

const clip = (v, n) => String(v ?? "").trim().slice(0, n);
const err = (error, status = 400) => ({ error, status });
const ROOM = /^[a-f0-9]{10}$/;

export async function handle(b, store) {
  if (b.action === "createRoom") {
    const room = randomBytes(5).toString("hex");
    await store.setJSON(room, { people: [] });
    return { room };
  }
  if (!ROOM.test(b.room || "")) return err("Nieprawidłowy kod rodziny.");
  const data = await store.get(b.room, { type: "json" });
  if (!data) return err("Nie znaleziono takiej rodziny.", 404);

  const person = (id) => data.people.find((p) => p.id === id);
  const auth = (id, tok) => { const p = person(id); return p && tok && p.token === tok ? p : null; };
  const save = () => store.setJSON(b.room, data);

  switch (b.action) {
    case "state": {
      const mine = new Set();
      (b.keys || []).forEach((k) => { const p = auth(k?.id, k?.token); if (p) mine.add(p.id); });
      return {
        people: data.people.map((p) => {
          const own = mine.has(p.id);
          return {
            id: p.id, name: p.name, kid: p.kid, mine: own,
            gifts: p.gifts.map((g) => {
              const o = { id: g.id, name: g.name, url: g.url, price: g.price, note: g.note || "" };
              if (own) { if (p.kid && g.claim) o.reserved = true; }
              else if (g.claim) o.claimBy = g.claim.by;
              return o;
            }),
          };
        }),
      };
    }
    case "addPerson": {
      const name = clip(b.name, 40);
      if (!name) return err("Podaj imię.");
      if (data.people.length >= 40) return err("Osiągnięto limit osób w rodzinie.");
      const p = { id: randomBytes(6).toString("hex"), token: randomBytes(16).toString("hex"), name, kid: !!b.kid, gifts: [] };
      data.people.push(p);
      await save();
      return { id: p.id, token: p.token };
    }
    case "delPerson": {
      const p = auth(b.personId, b.token);
      if (!p) return err("Brak uprawnień.", 403);
      data.people = data.people.filter((x) => x.id !== p.id);
      await save();
      return { ok: true };
    }
    case "addGift": {
      const p = auth(b.personId, b.token);
      if (!p) return err("Brak uprawnień.", 403);
      const name = clip(b.gift?.name, 100);
      if (!name) return err("Podaj nazwę prezentu.");
      if (p.gifts.length >= 100) return err("Lista jest pełna.");
      const price = Math.max(0, Math.min(1e6, Number(b.gift?.price) || 0));
      p.gifts.push({ id: randomBytes(5).toString("hex"), name, url: clip(b.gift?.url, 300), price, note: clip(b.gift?.note, 200), claim: null });
      await save();
      return { ok: true };
    }
    case "editGift": {
      const p = auth(b.personId, b.token);
      if (!p) return err("Brak uprawnień.", 403);
      const g = p.gifts.find((x) => x.id === b.giftId);
      if (!g) return err("Nie ma już takiego prezentu.", 404);
      const name = clip(b.gift?.name, 100);
      if (!name) return err("Podaj nazwę prezentu.");
      g.name = name;
      g.url = clip(b.gift?.url, 300);
      g.price = Math.max(0, Math.min(1e6, Number(b.gift?.price) || 0));
      g.note = clip(b.gift?.note, 200);
      await save();
      return { ok: true };
    }
    case "renamePerson": {
      const p = auth(b.personId, b.token);
      if (!p) return err("Brak uprawnień.", 403);
      const name = clip(b.name, 40);
      if (!name) return err("Podaj imię.");
      p.name = name;
      await save();
      return { ok: true };
    }
    case "delGift": {
      const p = auth(b.personId, b.token);
      if (!p) return err("Brak uprawnień.", 403);
      p.gifts = p.gifts.filter((g) => g.id !== b.giftId);
      await save();
      return { ok: true };
    }
    case "claim":
    case "unclaim": {
      const by = auth(b.byId, b.byToken);
      const target = person(b.personId);
      if (!by || !target) return err("Brak uprawnień.", 403);
      if (target.id === by.id) return err("Nie możesz rezerwować prezentów z własnej listy.");
      const g = target.gifts.find((x) => x.id === b.giftId);
      if (!g) return err("Nie ma już takiego prezentu.", 404);
      if (b.action === "claim") {
        if (g.claim && g.claim.by !== by.id) return err("Ktoś już to zarezerwował.", 409);
        g.claim = { by: by.id };
      } else if (g.claim && g.claim.by === by.id) g.claim = null;
      await save();
      return { ok: true };
    }
    default:
      return err("Nieznana akcja.");
  }
}
