/* StayReview — default per-country fee configuration. Links, fees and rates are now managed in Admin → Countries (stored in the database and override this file).
   - Paste each country's Chariow checkout link into CHARIOW_LINKS (full https:// link).
   - A country whose link is empty keeps using the normal global checkout, so nothing breaks while links are missing.
   - DEFAULT left empty = keep the current global Chariow link (set in Admin → Settings).
   - usdRate = how many local units equal 1 USD, used only for the "≈ $" display. Update it when rates move. */
window.CHARIOW_LINKS = {
  UG: "https://miivclnv.mychariow.online/prd_fqviimfb",
  TZ: "https://miivclnv.mychariow.online/prd_zohxfn5f",
  KE: "https://uzaqeqhk.mychariow.shop/priority-onboarding",
  NG: "https://miivclnv.mychariow.online/prd_aoamadzx", RW: "https://miivclnv.mychariow.online/prd_obskqgp0", ZM: "https://miivclnv.mychariow.online/prd_fn1y030r", ZA: "https://miivclnv.mychariow.online/prd_d4e4jea8",
  GH: "https://miivclnv.mychariow.online/prd_3ywesr9j",
  BW: "https://miivclnv.mychariow.online/prd_ns1a0nwi",
  CM: "https://miivclnv.mychariow.online/prd_h6cf8e4e",
  XX: "https://miivclnv.mychariow.online/prd_3i2h1ka4",
  DEFAULT: ""
};
window.COUNTRY_CONFIG = {
  MW: { name: "Malawi",   currency: "MWK", fee: 10000,  usdRate: 1663, method: "agent" },   // Airtel Money, Moses Msiska (managed in Admin → Malawi desk)
  UG: { name: "Uganda",   currency: "UGX", fee: 15000, usdRate: 3650, method: "chariow" },
  TZ: { name: "Tanzania", currency: "TZS", fee: 9000,  usdRate: 2500, method: "chariow" },
  KE: { name: "Kenya",    currency: "KES", fee: 450,   usdRate: 129,  method: "chariow" },
  GH: { name: "Ghana",    currency: "GHS", fee: 50,    usdRate: 11,   method: "chariow" },
  NG: { name: "Nigeria", currency: "NGN", fee: 6500, usdRate: 1500, method: "chariow" },
  RW: { name: "Rwanda", currency: "RWF", fee: 6000, usdRate: 1450, method: "chariow" },
  ZM: { name: "Zambia", currency: "ZMW", fee: 100, usdRate: 27, method: "chariow" },
  ZA: { name: "South Africa", currency: "ZAR", fee: 80, usdRate: 18, method: "chariow" },
  CM: { name: "Cameroon", currency: "XAF", fee: 2800, usdRate: 600, method: "chariow" },
  BW: { name: "Botswana", currency: "BWP", fee: 80, usdRate: 13.5, method: "chariow" },
  XX: { name: "Other countries", currency: "USD", fee: 10, usdRate: 1, method: "chariow" }
};
