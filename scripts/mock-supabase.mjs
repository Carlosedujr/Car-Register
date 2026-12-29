/**
 * Simulador mínimo do Supabase (Auth + PostgREST) para desenvolvimento e testes.
 *
 * NÃO é o banco real: os dados ficam em memória e são perdidos ao reiniciar.
 * Implementa apenas o que o Car Register usa:
 *   - Auth: GET/PUT /user, admin/users, POST /logout, POST /token (refresh)
 *   - REST: GET/POST/PATCH/DELETE /rest/v1/vehicles e /rest/v1/maintenances
 *     com filtros eq/in, order, return=representation e leitura de objeto único.
 *   - Regras equivalentes ao RLS (cada usuário só vê os próprios dados) e às
 *     constraints/trigger do script SQL.
 *
 * Uso: node scripts/mock-supabase.mjs   (porta 54321, ou MOCK_PORT)
 * Acesso inicial: demo@exemplo.com / demo12345.
 */
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.MOCK_PORT ?? 54321);
const HOST = process.env.MOCK_HOST ?? "127.0.0.1";
const SESSION_SECONDS = 3600;

/** @type {Map<string, {id: string, email: string}>} usuários por e-mail */
const users = new Map();
/** @type {Map<string, {id: string, email: string}>} usuários por id (sub do token) */
const usersById = new Map();
/** @type {Map<string, {sub: string, refreshToken: string}>} access token -> sessão */
const sessions = new Map();
/** @type {Map<string, object>} */
const vehicles = new Map();
/** @type {Map<string, object>} */
const maintenances = new Map();

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

function addUser(email, password) {
  const user = { id: randomUUID(), email, password };
  users.set(email, user);
  usersById.set(user.id, user);
  return user;
}
addUser("demo@exemplo.com", "demo12345");

