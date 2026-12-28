import { appConfig } from "./config.js";

// Mode maintenance : la boutique affiche une page d'attente et n'accepte plus de commandes.
// Restent accessibles : l'admin, /api/health, le webhook Stripe et la confirmation des paiements deja lances.
const allowedPagePrefixes = ["/admin", "/commande/confirmation", "/assets/"];
const blockedApiPaths = ["/api/orders", "/api/customers/register", "/api/payments/stripe/checkout-session"];
const maintenanceMessage = "Le site est en maintenance. Les commandes reprendront très bientôt.";

const maintenancePage = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Site en maintenance | La Belle Bûche</title>
    <script>
      // Retour de paiement Stripe (ancienne URL en #/) : on laisse la commande se valider.
      if (location.hash.indexOf("#/commande/confirmation") === 0) location.replace(location.hash.slice(1));
    </script>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #F7F1E6; color: #2C241D; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
      main { max-width: 520px; padding: 32px 24px; text-align: center; }
      p { margin: 0 0 14px; font-size: 17px; line-height: 1.6; color: #4E5647; }
      .brand { font-weight: 700; color: #5B321D; }
      h1 { margin: 0 0 18px; font-size: 32px; line-height: 1.15; }
    </style>
  </head>
  <body>
    <main>
      <p class="brand">La Belle Bûche</p>
      <h1>Site en maintenance</h1>
      <p>Notre boutique est momentanément indisponible. Nous revenons très bientôt.</p>
      <p>Une question ? Appelez-nous au <a href="tel:0630460935" style="color:#5B321D;font-weight:700">06 30 46 09 35</a>.</p>
    </main>
  </body>
</html>
`;

export function maintenanceGuard(req, res, next) {
  if (!appConfig.maintenanceMode) return next();

  const requestPath = req.path.toLowerCase().replace(/(.)\/+$/, "$1");
  if (requestPath.startsWith("/api/")) {
    if (!blockedApiPaths.includes(requestPath)) return next();
    return res.status(503).set("Retry-After", "3600").json({ message: maintenanceMessage });
  }

  if (requestPath === "/robots.txt" || allowedPagePrefixes.some((prefix) => requestPath.startsWith(prefix))) {
    return next();
  }

  return res.status(503).set({ "Retry-After": "3600", "Cache-Control": "no-store" }).type("html").send(maintenancePage);
}
