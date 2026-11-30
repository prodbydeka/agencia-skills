// Google Identity Services sign-in. The server verifies the ID token and checks the allow-list.
(async () => {
  const msg = document.getElementById("msg");
  const cfg = await fetch("/auth/config").then((r) => r.json());
  if (!cfg.enabled) { location.href = "/"; return; }
  const me = await fetch("/auth/me").then((r) => r.json());
  if (me.user) { location.href = "/"; return; }

  async function onCredential({ credential }) {
    msg.textContent = "";
    const r = await fetch("/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
    const body = await r.json();
    if (r.ok) location.href = "/";
    else msg.textContent = body.error || "No se pudo entrar.";
  }
  const start = () => {
    google.accounts.id.initialize({ client_id: cfg.clientId, callback: onCredential, ux_mode: "popup" });
    google.accounts.id.renderButton(document.getElementById("gbtn"), { theme: "filled_black", size: "large", shape: "pill", text: "signin_with", locale: "es", width: 300 });
  };
  if (window.google?.accounts?.id) start();
  else window.addEventListener("load", () => (window.google?.accounts?.id ? start() : (msg.textContent = "No pude cargar el login de Google. Revisa tu conexión.")));
})();
