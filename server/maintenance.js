import { appConfig } from "./config.js";

// Mode maintenance : la boutique affiche une page blanche et n'accepte plus de commandes.
// Restent accessibles : l'admin, /api/health, le webhook Stripe et la confirmation des paiements deja lances.
const allowedPagePrefixes = ["/admin", "/commande/confirmation", "/assets/"];
const blockedApiPaths = ["/api/orders", "/api/customers/register", "/api/payments/stripe/checkout-session"];
const maintenanceMessage = "Le site est en maintenance. Les commandes reprendront très bientôt.";

const maintenancePage = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script>
      // Retour de paiement Stripe (ancienne URL en #/) : on laisse la commande se valider.
      if (location.hash.indexOf("#/commande/confirmation") === 0) location.replace(location.hash.slice(1));
    </script>
    <style>html { background: #fff; }</style>
  </head>
  <body></body>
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
