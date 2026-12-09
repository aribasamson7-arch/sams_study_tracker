/* =========================================================
   STUDY TRACKER · CLOUD BACKUP SERVER (Cloudflare Worker)
   ---------------------------------------------------------
   Keeps one encrypted copy of each student's tracker, so
   they can get their data back on a new or reset phone.

   The app encrypts everything ON THE PHONE with a key made
   from the student's password before sending it. This server
   only ever sees scrambled text: it can't read units, marks
   or anything else, and neither can anyone who looks at it.

   Each backup is saved in Workers KV like this:
     key:   a 64-letter id made from the username
     value: { authHash, blob, updated, prevBlob, prevUpdated }
   "auth" is a second secret made from the password. Only
   someone with the right password can read or replace a
   backup. The server keeps a hash of it, not the secret.
   "prevBlob" is an older copy (at least 6 hours older), in
   case the newest one was a mistake (e.g. "Reset everything").

   Setup: see SETUP-CLOUD-BACKUP.md in this folder.
   Needs a KV namespace bound as BACKUPS.
   ========================================================= */

const MAX_BLOB = 4 * 1024 * 1024;          // 4 MB is far more than a tracker needs
const PREV_AFTER = 6 * 60 * 60 * 1000;     // keep an older copy once the newest is 6 hours old
const HEX64 = /^[0-9a-f]{64}$/;

function cors(request, env) {
  // ALLOWED_ORIGIN (optional): your site, e.g. https://aribasamson7-arch.github.io
  const allowed = (env.ALLOWED_ORIGIN || "*").trim();
  const origin = request.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": allowed === "*" ? "*" : (origin === allowed ? origin : allowed),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function reply(request, env, status, body) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: Object.assign({ "Content-Type": "application/json" }, cors(request, env))
  });
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

// Compare two hashes without leaking how many letters matched
function sameHash(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(request, env) });
    const path = new URL(request.url).pathname.replace(/\/+$/, "");
    if (request.method === "GET" && (path === "" || path === "/backup")) {
      return reply(request, env, 200, { ok: true, service: "study-tracker-cloud-backup" });
    }
    if (request.method !== "POST") return reply(request, env, 405, { error: "method" });
    if (!env.BACKUPS) return reply(request, env, 500, { error: "The BACKUPS storage is not connected. See SETUP-CLOUD-BACKUP.md." });

    let body;
    try { body = await request.json(); } catch (error) { return reply(request, env, 400, { error: "bad json" }); }
    const id = String(body.id || "");
    const auth = String(body.auth || "");
    if (!HEX64.test(id) || !HEX64.test(auth)) return reply(request, env, 400, { error: "bad id" });

    const existing = await env.BACKUPS.get(id, "json");
    const authOk = existing ? sameHash(existing.authHash, await sha256Hex(auth)) : false;

    // --- Save (or replace) a backup ---
    if (path === "/backup/save") {
      const blob = String(body.blob || "");
      if (!blob || blob.length > MAX_BLOB) return reply(request, env, 413, { error: "too big" });
      if (existing && !authOk) return reply(request, env, 403, { error: "locked" });
      const newAuth = body.newAuth ? String(body.newAuth) : auth;   // a new password: re-lock with it
      if (!HEX64.test(newAuth)) return reply(request, env, 400, { error: "bad auth" });
      const now = Date.now();
      let prevBlob = existing ? existing.prevBlob || null : null;
      let prevUpdated = existing ? existing.prevUpdated || null : null;
      if (existing && existing.blob && now - existing.updated >= PREV_AFTER) {
        prevBlob = existing.blob;
        prevUpdated = existing.updated;
      }
      await env.BACKUPS.put(id, JSON.stringify({
        authHash: await sha256Hex(newAuth), blob: blob, updated: now, prevBlob: prevBlob, prevUpdated: prevUpdated
      }));
      return reply(request, env, 200, { ok: true, updated: now });
    }

    // --- Read a backup ---
    if (path === "/backup/load") {
      if (!existing) return reply(request, env, 404, { error: "none" });
      if (!authOk) return reply(request, env, 403, { error: "locked" });
      return reply(request, env, 200, {
        ok: true, blob: existing.blob, updated: existing.updated,
        prevBlob: existing.prevBlob || null, prevUpdated: existing.prevUpdated || null
      });
    }

    // --- Delete a backup (when an account is deleted) ---
    if (path === "/backup/delete") {
      if (!existing) return reply(request, env, 200, { ok: true });
      if (!authOk) return reply(request, env, 403, { error: "locked" });
      await env.BACKUPS.delete(id);
      return reply(request, env, 200, { ok: true });
    }

    return reply(request, env, 404, { error: "not found" });
  }
};
