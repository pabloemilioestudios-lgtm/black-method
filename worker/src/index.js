const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;

    try {
      if (path === "/api/health" && method === "GET") {
        return json({ ok: true, service: "black-method-api" });
      }

      if (path === "/api/auth/register" && method === "POST") {
        const body = await request.json();
        const username = (body.username || "").trim().toLowerCase();
        const passwordHash = (body.passwordHash || "").trim().toLowerCase();
        if (!username || passwordHash.length !== 64) return json({ ok: false, error: "Datos inválidos" }, 400);

        const exists = await env.DB.prepare("SELECT username FROM users WHERE username = ?").bind(username).first();
        if (exists) return json({ ok: false, error: "El usuario ya existe" }, 409);

        const now = new Date().toISOString();
        await env.DB.prepare(
          "INSERT INTO users (username, password_hash, profile_json, data_json, updated_at) VALUES (?, ?, ?, ?, ?)"
        ).bind(username, passwordHash, JSON.stringify(body.profile || {}), JSON.stringify(body.data || {}), now).run();

        return json({ ok: true, username }, 201);
      }

      if (path === "/api/auth/login" && method === "POST") {
        const body = await request.json();
        const username = (body.username || "").trim().toLowerCase();
        const passwordHash = (body.passwordHash || "").trim().toLowerCase();
        const row = await env.DB.prepare("SELECT * FROM users WHERE username = ?").bind(username).first();
        if (!row) return json({ ok: false, error: "Usuario no encontrado" }, 404);
        if (row.password_hash !== passwordHash) return json({ ok: false, error: "Contraseña incorrecta" }, 401);

        return json({
          ok: true,
          username: row.username,
          profile: JSON.parse(row.profile_json),
          data: JSON.parse(row.data_json)
        });
      }

      if (path === "/api/sync" && method === "PUT") {
        const body = await request.json();
        const username = (body.username || "").trim().toLowerCase();
        const passwordHash = (body.passwordHash || "").trim().toLowerCase();
        const row = await env.DB.prepare("SELECT password_hash FROM users WHERE username = ?").bind(username).first();
        if (!row || row.password_hash !== passwordHash) return json({ ok: false, error: "No autorizado" }, 401);

        const now = new Date().toISOString();
        await env.DB.prepare(
          "UPDATE users SET profile_json = ?, data_json = ?, updated_at = ? WHERE username = ?"
        ).bind(JSON.stringify(body.profile || {}), JSON.stringify(body.data || {}), now, username).run();

        return json({ ok: true, updatedAt: now });
      }

      if (path === "/api/account" && method === "DELETE") {
        const body = await request.json();
        const username = (body.username || "").trim().toLowerCase();
        const passwordHash = (body.passwordHash || "").trim().toLowerCase();
        const row = await env.DB.prepare("SELECT password_hash FROM users WHERE username = ?").bind(username).first();
        if (!row || row.password_hash !== passwordHash) return json({ ok: false, error: "No autorizado" }, 401);

        await env.DB.prepare("DELETE FROM users WHERE username = ?").bind(username).run();
        return json({ ok: true });
      }

      return json({ ok: false, error: "Ruta no encontrada" }, 404);
    } catch (err) {
      return json({ ok: false, error: err.message || "Error interno" }, 500);
    }
  }
};
