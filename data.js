/**
 * Curated dataset of luxury hospitality & interior assessment opportunities.
 * Open-ended catalogue without hardcoding total numbers in UI copy.
 * Loaded before app.js (exposes global OPPORTUNITIES).
 */
const OPPORTUNITIES = [
  {
    id: 0,
    code: "SR-101",
    title: "Grand Lobby & Marble Atrium Interior Audit",
    category: "interiors",
    categoryLabel: "Luxury Interiors",
    mode: "On-Site / Local Visit",
    actionLabel: "Book Assessment Slot",
    reward: 18.00,
    durationMinutes: 75,
    durationLabel: "60–90 mins",
    slots: 3,
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=85",
    summary: "Evaluate spatial arrival flow, natural daylighting, marble finish maintenance, and concierge desk visibility inside an upscale hotel atrium.",
    deliverable: "A 12-point architectural arrival scorecard with acoustic observations and spatial comfort ratings.",
    requirements: [
      "Assess entry threshold lighting, scent balance, and seating acoustics.",
      "Inspect marble, timber, and upholstery condition across lounge zones.",
      "Time concierge acknowledgment and check-in queue transparency.",
      "Submit structured photographic notes and arrival rubric."
    ]
  },
  {
    id: 1,
    code: "SR-102",
    title: "Penthouse Suite & Custom Furnishings Review",
    category: "interiors",
    categoryLabel: "Luxury Interiors",
    mode: "Remote Portfolio Audit",
    actionLabel: "Apply for Assignment",
    reward: 14.50,
    durationMinutes: 60,
    durationLabel: "45–60 mins",
    slots: 5,
    image: "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1000&q=85",
    summary: "Examine high-resolution suite walkthroughs, bespoke millwork photography, bedding specifications, and room layout clarity for flagship suites.",
    deliverable: "Suite presentation audit comparing floorplan accuracy against published photography.",
    requirements: [
      "Verify consistency between suite square footage claims and visual layout.",
      "Evaluate tactile material descriptions (linens, stone bath fixtures, lighting controls).",
      "Flag missing blackout, workspace, or climate-control specifications.",
      "Deliver a concise editorial improvement brief."
    ]
  },
  {
    id: 2,
    code: "SR-103",
    title: "Boutique Guest Arrival & Concierge Experience",
    category: "experience",
    categoryLabel: "Guest Experience",
    mode: "On-Site / Local Visit",
    actionLabel: "Book Assessment Slot",
    reward: 22.00,
    durationMinutes: 90,
    durationLabel: "75–90 mins",
    slots: 2,
    image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=85",
    summary: "Prepare a first-hand hospitality evaluation covering pre-arrival communication, bell desk warmth, local recommendations, and departure smoothness.",
    deliverable: "End-to-end guest journey dossier with timestamped service touchpoints.",
    requirements: [
      "Evaluate pre-arrival digital welcome message clarity and personalization.",
      "Assess staff attentiveness, discretion, and local dining knowledge.",
      "Document room readiness and welcome amenity presentation.",
      "Complete all 5 sections of the Guest Sentiment Index."
    ]
  },
  {
    id: 3,
    code: "SR-104",
    title: "Fine Dining Room & Tasting Lounge Ambience",
    category: "culinary",
    categoryLabel: "Culinary & Lounges",
    mode: "On-Site / Evening Slot",
    actionLabel: "Book Assessment Slot",
    reward: 25.00,
    durationMinutes: 90,
    durationLabel: "90 mins",
    slots: 3,
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=85",
    summary: "Assess table spacing, evening candle/pendant illumination, glassware polish, menu legibility, and sommelier pacing at a signature hotel restaurant.",
    deliverable: "Hospitality dining atmosphere & service cadence report.",
    requirements: [
      "Measure table privacy, acoustic comfort, and seating ergonomics.",
      "Evaluate menu typography, dietary transparency, and beverage pairing clarity.",
      "Record greeting-to-first-pour response times.",
      "Provide balanced commentary on atmosphere and service warmth."
    ]
  },
  {
    id: 4,
    code: "SR-105",
    title: "Thermal Spa, Hammam & Sanctuary Facilities",
    category: "wellness",
    categoryLabel: "Wellness & Spa",
    mode: "On-Site / Remote Hybrid",
    actionLabel: "Book Assessment Slot",
    reward: 19.50,
    durationMinutes: 70,
    durationLabel: "60–75 mins",
    slots: 4,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=85",
    summary: "Review hydrotherapy circuit presentation, relaxation lounge tranquility, changing suite amenities, and wellness treatment menu clarity.",
    deliverable: "Wellness sanctuary checklist and tranquility standards assessment.",
    requirements: [
      "Inspect relaxation suite lighting, herbal refreshment availability, and acoustic isolation.",
      "Verify locker room hygiene standards, robe quality, and vanity amenities.",
      "Assess clarity of contraindications and booking lead-time instructions.",
      "Submit structured wellness evaluation form."
    ]
  },
  {
    id: 5,
    code: "SR-106",
    title: "Infinity Pool Deck & Cabana Service Audit",
    category: "wellness",
    categoryLabel: "Wellness & Spa",
    mode: "On-Site / Daytime Slot",
    actionLabel: "Book Assessment Slot",
    reward: 16.00,
    durationMinutes: 60,
    durationLabel: "60 mins",
    slots: 4,
    image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1000&q=85",
    summary: "Evaluate sun-lounger spacing, towel service attentiveness, poolside refreshment ordering, and deck surface upkeep at a resort pool terrace.",
    deliverable: "Resort leisure & poolside hospitality report.",
    requirements: [
      "Assess lounger comfort, shade availability, and towel replenishment speed.",
      "Evaluate poolside call-button or QR ordering responsiveness.",
      "Check deck cleanliness and safety signage visibility.",
      "Complete structured leisure experience rubric."
    ]
  },
  {
    id: 6,
    code: "SR-107",
    title: "Heritage Architectural Facade & Courtyard Study",
    category: "interiors",
    categoryLabel: "Luxury Interiors",
    mode: "Remote Portfolio Audit",
    actionLabel: "Apply for Assignment",
    reward: 12.00,
    durationMinutes: 50,
    durationLabel: "45–55 mins",
    slots: 6,
    image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&q=85",
    summary: "Analyze how a restored heritage property communicates its architectural provenance, courtyard landscaping, and historic design details to prospective guests.",
    deliverable: "Editorial storytelling & visual presentation critique.",
    requirements: [
      "Review heritage narrative accuracy across property overview pages.",
      "Assess courtyard and exterior architectural photography resolution.",
      "Identify opportunities to highlight bespoke craftsmanship.",
      "Submit written architectural critique."
    ]
  },
  {
    id: 7,
    code: "SR-108",
    title: "Executive Club Lounge & Library Bar Review",
    category: "culinary",
    categoryLabel: "Culinary & Lounges",
    mode: "On-Site / Local Visit",
    actionLabel: "Book Assessment Slot",
    reward: 20.00,
    durationMinutes: 75,
    durationLabel: "60–80 mins",
    slots: 3,
    image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=85",
    summary: "Inspect private club lounge seating zones, work-friendly power access, afternoon refreshment presentation, and discreet host service.",
    deliverable: "Executive lounge ergonomics & hospitality brief.",
    requirements: [
      "Evaluate quiet-zone separation for business travelers vs. social seating.",
      "Check presentation and replenishment of artisanal snacks and espresso service.",
      "Verify Wi-Fi speed and discreet outlet accessibility.",
      "Submit structured club lounge report."
    ]
  },
  {
    id: 8,
    code: "SR-109",
    title: "Luxury Suite Booking & Rate Transparency Audit",
    category: "digital",
    categoryLabel: "Digital & Research",
    mode: "Remote Digital Audit",
    actionLabel: "Apply for Assignment",
    reward: 9.50,
    durationMinutes: 40,
    durationLabel: "35–45 mins",
    slots: 8,
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=85",
    summary: "Test the end-to-end digital reservation journey on desktop and mobile—checking room tier comparisons, tax clarity, and flexible cancellation visibility.",
    deliverable: "UX friction log & booking transparency scorecard (no purchase required).",
    requirements: [
      "Walk through date selection, room upgrade prompts, and rate breakdown.",
      "Verify whether resort fees and taxes appear upfront before checkout.",
      "Test mobile viewport responsiveness across 3 room categories.",
      "Submit annotated UX findings."
    ]
  },
  {
    id: 9,
    code: "SR-110",
    title: "Bathroom Spa Fixtures & Vanity Amenities Audit",
    category: "interiors",
    categoryLabel: "Luxury Interiors",
    mode: "Remote Portfolio Audit",
    actionLabel: "Apply for Assignment",
    reward: 11.00,
    durationMinutes: 45,
    durationLabel: "45 mins",
    slots: 7,
    image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=85",
    summary: "Evaluate marble bath layouts, soaking tub visibility, lighting vanity quality, and eco-refillable apothecary details across deluxe room listings.",
    deliverable: "In-room bath & wellness amenity verification sheet.",
    requirements: [
      "Check visual representation of walk-in rain showers vs. freestanding tubs.",
      "Verify disclosure of haircare, robe, and vanity mirror specifications.",
      "Flag discrepancies between deluxe and premier room bath descriptions.",
      "Complete structured interior checklist."
    ]
  },
  {
    id: 10,
    code: "SR-111",
    title: "Pre-Arrival Concierge & Multi-Channel Response Test",
    category: "experience",
    categoryLabel: "Guest Experience",
    mode: "Remote Digital Audit",
    actionLabel: "Apply for Assignment",
    reward: 8.50,
    durationMinutes: 35,
    durationLabel: "30–40 mins",
    slots: 9,
    image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1000&q=85",
    summary: "Assess published guest inquiry channels, airport transfer guidance, dietary request clarity, and FAQ completeness for international travelers.",
    deliverable: "Guest communication clarity & response benchmark report.",
    requirements: [
      "Review published arrival, transfer, and early check-in policies.",
      "Evaluate clarity of accessibility and family accommodation guidance.",
      "Identify outdated links or ambiguous contact hours.",
      "Submit concise communication scorecard."
    ]
  },
  {
    id: 11,
    code: "SR-112",
    title: "Global Hospitality Directory & Policy Verification",
    category: "digital",
    categoryLabel: "Digital & Research",
    mode: "Remote Research",
    actionLabel: "Apply for Assignment",
    reward: 10.50,
    durationMinutes: 50,
    durationLabel: "45–55 mins",
    slots: 6,
    image: "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1000&q=85",
    summary: "Cross-check official hotel property facts—sustainability certifications, EV charging bays, dining hours, and pet policies—against primary brand sources.",
    deliverable: "Verified property fact-sheet with primary source citations.",
    requirements: [
      "Compare third-party listing attributes against official hotel fact sheets.",
      "Document any mismatched check-in times, pool hours, or amenity claims.",
      "Cite official URLs for every verified data point.",
      "Submit clean verification table."
    ]
  }
];