function signToken(sub) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub, role: "authenticated", aud: "authenticated", iat: now, exp: now + SESSION_SECONDS })}.mock`;
}

function userJson(user) {
  const now = new Date().toISOString();
  return {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    banned_until: user.banned_until ?? undefined,
    email_confirmed_at: now,
    phone: "",
    confirmed_at: now,
    last_sign_in_at: now,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    identities: [
      {
        id: user.id,
        user_id: user.id,
        identity_data: { sub: user.id, email: user.email, email_verified: false, phone_verified: false },
        provider: "email",
        last_sign_in_at: now,
        created_at: now,
        updated_at: now,
      },
    ],
  };
}

function sessionJson(user) {
  const accessToken = signToken(user.id);
  const refreshToken = randomUUID();
  sessions.set(accessToken, { sub: user.id, refreshToken });
  return {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: SESSION_SECONDS,
    expires_at: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    refresh_token: refreshToken,
    user: userJson(user),
  };
}

function readToken(req) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = sessions.get(token);
  if (!session || !usersById.has(session.sub)) return null;
  return { sub: session.sub, refreshToken: session.refreshToken };
}

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function sqlError(res, code, status, message, hint) {
  json(res, status, { code, message, hint, details: null });
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/** Converte `?a=eq.1&b=in.(x,y)&order=c.desc` em predicado e ordenação. */
function parseQuery(url) {
  const filters = [];
  let order = [];
  for (const [key, value] of url.searchParams) {
    if (key === "order") {
      order = value.split(",").map((part) => {
        const [column, direction] = part.split(".");
        return { column, direction };
      });
    } else if (key === "select") {
      // ignora: as linhas sempre voltam completas
    } else {
      const dot = value.indexOf(".");
      const op = dot === -1 ? "eq" : value.slice(0, dot);
      const raw = dot === -1 ? value : value.slice(dot + 1);
      if (op === "eq") filters.push((row) => row[key] === raw);
      else if (op === "in") {
        const list = raw.replace(/^\(|\)$/g, "").split(",");
        filters.push((row) => list.includes(row[key]));
      }
    }
  }
  return { filters, order };
}

function sortRows(rows, order) {
  return [...rows].sort((a, b) => {
    for (const { column, direction } of order) {
      const av = a[column];
      const bv = b[column];
      if (av === bv) continue;
      const cmp = av > bv ? 1 : -1;
      return direction === "desc" ? -cmp : cmp;
    }
    return 0;
  });
}

function ownsVehicle(sub, vehicleId) {
  const vehicle = vehicles.get(vehicleId);
  return Boolean(vehicle && vehicle.user_id === sub);
}

/** Regras do banco: constraints + trigger de quilometragem. */
function validateMaintenance(res, sub, row) {
  if (!ownsVehicle(sub, row.vehicle_id)) {
    sqlError(res, "42501", 403, "new row violates row-level security policy for table \"maintenances\"");
    return false;
  }
  if (!(row.interval_months != null || row.interval_km != null)) {
    sqlError(res, "23514", 400, 'new row for relation "maintenances" violates check constraint "maintenances_interval_required"');
    return false;
  }
  if (!(row.km >= 0)) {
    sqlError(res, "23514", 400, 'new row for relation "maintenances" violates check constraint "maintenances_km_nonneg"');
    return false;
  }
  return true;
}

function syncVehicleKm(row) {
  const vehicle = vehicles.get(row.vehicle_id);
  if (vehicle && (vehicle.current_km == null || vehicle.current_km < row.km)) {
    vehicle.current_km = row.km;
    vehicle.updated_at = new Date().toISOString();
  }
}

async function handleRest(req, res, url, auth) {
  const table = url.pathname.replace("/rest/v1/", "");
  if (table !== "vehicles" && table !== "maintenances") return json(res, 404, { message: `relation "public.${table}" does not exist` });
  const store = table === "vehicles" ? vehicles : maintenances;
  const { filters, order } = parseQuery(url);
  const wantObject = (req.headers.accept ?? "").includes("application/vnd.pgrst.object+json");
  const representation = (req.headers.prefer ?? "").includes("return=representation");
  const now = new Date().toISOString();

  const visible = [...store.values()].filter((row) =>
    table === "vehicles" ? row.user_id === auth.sub : ownsVehicle(auth.sub, row.vehicle_id),
  );
  const matching = visible.filter((row) => filters.every((match) => match(row)));

  const respond = (rows, status = 200) => {
    if (!representation && (req.method === "POST" || req.method === "PATCH" || req.method === "DELETE")) {
      res.writeHead(status === 200 ? 201 : status);
      return res.end();
    }
    if (wantObject) {
      if (rows.length !== 1) {
        return json(res, 406, {
          code: "406",
          message: "JSON object requested, multiple (or no) rows returned",
          details: `The result must contain exactly one row. ${rows.length} rows were returned instead`,
        });
      }
      return json(res, status, rows[0]);
    }
    return json(res, status, rows);
  };

  if (req.method === "GET") return respond(sortRows(matching, order));

  if (req.method === "POST") {
    const body = await readBody(req);
    const input = Array.isArray(body) ? body : [body];
    const created = [];
    for (const item of input) {
      const row = { ...item, id: randomUUID(), created_at: now, updated_at: now };
      if (table === "vehicles") {
        if (row.user_id !== auth.sub) {
          return sqlError(res, "42501", 403, 'new row violates row-level security policy for table "vehicles"');
        }
      } else {
        if (!validateMaintenance(res, auth.sub, row)) return undefined;
        syncVehicleKm(row);
      }
      store.set(row.id, row);
      created.push(row);
    }
    return respond(created, 201);
  }

  if (req.method === "PATCH") {
    const body = await readBody(req);
    const updated = [];
    for (const row of matching) {
      Object.assign(row, body, { updated_at: now });
      if (table === "maintenances") {
        if (!validateMaintenance(res, auth.sub, row)) return undefined;
        syncVehicleKm(row);
      }
      updated.push(row);
    }
    return respond(updated);
  }

  if (req.method === "DELETE") {
    const removed = [];
    for (const row of matching) {
      store.delete(row.id);
      removed.push(row);
      if (table === "vehicles") {
        for (const [id, maintenance] of maintenances) {
          if (maintenance.vehicle_id === row.id) maintenances.delete(id);
        }
      }
    }
    return respond(removed);
  }

  return json(res, 405, { message: "Method Not Allowed" });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info, prefer, accept, x-supabase-client-platform, x-supabase-client-version, x-supabase-client-runtime");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  const path = url.pathname;
  console.log(`${req.method} ${path}${url.search}`);

  try {
    if (path.startsWith("/auth/v1/admin/users")) {
      if (req.headers.authorization !== "Bearer local-service") return json(res, 403, { msg: "not admin" });
      const id = path.split("/")[5];
      if (req.method === "GET") return json(res, 200, { users: [...users.values()].map(userJson) });
      const body = await readBody(req);
      if (req.method === "POST") {
        if (users.has(body.email)) return json(res, 422, { error_code: "email_exists", msg: "exists" });
        return json(res, 200, userJson(addUser(body.email, body.password)));
      }
      const user = usersById.get(id);
      if (!user) return json(res, 404, { msg: "not found" });
      if (body.password) user.password = body.password;
      if (body.ban_duration) user.banned_until = body.ban_duration === "none" ? null : "2126-01-01T00:00:00Z";
      return json(res, 200, userJson(user));
    }

    const auth = readToken(req);
    if (path === "/auth/v1/user" && req.method === "PUT") {
      if (!auth) return json(res, 401, { msg: "no session" });
      const user = usersById.get(auth.sub);
      user.password = (await readBody(req)).password;
      return json(res, 200, userJson(user));
    }
    if (path === "/auth/v1/user" && req.method === "GET") {
      if (!auth) return json(res, 401, { message: "invalid claim: missing sub claim", error_code: "bad_jwt" });
      return json(res, 200, userJson(usersById.get(auth.sub)));
    }

    if (path === "/auth/v1/logout" && req.method === "POST") {
      const header = req.headers.authorization ?? "";
      sessions.delete(header.slice(7));
      res.writeHead(204);
      return res.end();
    }

    if (path === "/auth/v1/token" && req.method === "POST") {
      const body = await readBody(req);
      if (url.searchParams.get("grant_type") === "password") {
        const user = users.get(String(body.email ?? "").toLowerCase());
        if (!user || user.password !== body.password) return json(res, 400, { error_code: "invalid_credentials", msg: "Invalid login credentials" });
        if (user.banned_until) return json(res, 400, { error_code: "user_banned", msg: "User is banned" });
        return json(res, 200, sessionJson(user));
      }
      const existing = [...sessions.values()].find((session) => session.refreshToken === body.refresh_token);
      if (!existing || usersById.get(existing.sub).banned_until) return json(res, 400, { error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" });
      return json(res, 200, sessionJson(usersById.get(existing.sub)));
    }

    if (path === "/auth/v1/settings" && req.method === "GET") {
      return json(res, 200, { external: { email: true }, disable_signup: false, mailer_autoconfirm: true, sms_provider: "", external_anonymous_users_enabled: false });
    }

    if (path.startsWith("/rest/v1/")) {
      if (!auth) return json(res, 401, { message: "No API key found in request", code: "PGRST0001" });
      return await handleRest(req, res, url, auth);
    }

    return json(res, 404, { message: `Rota não implementada no simulador: ${req.method} ${path}` });
  } catch (error) {
    console.error(error);
    return json(res, 500, { message: String(error) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Simulador Supabase em http://${HOST}:${PORT} · demo@exemplo.com / demo12345`);
});
