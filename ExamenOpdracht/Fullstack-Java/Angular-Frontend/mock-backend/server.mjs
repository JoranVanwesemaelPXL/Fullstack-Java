// Eenvoudige mock-backend voor de Angular-frontend, zonder extra packages.
// Start met:  npm run mock   → http://localhost:3000/api
// Frontend ertegen:  npm run start:mock  (proxy.mock.conf.json stuurt /api door naar hier)
//
// De data spiegelt de DemoDataSeeder van recipe-service (zelfde ingrediënt-id's,
// zelfde allergenen, gesorteerd op naam), zodat mock en echte backend hetzelfde tonen.
import { createServer } from 'node:http';

const PORT = 3000;

/** ISO-week van vandaag, bv. "2026-W49" (zelfde logica als Weeks.current() in Java). */
function currentIsoWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

const WEEK = currentIsoWeek();
const ing = (ingredientId, name, quantity, unit) => ({ ingredientId, name, quantity, unit });

const recipes = [
  {
    id: 1, name: 'Romige champignonrisotto', week: WEEK,
    description: 'Arborio met kastanjechampignons, parmezaan en verse tijm.',
    prepTimeMinutes: 35, servings: 2, allergens: ['melk', 'selderij'], imageUrl: null,
    ingredients: [
      ing(1, 'arborio', 90, 'g'), ing(2, 'champignons', 125, 'g'),
      ing(3, 'parmezaan', 20, 'g'), ing(4, 'groentebouillon', 250, 'ml'),
    ],
  },
  {
    id: 2, name: 'Thaise groene curry met kip', week: WEEK,
    description: 'Kip, kokosmelk, sperziebonen en jasmijnrijst.',
    prepTimeMinutes: 25, servings: 2, allergens: ['gluten', 'soja', 'vis'], imageUrl: null,
    ingredients: [
      ing(5, 'kipfilet', 125, 'g'), ing(6, 'kokosmelk', 100, 'ml'),
      ing(7, 'groene currypasta', 15, 'g'), ing(8, 'sojasaus', 10, 'ml'),
      ing(9, 'jasmijnrijst', 75, 'g'),
    ],
  },
  {
    id: 3, name: 'Volkoren pasta pesto', week: WEEK,
    description: 'Met kerstomaatjes, rucola en geroosterde pijnboompitten.',
    prepTimeMinutes: 20, servings: 2, allergens: ['gluten', 'melk', 'noten'], imageUrl: null,
    ingredients: [
      ing(10, 'volkoren penne', 90, 'g'), ing(11, 'basilicumpesto', 30, 'g'),
      ing(12, 'kerstomaatjes', 100, 'g'),
    ],
  },
  {
    id: 4, name: 'Zalm met zoete aardappel', week: WEEK,
    description: 'Ovenzalm, zoete-aardappelpartjes en citroen-yoghurtsaus.',
    prepTimeMinutes: 30, servings: 2, allergens: ['melk', 'vis'], imageUrl: null,
    ingredients: [
      ing(13, 'zalmfilet', 120, 'g'), ing(14, 'zoete aardappel', 200, 'g'),
      ing(15, 'griekse yoghurt', 50, 'g'),
    ],
  },
  {
    id: 5, name: 'Linzendahl met naan', week: WEEK,
    description: 'Rode linzen, tomaat, spinazie en warme kruiden.',
    prepTimeMinutes: 30, servings: 4, allergens: ['gluten', 'mosterd'], imageUrl: null,
    ingredients: [
      ing(16, 'rode linzen', 70, 'g'), ing(17, 'naan', 1, 'stuk'),
      ing(18, 'mosterdzaad', 2, 'g'), ing(12, 'kerstomaatjes', 80, 'g'),
    ],
  },
  {
    id: 6, name: 'Buddha bowl met falafel', week: WEEK,
    description: 'Quinoa, hummus, geroosterde groenten en granaatappel.',
    prepTimeMinutes: 25, servings: 2, allergens: ['sesam'], imageUrl: null,
    ingredients: [
      ing(19, 'quinoa', 70, 'g'), ing(20, 'falafel', 4, 'stuk'), ing(21, 'hummus', 40, 'g'),
    ],
  },
].sort((a, b) => a.name.localeCompare(b.name)); // backend sorteert ook op naam

