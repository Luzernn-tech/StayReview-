/* StayReview briefs (the opportunity queue). Shared by index.html and dashboard.html.
   BACKEND: this list moves to the database; the admin panel adds, edits and orders it.

   HOW OPPORTUNITIES ARE SIZED AND ROTATED
   - Reward is between $1 and $6 USD per approved report.
   - Slots follow a fixed budget per brief: slots = floor(budget / reward), kept between 4 and 24.
     Higher-reward briefs have fewer slots, so no brief pays out much more than the budget in total.
   - The homepage shows up to activeCount briefs at a time, taken in queue order.
     When every slot of a brief is taken it leaves the page and the next brief in the queue takes its place.
   - Reviewers have levels that set how many reservations they can hold at once and the highest reward they
     can reserve. A rolling 24-hour limit applies to everyone. The server must enforce all of this. */
(function () {
  "use strict";
  const RULES = {
    budget: 24,
    activeCount: 13,
    dailyLimit: 5,
    minSlots: 4, maxSlots: 24,
    levels: [
      { level: 1, name: "Starter", minApproved: 0, maxOpen: 2, maxReward: 4 },
      { level: 2, name: "Trusted", minApproved: 3, maxOpen: 3, maxReward: 5 },
      { level: 3, name: "Senior", minApproved: 8, maxOpen: 4, maxReward: 6 }
    ],
    slotsFor(reward) { return Math.max(this.minSlots, Math.min(this.maxSlots, Math.floor(this.budget / reward))); }
  };
  const QUEUE = 
[
  {
    "id": 0,
    "code": "SR-101",
    "title": "Grand Lobby & Marble Atrium Interior Audit",
    "category": "interiors",
    "categoryLabel": "Luxury Interiors",
    "mode": "On-Site / Local Visit",
    "reward": 4,
    "image": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=85",
    "summary": "Evaluate spatial arrival flow, natural daylighting, marble finish maintenance, and concierge desk visibility inside an upscale hotel atrium.",
    "deliverable": "A 12-point architectural arrival scorecard with acoustic observations and spatial comfort ratings.",
    "requirements": [
      "Assess entry threshold lighting, scent balance, and seating acoustics.",
      "Inspect marble, timber, and upholstery condition across lounge zones.",
      "Time concierge acknowledgment and check-in queue transparency.",
      "Submit structured photographic notes and arrival rubric."
    ]
  },
  {
    "id": 1,
    "code": "SR-102",
    "title": "Penthouse Suite & Custom Furnishings Review",
    "category": "interiors",
    "categoryLabel": "Luxury Interiors",
    "mode": "Remote Portfolio Audit",
    "reward": 3,
    "image": "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=85",
    "summary": "Examine high-resolution suite walkthroughs, bespoke millwork photography, bedding specifications, and room layout clarity for flagship suites.",
    "deliverable": "Suite presentation audit comparing floorplan accuracy against published photography.",
    "requirements": [
      "Verify consistency between suite square footage claims and visual layout.",
      "Evaluate tactile material descriptions (linens, stone bath fixtures, lighting controls).",
      "Flag missing blackout, workspace, or climate-control specifications.",
      "Deliver a concise editorial improvement brief."
    ]
  },
  {
    "id": 2,
    "code": "SR-103",
    "title": "Boutique Guest Arrival & Concierge Experience",
    "category": "experience",
    "categoryLabel": "Guest Experience",
    "mode": "On-Site / Local Visit",
    "reward": 5,
    "image": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=85",
    "summary": "Prepare a first-hand hospitality evaluation covering pre-arrival communication, bell desk warmth, local recommendations, and departure smoothness.",
    "deliverable": "End-to-end guest journey dossier with timestamped service touchpoints.",
    "requirements": [
      "Evaluate pre-arrival digital welcome message clarity and personalization.",
      "Assess staff attentiveness, discretion, and local dining knowledge.",
      "Document room readiness and welcome amenity presentation.",
      "Complete all 5 sections of the Guest Sentiment Index."
    ]
  },
  {
    "id": 3,
    "code": "SR-104",
    "title": "Fine Dining Room & Tasting Lounge Ambience",
    "category": "culinary",
    "categoryLabel": "Culinary & Lounges",
    "mode": "On-Site / Evening Slot",
    "reward": 6,
    "image": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=85",
    "summary": "Assess table spacing, evening candle/pendant illumination, glassware polish, menu legibility, and sommelier pacing at a signature hotel restaurant.",
    "deliverable": "Hospitality dining atmosphere & service cadence report.",
    "requirements": [
      "Measure table privacy, acoustic comfort, and seating ergonomics.",
      "Evaluate menu typography, dietary transparency, and beverage pairing clarity.",
      "Record greeting-to-first-pour response times.",
      "Provide balanced commentary on atmosphere and service warmth."
    ]
  },
  {
    "id": 4,
    "code": "SR-105",
    "title": "Thermal Spa, Hammam & Sanctuary Facilities",
    "category": "wellness",
    "categoryLabel": "Wellness & Spa",
    "mode": "On-Site / Remote Hybrid",
    "reward": 4.5,
    "image": "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=85",
    "summary": "Review hydrotherapy circuit presentation, relaxation lounge tranquility, changing suite amenities, and wellness treatment menu clarity.",
    "deliverable": "Wellness sanctuary checklist and tranquility standards assessment.",
    "requirements": [
      "Inspect relaxation suite lighting, herbal refreshment availability, and acoustic isolation.",
      "Verify locker room hygiene standards, robe quality, and vanity amenities.",
      "Assess clarity of contraindications and booking lead-time instructions.",
      "Submit structured wellness evaluation form."
    ]
  },
  {
    "id": 5,
    "code": "SR-106",
    "title": "Infinity Pool Deck & Cabana Service Audit",
    "category": "wellness",
    "categoryLabel": "Wellness & Spa",
    "mode": "On-Site / Daytime Slot",
    "reward": 3.5,
    "image": "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=85",
    "summary": "Evaluate sun-lounger spacing, towel service attentiveness, poolside refreshment ordering, and deck surface upkeep at a resort pool terrace.",
    "deliverable": "Resort leisure & poolside hospitality report.",
    "requirements": [
      "Assess lounger comfort, shade availability, and towel replenishment speed.",
      "Evaluate poolside call-button or QR ordering responsiveness.",
      "Check deck cleanliness and safety signage visibility.",
      "Complete structured leisure experience rubric."
    ]
  },
  {
    "id": 6,
    "code": "SR-107",
    "title": "Heritage Architectural Facade & Courtyard Study",
    "category": "interiors",
    "categoryLabel": "Luxury Interiors",
    "mode": "Remote Portfolio Audit",
    "reward": 2,
    "image": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&q=85",
    "summary": "Analyze how a restored heritage property communicates its architectural provenance, courtyard landscaping, and historic design details to prospective guests.",
    "deliverable": "Editorial storytelling & visual presentation critique.",
    "requirements": [
      "Review heritage narrative accuracy across property overview pages.",
      "Assess courtyard and exterior architectural photography resolution.",
      "Identify opportunities to highlight bespoke craftsmanship.",
      "Submit written architectural critique."
    ]
  },
  {
    "id": 7,
    "code": "SR-108",
    "title": "Executive Club Lounge & Library Bar Review",
    "category": "culinary",
    "categoryLabel": "Culinary & Lounges",
    "mode": "On-Site / Local Visit",
    "reward": 4,
    "image": "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=85",
    "summary": "Inspect private club lounge seating zones, work-friendly power access, afternoon refreshment presentation, and discreet host service.",
    "deliverable": "Executive lounge ergonomics & hospitality brief.",
    "requirements": [
      "Evaluate quiet-zone separation for business travelers vs. social seating.",
      "Check presentation and replenishment of artisanal snacks and espresso service.",
      "Verify Wi-Fi speed and discreet outlet accessibility.",
      "Submit structured club lounge report."
    ]
  },
  {
    "id": 8,
    "code": "SR-109",
    "title": "Luxury Suite Booking & Rate Transparency Audit",
    "category": "digital",
    "categoryLabel": "Digital & Research",
    "mode": "Remote Digital Audit",
    "reward": 1.5,
    "image": "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=85",
    "summary": "Test the end-to-end digital reservation journey on desktop and mobile—checking room tier comparisons, tax clarity, and flexible cancellation visibility.",
    "deliverable": "UX friction log & booking transparency scorecard (no purchase required).",
    "requirements": [
      "Walk through date selection, room upgrade prompts, and rate breakdown.",
      "Verify whether resort fees and taxes appear upfront before checkout.",
      "Test mobile viewport responsiveness across 3 room categories.",
      "Submit annotated UX findings."
    ]
  },
  {
    "id": 9,
    "code": "SR-110",
    "title": "Bathroom Spa Fixtures & Vanity Amenities Audit",
    "category": "interiors",
    "categoryLabel": "Luxury Interiors",
    "mode": "Remote Portfolio Audit",
    "reward": 1.5,
    "image": "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=85",
    "summary": "Evaluate marble bath layouts, soaking tub visibility, lighting vanity quality, and eco-refillable apothecary details across deluxe room listings.",
    "deliverable": "In-room bath & wellness amenity verification sheet.",
    "requirements": [
      "Check visual representation of walk-in rain showers vs. freestanding tubs.",
      "Verify disclosure of haircare, robe, and vanity mirror specifications.",
      "Flag discrepancies between deluxe and premier room bath descriptions.",
      "Complete structured interior checklist."
    ]
  },
  {
    "id": 10,
    "code": "SR-111",
    "title": "Pre-Arrival Concierge & Multi-Channel Response Test",
    "category": "experience",
    "categoryLabel": "Guest Experience",
    "mode": "Remote Digital Audit",
    "reward": 1,
    "image": "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1000&q=85",
    "summary": "Assess published guest inquiry channels, airport transfer guidance, dietary request clarity, and FAQ completeness for international travelers.",
    "deliverable": "Guest communication clarity & response benchmark report.",
    "requirements": [
      "Review published arrival, transfer, and early check-in policies.",
      "Evaluate clarity of accessibility and family accommodation guidance.",
      "Identify outdated links or ambiguous contact hours.",
      "Submit concise communication scorecard."
    ]
  },
  {
    "id": 11,
    "code": "SR-112",
    "title": "Global Hospitality Directory & Policy Verification",
    "category": "digital",
    "categoryLabel": "Digital & Research",
    "mode": "Remote Research",
    "reward": 2,
    "image": "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1000&q=85",
    "summary": "Cross-check official hotel property facts—sustainability certifications, EV charging bays, dining hours, and pet policies—against primary brand sources.",
    "deliverable": "Verified property fact-sheet with primary source citations.",
    "requirements": [
      "Compare third-party listing attributes against official hotel fact sheets.",
      "Document any mismatched check-in times, pool hours, or amenity claims.",
      "Cite official URLs for every verified data point.",
      "Submit clean verification table."
    ]
  },
  {
    "id": 12,
    "code": "SR-113",
    "title": "Guest Room Comfort & Housekeeping Standards Review",
    "category": "experience",
    "categoryLabel": "Guest Experience",
    "mode": "On-Site / Local Visit",
    "reward": 3,
    "image": "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1000&q=85",
    "summary": "Assess how a premium guest room feels and functions: bedding quality, noise levels, lighting controls, bathroom finish, and housekeeping consistency.",
    "deliverable": "A room comfort scorecard with notes on cleanliness, noise, and in-room technology.",
    "requirements": [
      "Rate bedding, linens, and mattress comfort.",
      "Note noise from corridors, street, and neighbouring rooms.",
      "Check lighting, climate controls, and charging access.",
      "Record housekeeping detail: surfaces, bathroom, turn-down."
    ]
  },
  {
    "id": 13,
    "code": "SR-114",
    "title": "Boutique Hotel Check-In & Front Desk Walkthrough",
    "category": "experience",
    "categoryLabel": "Guest Experience",
    "mode": "On-Site / Local Visit",
    "reward": 3.5,
    "image": "https://images.unsplash.com/photo-1549294413-26f195200c16?auto=format&fit=crop&w=1000&q=85",
    "summary": "Walk through arrival, check-in, and the first ten minutes at a boutique hotel: greeting, wait time, room readiness, and how clearly the process is explained.",
    "deliverable": "A check-in timeline with wait times and a five-point arrival rating.",
    "requirements": [
      "Record arrival and check-in times.",
      "Note greeting, identification, and payment steps.",
      "Rate clarity of information about breakfast, Wi-Fi, and checkout.",
      "Describe anything that made arrival easier or harder."
    ]
  },
  {
    "id": 14,
    "code": "SR-115",
    "title": "Hotel Breakfast Buffet & In-Room Dining Review",
    "category": "culinary",
    "categoryLabel": "Culinary & Lounges",
    "mode": "On-Site / Local Visit",
    "reward": 4,
    "image": "https://images.unsplash.com/photo-1544124499-58912cbddaad?auto=format&fit=crop&w=1000&q=85",
    "summary": "Assess the morning dining experience: range, freshness, dietary options, service pace, and how in-room dining compares with the buffet.",
    "deliverable": "A dining scorecard covering variety, freshness, labelling, and service.",
    "requirements": [
      "List the stations and dietary options available.",
      "Rate freshness, temperature, and presentation.",
      "Time the service from order or seating to first plate.",
      "Note labelling for allergens and dietary needs."
    ]
  },
  {
    "id": 15,
    "code": "SR-116",
    "title": "Rooftop Pool, Cabana & Terrace Standards Audit",
    "category": "wellness",
    "categoryLabel": "Wellness & Spa",
    "mode": "On-Site / Local Visit",
    "reward": 5,
    "image": "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1000&q=85",
    "summary": "Review a hotel’s outdoor pool and terrace: cleanliness, towel service, shade and seating, safety signage, and the quality of poolside service.",
    "deliverable": "A pool and terrace standards checklist with a service rating.",
    "requirements": [
      "Check water clarity, deck cleanliness, and furniture condition.",
      "Observe towel and drink service response times.",
      "Note safety signage and depth markings.",
      "Rate shade, seating availability, and noise."
    ]
  },
  {
    "id": 16,
    "code": "SR-117",
    "title": "Suite Bathroom, Amenities & Linen Quality Check",
    "category": "interiors",
    "categoryLabel": "Luxury Interiors",
    "mode": "On-Site / Local Visit",
    "reward": 3,
    "image": "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1000&q=85",
    "summary": "Inspect a suite bathroom and linens: water pressure and temperature, lighting, toiletries, towel quality, ventilation, and finish condition.",
    "deliverable": "A bathroom and linen condition report with a ten-point finish score.",
    "requirements": [
      "Test water pressure, temperature stability, and drainage.",
      "Assess lighting, mirror quality, and ventilation.",
      "Describe toiletries and towel quality.",
      "Note any wear, grout, or sealant issues."
    ]
  },
  {
    "id": 17,
    "code": "SR-118",
    "title": "Hotel Website Booking Flow & Mobile UX Test",
    "category": "digital",
    "categoryLabel": "Digital & Research",
    "mode": "Remote Research",
    "reward": 2.5,
    "image": "https://images.unsplash.com/photo-1535827841776-24afc1e255ac?auto=format&fit=crop&w=1000&q=85",
    "summary": "Walk through a hotel’s direct booking flow on a phone: finding rates, choosing a room, reading policies, and reaching the payment step.",
    "deliverable": "A step-by-step UX log with friction points and clarity ratings.",
    "requirements": [
      "Record each step from landing page to the payment step.",
      "Note anything unclear about rates, taxes, or policies.",
      "Test the experience on a phone-sized screen.",
      "Suggest the three most useful fixes."
    ]
  },
  {
    "id": 18,
    "code": "SR-119",
    "title": "Concierge Service & Local Recommendation Quality",
    "category": "experience",
    "categoryLabel": "Guest Experience",
    "mode": "On-Site / Local Visit",
    "reward": 4.5,
    "image": "https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?auto=format&fit=crop&w=1000&q=85",
    "summary": "Ask the concierge for realistic local help (dinner, transport, a half-day plan) and assess how useful, specific, and well-timed the answers are.",
    "deliverable": "A concierge service note with the requests made and a usefulness rating.",
    "requirements": [
      "Make three realistic requests and record the answers.",
      "Rate specificity, accuracy, and friendliness.",
      "Check whether bookings or directions were offered.",
      "Note how long each answer took."
    ]
  },
  {
    "id": 19,
    "code": "SR-120",
    "title": "Fitness Centre & Wellness Facilities Review",
    "category": "wellness",
    "categoryLabel": "Wellness & Spa",
    "mode": "On-Site / Local Visit",
    "reward": 2,
    "image": "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=1000&q=85",
    "summary": "Visit the fitness centre and wellness areas: equipment range and condition, cleanliness, opening hours, towels and water, and ease of finding the space.",
    "deliverable": "A facilities checklist with equipment, cleanliness, and access ratings.",
    "requirements": [
      "List the equipment available and its condition.",
      "Check opening hours against what is advertised.",
      "Rate cleanliness and ventilation.",
      "Note towels, water, and signage."
    ]
  },
  {
    "id": 20,
    "code": "SR-121",
    "title": "Meeting & Event Space Suitability Review",
    "category": "interiors",
    "categoryLabel": "Luxury Interiors",
    "mode": "On-Site / Local Visit",
    "reward": 6,
    "image": "https://images.unsplash.com/photo-1561501900-3701fa6a0864?auto=format&fit=crop&w=1000&q=85",
    "summary": "Evaluate a hotel meeting room as an event planner would: layout flexibility, acoustics, AV equipment, lighting, catering access, and staff responsiveness.",
    "deliverable": "A venue suitability report with a layout, sound, and equipment assessment.",
    "requirements": [
      "Describe room size, layouts, and natural light.",
      "Test acoustics and AV equipment where possible.",
      "Assess access, restrooms, and catering flow.",
      "Rate staff responsiveness to a sample request."
    ]
  },
  {
    "id": 21,
    "code": "SR-122",
    "title": "Cocktail Bar & Evening Lounge Atmosphere Review",
    "category": "culinary",
    "categoryLabel": "Culinary & Lounges",
    "mode": "On-Site / Local Visit",
    "reward": 3,
    "image": "https://images.unsplash.com/photo-1559599238-308793637427?auto=format&fit=crop&w=1000&q=85",
    "summary": "Spend an evening at a hotel bar: lighting, music level, menu clarity, drink quality, service pace, and how welcoming it feels to non-guests.",
    "deliverable": "An atmosphere and service scorecard with notes on the menu and pacing.",
    "requirements": [
      "Rate lighting, music volume, and seating comfort.",
      "Review the menu for clarity and range.",
      "Time service from seating to first drink.",
      "Describe how welcoming staff were."
    ]
  },
  {
    "id": 22,
    "code": "SR-123",
    "title": "Online Review Themes & Response Quality Analysis",
    "category": "digital",
    "categoryLabel": "Digital & Research",
    "mode": "Remote Research",
    "reward": 1.5,
    "image": "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1000&q=85",
    "summary": "Read recent public reviews of a hotel and summarise recurring themes, then assess how the property responds to praise and complaints.",
    "deliverable": "A one-page theme summary with a response-quality rating.",
    "requirements": [
      "Sample at least twenty recent public reviews.",
      "Group comments into themes with counts.",
      "Rate tone and usefulness of management responses.",
      "Flag any recurring issue that remains unaddressed."
    ]
  },
  {
    "id": 23,
    "code": "SR-124",
    "title": "Family & Accessibility Features Walkthrough",
    "category": "experience",
    "categoryLabel": "Guest Experience",
    "mode": "On-Site / Local Visit",
    "reward": 5.5,
    "image": "https://images.unsplash.com/photo-1568495248636-6432b97bd949?auto=format&fit=crop&w=1000&q=85",
    "summary": "Check how well a hotel works for families and guests with access needs: step-free routes, lifts, room layouts, child facilities, and staff awareness.",
    "deliverable": "An access and family-friendliness checklist with route notes.",
    "requirements": [
      "Map the step-free route from entrance to a room.",
      "Check lift size, door widths, and bathroom layouts.",
      "Note child-friendly facilities and menus.",
      "Rate staff awareness and willingness to help."
    ]
  },
  {
    "id": 24,
    "code": "SR-125",
    "title": "Hotel Photo Accuracy Comparison",
    "category": "digital",
    "categoryLabel": "Digital & Research",
    "mode": "Remote Research",
    "reward": 1,
    "image": "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1000&q=85",
    "summary": "Compare official hotel photos with guest-posted photos of the same spaces and note where the two differ.",
    "deliverable": "A comparison table of rooms and spaces with accuracy notes.",
    "requirements": [
      "Choose five spaces shown in official photos.",
      "Find matching guest photos for each.",
      "Note differences in size, condition, and view.",
      "Give an overall accuracy rating."
    ]
  },
  {
    "id": 25,
    "code": "SR-126",
    "title": "Spa Booking, Arrival & Treatment Experience",
    "category": "wellness",
    "categoryLabel": "Wellness & Spa",
    "mode": "On-Site / Local Visit",
    "reward": 4,
    "image": "https://images.unsplash.com/photo-1570213489059-0aac6626cade?auto=format&fit=crop&w=1000&q=85",
    "summary": "Follow a spa visit from booking to departure: ease of booking, arrival welcome, therapist communication, treatment room comfort, and post-visit guidance.",
    "deliverable": "A spa journey report with a rating for each stage.",
    "requirements": [
      "Record how easy booking was and what was confirmed.",
      "Describe the arrival welcome and consultation.",
      "Rate room comfort, cleanliness, and treatment quality.",
      "Note after-care advice and pricing clarity."
    ]
  }
];
  /* Admin changes (admin.html) are saved under "sr_admin_config" and applied here.
     BACKEND: these become rows in the briefs and settings tables. */
  (function applyAdminConfig() {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem("sr_admin_config") || "null"); } catch (e) {}
    if (!cfg) return;
    const r = cfg.rules || {};
    ["budget", "activeCount", "dailyLimit"].forEach((k) => { if (Number(r[k]) > 0) RULES[k] = Number(r[k]); });
    (cfg.custom || []).forEach((b) => { if (!QUEUE.some((q) => q.id === b.id)) QUEUE.push(b); });
    const edits = cfg.edits || {};
    QUEUE.forEach((b) => {
      const e = edits[b.id]; if (!e) return;
      ["title", "reward", "summary", "deliverable", "mode", "categoryLabel", "image", "requirements"].forEach((k) => { if (e[k] !== undefined && e[k] !== "") b[k] = e[k]; });
      if (Number(e.slots) > 0) b.slots = Number(e.slots); else if (e.reward !== undefined) delete b.slots;
      if (e.paused) b.paused = true;
    });
    if (Array.isArray(cfg.order) && cfg.order.length) {
      const pos = (id) => { const i = cfg.order.indexOf(id); return i < 0 ? 9999 + id : i; };
      QUEUE.sort((a, b) => pos(a.id) - pos(b.id));
    }
  })();
  function prepare(list) {
    list.forEach((b) => {
      if (!b.slots) b.slots = RULES.slotsFor(b.reward);            // an explicit "slots" value (set by admin) wins
      const h = (b.id * 47 + 18) % 360;                             // a unique colour splash per brief, shown behind the photo
      b.splash = "linear-gradient(135deg, hsl(" + h + " 24% 20%) 0%, hsl(" + ((h + 28) % 360) + " 32% 46%) 100%)";
    });
  }
  prepare(QUEUE);
  window.SR_RULES = RULES;
  window.SR_BRIEFS = QUEUE;
  /* Used by backend.js: replace the queue and rules with what the database holds (same array and object, updated in place). */
  window.SR_PREPARE = function (rows, rules, levels) {
    if (rules) ["budget", "activeCount", "dailyLimit", "minSlots", "maxSlots"].forEach((k) => { if (Number(rules[k]) > 0) RULES[k] = Number(rules[k]); });
    if (Array.isArray(levels) && levels.length) RULES.levels.splice(0, RULES.levels.length, ...levels);
    prepare(rows);
    QUEUE.length = 0; rows.forEach((r) => QUEUE.push(r));
  };
})();
