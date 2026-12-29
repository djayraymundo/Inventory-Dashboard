// A throwaway stand-in for Supabase: the real schema.sql and seed.sql in an in-memory Postgres,
// behind the few API routes the app calls. Everything is gone when it stops.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { USERS } from "./users.mjs";

const read = (file) => readFileSync(new URL(`../../supabase/${file}`, import.meta.url), "utf8");
const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(), email text unique, password text,
    raw_user_meta_data jsonb default '{}', created_at timestamptz default now()
  );
  create function auth.jwt() returns jsonb language sql stable
    as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);
await db.exec(read("schema.sql"));
await db.exec(read("seed.sql"));

const addUser = (email, password, meta) =>
  db.query("insert into auth.users (email, password, raw_user_meta_data) values ($1, $2, $3) returning *", [email, password, meta]);
for (const user of [USERS.admin, USERS.staff]) await addUser(user.email, user.password, { full_name: user.name });
// Still December 31 in California.
await db.query("update auth.users set created_at = '2026-01-01T02:00:00Z'");

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);
const toUser = ({ id, email, raw_user_meta_data, created_at }) => ({
  id, email, created_at, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: raw_user_meta_data,
});
const toSession = (user) => ({
  access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, email: user.email, exp: now() + 3600 })}.test`,
  refresh_token: `refresh-${user.id}`,
  token_type: "bearer",
  expires_in: 3600,
  expires_at: now() + 3600,
  user: toUser(user),
});

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    Object.assign(this, { status, code });
  }
}

// Runs a query the way Supabase does: as the caller's database role, so grants and row level security apply.
async function queryAs(caller, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [caller.claims ? JSON.stringify(caller.claims) : ""]);
    await tx.exec(`set local role ${caller.role}`);
    const values = params.map((p) => (p === null ? null : typeof p === "object" ? JSON.stringify(p) : String(p)));
    return JSON.parse((await tx.query(`with x as (${sql}) select coalesce(json_agg(x), '[]')::text as json from x`, values)).rows[0].json);
  });
}

async function handle(method, url, headers, body) {
  const path = url.pathname;
  const token = headers.authorization?.replace("Bearer ", "") ?? "";
  const claims = token.split(".").length === 3 ? JSON.parse(Buffer.from(token.split(".")[1], "base64url")) : null;
  const signedIn = claims?.exp > now();
  const caller =
    token === "test-service-key"
      ? { role: "service_role" }
      : signedIn
        ? { role: "authenticated", claims }
        : { role: "anon" };
  const findUser = async (column, value) =>
    (await db.query(`select * from auth.users where ${column} = $1`, [value])).rows[0];

  if (path === "/ready") return "ready";

  if (path === "/auth/v1/token") {
    if (url.searchParams.get("grant_type") === "refresh_token") {
      return toSession(await findUser("id", body.refresh_token.replace("refresh-", "")));
    }
    const user = await findUser("email", body.email);
    if (user?.password !== body.password) throw new ApiError(400, "invalid_credentials", "Invalid login credentials");
    return toSession(user);
  }
  if (path === "/auth/v1/user") {
    if (!signedIn) throw new ApiError(401, "bad_jwt", "Invalid or expired token");
    return toUser(await findUser("id", claims.sub));
  }
  if (path === "/auth/v1/logout") return {};
  if (path === "/auth/v1/admin/users" && caller.role === "service_role") {
    if (method === "GET") return { users: (await db.query("select * from auth.users")).rows.map(toUser) };
    if (await findUser("email", body.email)) throw new ApiError(422, "email_exists", "Email already registered");
    return toUser((await addUser(body.email, body.password, body.user_metadata)).rows[0]);
  }

  const id = url.searchParams.get("id")?.replace(/^eq\./, "");
  if (path === "/rest/v1/profiles") {
    if (method === "GET") {
      return queryAs(caller, `select * from public.profiles ${id ? "where id = $1" : ""}`, id ? [id] : []);
    }
    // PATCH from Settings, or the upsert after creating an account.
    const { id: bodyId, ...values } = body;
    const set = Object.keys(values).map((name, i) => `${name.replace(/\W/g, "")} = $${i + 2}`);
    return queryAs(caller, `update public.profiles set ${set} where id = $1 returning *`, [id ?? bodyId, ...Object.values(values)]);
  }
  if (path === "/rest/v1/inventory_items" && method === "GET") {
    const ids = id?.match(/^in\.\((.*)\)$/)?.[1].split(",");
    return queryAs(
      caller,
      `select i.*, (select coalesce(json_agg(h), '[]') from public.item_history h where h.item_id = i.id) as item_history
       from public.inventory_items i ${ids ? `where i.id in (${ids.map((_, n) => `$${n + 1}`)})` : ""}
       order by i.created_at desc, i.item_number desc`,
      ids
    );
  }
  if (path === "/rest/v1/item_history" && method === "POST") {
    return queryAs(
      caller,
      "insert into public.item_history (item_id, type, description) values ($1, $2, $3) returning *",
      [body.item_id, body.type, body.description]
    );
  }
  if (path.startsWith("/rest/v1/rpc/")) {
    const names = Object.keys(body).map((name, i) => `${name.replace(/\W/g, "")} => $${i + 1}`);
    return queryAs(caller, `select * from public.${path.split("/").pop().replace(/\W/g, "")}(${names})`, Object.values(body));
  }
  throw new ApiError(404, "not_found", `The test server has no ${method} ${path}`);
}

createServer(async (request, response) => {
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": request.headers["access-control-request-headers"] ?? "*",
    "access-control-allow-methods": "*",
    "content-type": "application/json",
  };
  if (request.method === "OPTIONS") return response.writeHead(200, cors).end();
  try {
    let text = "";
    for await (const chunk of request) text += chunk;
    let result = await handle(request.method, new URL(request.url, "http://x"), request.headers, text ? JSON.parse(text) : {});
    if (request.headers.accept?.includes("vnd.pgrst.object")) result = result[0];
    response.writeHead(200, cors).end(JSON.stringify(result));
  } catch (error) {
    response
      .writeHead(error.status ?? 400, cors)
      .end(JSON.stringify({ code: error.code, error_code: error.code, message: error.message }));
  }
}).listen(55480, "127.0.0.1");