// ---------------------------------------------------------------- US2: voorraad, slots, bestellingen

/**
 * Voorraad per ingrediënt-id (zoals inventory-service). Alles ruim, behalve arborio:
 * risotto voor 2 personen (180 g) lukt, voor 3 personen (270 g) niet → zo kan je de 409 tonen.
 */
const UNITS = new Map(recipes.flatMap((r) => r.ingredients).map((i) => [i.ingredientId, i]));
const stock = new Map([...UNITS.keys()].map((id) => [id, id === 1 ? 200 : 10000]));

/** Datum als 'YYYY-MM-DD' in lokale tijd, n dagen na vandaag. */
function dayPlus(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Leverslots voor de komende 6 dagen, twee per dag. Morgen 17–19 u is volzet (om SLOT_FULL te tonen). */
const slots = [];
for (let day = 1; day <= 6; day++) {
  for (const [startTime, endTime] of [['17:00', '19:00'], ['19:00', '21:00']]) {
    const id = slots.length + 1;
    slots.push({ id, date: dayPlus(day), startTime, endTime, capacity: 10, available: id === 1 ? 0 : 10 - (id % 4) });
  }
}

const orders = [];

/** Zelfde vorm als ApiError in de backend. */
function apiError(status, code, message, details = []) {
  return { status, code, message, details, timestamp: new Date().toISOString() };
}

/** Leest de JSON-body; null als het geen geldige JSON is. */
async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Zelfde regels als CreateOrderRequest in openapi.yaml; geeft de veldfouten terug. */
function validateOrder(body) {
  const errors = [];
  const ids = body.recipeIds;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 5) {
    errors.push('recipeIds: size must be between 1 and 5');
  } else if (!ids.every(Number.isInteger) || new Set(ids).size !== ids.length) {
    errors.push('recipeIds: moeten unieke gehele getallen zijn');
  }
  if (!Number.isInteger(body.persons) || body.persons < 1 || body.persons > 6) {
    errors.push('persons: must be between 1 and 6');
  }
  if (!Number.isInteger(body.deliverySlotId)) {
    errors.push('deliverySlotId: must not be null');
  }
  const address = typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
  if (address.length < 5 || address.length > 200) {
    errors.push('deliveryAddress: size must be between 5 and 200');
  }
  return errors.sort();
}

