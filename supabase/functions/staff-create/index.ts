Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const allowed = [
    "https://agenda-felicio.vercel.app",
    "http://localhost:3000",
  ];
  const headers = {
    "Access-Control-Allow-Origin": allowed.includes(origin)
      ? origin
      : "https://agenda-felicio.vercel.app",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const out = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (req.method !== "POST" || !allowed.includes(origin))
    return out({ error: "Acesso negado" }, 403);
  const url = Deno.env.get("SUPABASE_URL"),
    secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
    key = Deno.env.get("SUPABASE_ANON_KEY"),
    auth = req.headers.get("authorization");
  if (!url || !secret || !key || !auth?.startsWith("Bearer "))
    return out({ error: "Acesso negado" }, 401);
  const call = (path: string, method: string, priv: boolean, body?: unknown) =>
    fetch(url + path, {
      method,
      headers: {
        apikey: priv ? secret : key,
        Authorization: priv ? "Bearer " + secret : auth,
        "Content-Type": "application/json",
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  try {
    const u = await call("/auth/v1/user", "GET", false);
    if (!u.ok) return out({ error: "Acesso negado" }, 401);
    const actor = await u.json();
    const rr = await call("/rest/v1/rpc/staff_session_role", "POST", false, {});
    if (!rr.ok) return out({ error: "Acesso negado" }, 403);
    const role = await rr.json();
    if (!["director", "deputy"].includes(role))
      return out({ error: "Acesso negado" }, 403);
    const body = await req.json();
    const name =
      typeof body.name === "string"
        ? body.name.normalize("NFKC").trim().replace(/\s+/g, " ")
        : "";
    const target = body.role;
    if (
      !name ||
      name.length > 160 ||
      !["director", "deputy", "teacher", "librarian"].includes(target) ||
      (role !== "director" && ["director", "deputy"].includes(target))
    )
      return out({ error: "Dados inválidos ou perfil não autorizado" }, 400);
    const normalized = name.toLocaleLowerCase("pt-BR");
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(normalized),
        ),
      ),
    )
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("");
    const email = hash.slice(0, 48) + "@accounts.agenda-felicio.invalid";
    const password =
      "AF!" +
      Array.from(crypto.getRandomValues(new Uint8Array(24)))
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("") +
      "a9";
    const created = await call("/auth/v1/admin/users", "POST", true, {
      email,
      password,
      email_confirm: true,
    });
    if (!created.ok)
      return out(
        {
          error:
            "Não foi possível criar a conta. Verifique se o nome já está cadastrado.",
        },
        409,
      );
    const user = await created.json();
    const result = await call(
      "/rest/v1/rpc/register_staff_profile",
      "POST",
      true,
      { p_actor: actor.id, p_id: user.id, p_name: name, p_role: target },
    );
    if (!result.ok) {
      await call(
        "/auth/v1/admin/users/" + encodeURIComponent(user.id),
        "DELETE",
        true,
      );
      return out({ error: "Não foi possível vincular o perfil" }, 500);
    }
    return out({ name, key: password });
  } catch {
    return out({ error: "Falha ao processar cadastro" }, 500);
  }
});
