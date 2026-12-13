/* StayReview — default per-country fee configuration. Links, fees and rates are now managed in Admin → Countries (stored in the database and override this file).
   - Paste each country's Chariow checkout link into CHARIOW_LINKS (full https:// link).
   - A country whose link is empty keeps using the normal global checkout, so nothing breaks while links are missing.
   - DEFAULT left empty = keep the current global Chariow link (set in Admin → Settings).
   - usdRate = how many local units equal 1 USD, used only for the "≈ $" display. Update it when rates move. */
window.CHARIOW_LINKS = {
  UG: "https://miivclnv.mychariow.online/prd_fqviimfb",
  TZ: "https://miivclnv.mychariow.online/prd_zohxfn5f",
  KE: "https://uzaqeqhk.mychariow.shop",
  GH: "https://miivclnv.mychariow.online/prd_3ywesr9j",
  DEFAULT: ""
};
window.COUNTRY_CONFIG = {
  MW: { name: "Malawi",   currency: "MWK", fee: 10000,  usdRate: 1663, method: "agent" },   // Airtel Money, Moses Msiska (managed in Admin → Malawi desk)
  UG: { name: "Uganda",   currency: "UGX", fee: 15000, usdRate: 3650, method: "chariow" },
  TZ: { name: "Tanzania", currency: "TZS", fee: 9000,  usdRate: 2500, method: "chariow" },
  KE: { name: "Kenya",    currency: "KES", fee: 450,   usdRate: 129,  method: "chariow" },
  GH: { name: "Ghana",    currency: "GHS", fee: 50,    usdRate: 11,   method: "chariow" },
  DEFAULT: { name: "Global", currency: "USD", fee: 1, usdRate: 1, method: "chariow" }
};