/** POST /api/orders — zelfde volgorde van controles als order-service: recepten, voorraad, slot. */
async function createOrder(req, res) {
  if (req.headers['x-role'] !== 'KLANT') {
    return send(res, 403, apiError(403, 'FORBIDDEN', 'Deze actie vereist rol KLANT.'));
  }
  const body = await readJson(req);
  if (body === null || typeof body !== 'object') {
    return send(res, 400, apiError(400, 'INVALID_BODY', 'De body is geen geldige JSON of heeft een verkeerde vorm.'));
  }
  const errors = validateOrder(body);
  if (errors.length > 0) {
    return send(res, 400, apiError(400, 'VALIDATION_FAILED', 'De gegevens zijn ongeldig.', errors));
  }

  // 1. Recepten (Feign → recipe-service)
  const chosen = [];
  for (const id of body.recipeIds) {
    const recipe = recipes.find((r) => r.id === id);
    if (!recipe) return send(res, 404, apiError(404, 'RECIPE_NOT_FOUND', `Recept ${id} bestaat niet.`));
    chosen.push(recipe);
  }

  // 2. Voorraad (Feign → inventory-service): hoeveelheid per persoon × personen
  const needed = new Map();
  for (const ri of chosen.flatMap((r) => r.ingredients)) {
    needed.set(ri.ingredientId, (needed.get(ri.ingredientId) ?? 0) + ri.quantity * body.persons);
  }
  const shortages = [...needed]
    .filter(([id, qty]) => (stock.get(id) ?? 0) < qty)
    .map(([id, qty]) => `${UNITS.get(id).name}: nodig ${qty} ${UNITS.get(id).unit}, beschikbaar ${stock.get(id) ?? 0} ${UNITS.get(id).unit}`);
  if (shortages.length > 0) {
    return send(res, 409, apiError(409, 'INSUFFICIENT_STOCK', 'Onvoldoende voorraad voor deze bestelling.', shortages));
  }

  // 3. Leverslot (Feign → delivery-service)
  const slot = slots.find((s) => s.id === body.deliverySlotId);
  if (!slot) return send(res, 404, apiError(404, 'SLOT_NOT_FOUND', `Leverslot ${body.deliverySlotId} bestaat niet.`));
  if (slot.available === 0) {
    return send(res, 409, apiError(409, 'SLOT_FULL', 'Dit leverslot is volzet. Kies een ander moment.'));
  }

  // Bevestigd. In de echte backend gebeurt het reserveren en inplannen ASYNCHROON (order.confirmed);
  // de mock doet het meteen, zodat je het effect in de frontend ziet.
  for (const [id, qty] of needed) stock.set(id, stock.get(id) - qty);
  slot.available -= 1;

  const order = {
    id: orders.length + 1,
    customer: req.headers['x-user'] ?? 'onbekend',
    status: 'CONFIRMED',
    persons: body.persons,
    deliveryAddress: body.deliveryAddress.trim(),
    deliverySlot: { id: slot.id, date: slot.date, startTime: slot.startTime, endTime: slot.endTime },
    lines: chosen.map((r) => ({ recipeId: r.id, recipeName: r.name })),
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  res.setHeader('Location', `/api/orders/${order.id}`);
  return send(res, 201, order);
}

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    // Niet nodig via de proxy, wel als je de mock rechtstreeks aanspreekt.
    'Access-Control-Allow-Origin': 'http://localhost:4200',
    'Access-Control-Allow-Headers': 'Content-Type, X-User, X-Role',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Expose-Headers': 'Location',
  });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);

  const url = new URL(req.url, `http://${req.headers.host}`);
  console.log(`${req.method} ${url.pathname}${url.search}  user=${req.headers['x-user'] ?? '-'} role=${req.headers['x-role'] ?? '-'}`);

  // US1 — weekmenu (?week=2026-W49 optioneel)
  if (req.method === 'GET' && url.pathname === '/api/recipes') {
    const week = url.searchParams.get('week') ?? WEEK;
    if (!/^\d{4}-W\d{2}$/.test(week)) {
      return send(res, 400, apiError(400, 'INVALID_WEEK', 'Week moet de vorm 2026-W48 hebben.'));
    }
    return send(res, 200, recipes.filter((r) => r.week === week));
  }
  const match = url.pathname.match(/^\/api\/recipes\/(\d+)$/);
  if (req.method === 'GET' && match) {
    const recipe = recipes.find((r) => r.id === Number(match[1]));
    return recipe
      ? send(res, 200, recipe)
      : send(res, 404, apiError(404, 'RECIPE_NOT_FOUND', `Recept ${match[1]} bestaat niet.`));
  }

  // US2 — leverslots en bestellen
  if (req.method === 'GET' && url.pathname === '/api/delivery-slots') {
    return send(res, 200, slots);
  }
  if (req.method === 'POST' && url.pathname === '/api/orders') {
    return createOrder(req, res);
  }

  // US3 (alvast) — mijn bestellingen
  if (req.method === 'GET' && url.pathname === '/api/orders') {
    if (req.headers['x-role'] !== 'KLANT') {
      return send(res, 403, apiError(403, 'FORBIDDEN', 'Deze actie vereist rol KLANT.'));
    }
    const mine = orders.filter((o) => o.customer === req.headers['x-user']).reverse();
    return send(res, 200, mine);
  }

  send(res, 404, apiError(404, 'NOT_FOUND', `Onbekend pad: ${url.pathname}`));
});

server.listen(PORT, () => console.log(`Mock-backend draait op http://localhost:${PORT}/api (week ${WEEK})`));
