const origins = new Set([
  "https://agenda-felicio.vercel.app",
  "http://localhost:3000",
]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const headers = {
    "Access-Control-Allow-Origin": origins.has(origin) ? origin : "",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const out = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });
  if (!origins.has(origin)) return out({ error: "Acesso negado." }, 403);
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (req.method !== "POST")
    return out({ error: "Método não permitido." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  const authorization = req.headers.get("authorization") || "";
  if (!url || !secret || !key || !authorization.startsWith("Bearer ")) {
    return out({ error: "Acesso negado." }, 401);
  }
  const call = (path: string, method: string, admin: boolean, body?: unknown) =>
    fetch(url + path, {
      method,
      headers: {
        apikey: admin ? secret : key,
        Authorization: admin ? "Bearer " + secret : authorization,
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  try {
    const user = await call("/auth/v1/user", "GET", false);
    if (!user.ok) return out({ error: "Sessão inválida." }, 401);
    const actor = (await user.json()).id;
    const role = await call(
      "/rest/v1/rpc/staff_session_role",
      "POST",
      false,
      {},
    );
    if (!role.ok || (await role.json()) !== "director")
      return out({ error: "Acesso restrito à direção titular." }, 403);

    const body = await req.json().catch(() => null);
    if (
      !body ||
      typeof body.id !== "string" ||
      !uuid.test(body.id) ||
      !["reset_password", "deactivate"].includes(body.action) ||
      body.id === actor
    ) {
      return out({ error: "Conta ou ação inválida." }, 400);
    }

    const profiles = await call(
      "/rest/v1/staff_profiles?select=name,role,active&id=eq." + body.id,
      "GET",
      false,
    );
    if (!profiles.ok)
      return out({ error: "Não foi possível consultar a conta." }, 502);
    const [profile] = await profiles.json();
    if (
      !profile?.active ||
      !["deputy", "teacher", "librarian"].includes(profile.role)
    ) {
      return out({ error: "Esta conta não pode ser alterada." }, 403);
    }

    // Decode only after Auth and PostgREST have both authenticated the same token.
    const claim = authorization
      .split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const session = JSON.parse(atob(claim)).session_id;
    if (typeof session !== "string" || !uuid.test(session))
      return out({ error: "Sessão inválida." }, 401);
    const password =
      body.action === "reset_password"
        ? "AF!" +
          Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
            n.toString(16).padStart(2, "0"),
          ).join("") +
          "a9"
        : null;
    const operation = {
      actor,
      session,
      action: body.action,
      nonce: crypto.randomUUID(),
    };
    const ready = await call(
      "/rest/v1/rpc/staff_management_ready",
      "POST",
      true,
      {},
    );
    if (!ready.ok || (await ready.json()) !== true)
      return out(
        { error: "Gestão de contas temporariamente indisponível." },
        503,
      );
    const changed = await call("/auth/v1/admin/users/" + body.id, "PUT", true, {
      app_metadata: { agenda_staff_operation: operation },
      ...(password ? { password } : { ban_duration: "876000h" }),
    });
    if (!changed.ok)
      return out(
        {
          error:
            "Não foi possível alterar a conta. Atualize a lista antes de tentar novamente.",
        },
        409,
      );

    // A missing migration must never look like a successful account operation.
    const check = await call(
      "/rest/v1/staff_profiles?select=active,must_change_password&id=eq." +
        body.id,
      "GET",
      true,
    );
    const [state] = check.ok ? await check.json() : [];
    if (
      !state ||
      (password ? !state.active || !state.must_change_password : state.active)
    ) {
      return out(
        { error: "Não foi possível confirmar a alteração. Procure o suporte." },
        502,
      );
    }
    return out(
      password ? { name: profile.name, key: password } : { name: profile.name },
    );
  } catch {
    return out(
      { error: "Não foi possível confirmar a alteração da conta." },
      500,
    );
  }
});
