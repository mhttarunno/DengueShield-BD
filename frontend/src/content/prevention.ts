/* Static educational content for the Prevention & Awareness Center.
   Based on general public guidance from WHO, US CDC and DGHS Bangladesh. */

export const TOPICS = [
  { key: "sites", title: "Identifying mosquito breeding sites", icon: "search",
    body: "Aedes mosquitoes breed in small, clean-looking water in containers near homes: flower-pot trays, buckets, tyres, water drums, AC trays, rooftop water and construction sites.",
    tips: ["Look for any object holding water for more than a few days", "Check under, behind and on top of things — rooftops and balconies are common", "Use a torch to spot wriggling larvae"] },
  { key: "standing", title: "Preventing standing water", icon: "droplets",
    body: "Remove the water and you remove the mosquito. Even a bottle cap of water can produce mosquitoes if it stands for a week.",
    tips: ["Store buckets and containers upside down", "Drill drainage holes in tyres or keep them under cover", "Fill unused pots and holes with sand or soil"] },
  { key: "cleaning", title: "Cleaning household water containers", icon: "brush",
    body: "Empty and scrub containers at least once a week. Aedes eggs stick to container walls and survive drying for months, so rinsing alone is not enough.",
    tips: ["Scrub inner walls with a brush, especially near the waterline", "Dry containers in the sun before refilling", "Clean pet bowls and vases every few days"] },
  { key: "waste", title: "Proper waste management", icon: "trash",
    body: "Discarded plastic, cans, coconut shells and packaging collect rainwater and become breeding sites.",
    tips: ["Use covered bins and dispose of waste regularly", "Crush cans and cap bottles before disposal", "Join neighbourhood clean-up drives"] },
  { key: "storage", title: "Protecting water storage", icon: "container",
    body: "Water tanks, drums and clay pots used for storage must be tightly covered so mosquitoes cannot lay eggs.",
    tips: ["Fit tight lids or fine mesh on tanks and drums", "Check overflow pipes and vents for gaps", "Clean storage tanks at least monthly"] },
  { key: "community", title: "Community-based prevention", icon: "users",
    body: "Mosquitoes travel between houses, so prevention works best when the whole neighbourhood takes part.",
    tips: ["Organise weekly 'search and destroy' sessions", "Engage schools, mosques, markets and offices", "Report hotspots to the city corporation or health office"] },
  { key: "lifecycle", title: "Understanding the mosquito life cycle", icon: "refresh",
    body: "Egg → larva → pupa → adult can take only 7–10 days in warm weather. Weekly action breaks the cycle before adults emerge.",
    tips: ["Eggs hatch when covered by water", "Larvae feed and grow for about 4–6 days", "Pupae become biting adults within about 2 days"] },
  { key: "aedes", title: "Identifying Aedes mosquitoes", icon: "bug",
    body: "Aedes are small, dark mosquitoes with white bands on their legs and body. They bite mainly during the day, especially early morning and late afternoon.",
    tips: ["Aedes aegypti: lyre-shaped white marking on the back", "Aedes albopictus: a single white stripe down the back", "Night-biting brown mosquitoes are usually Culex (not dengue vectors)"] },
  { key: "bites", title: "Personal bite prevention", icon: "shield",
    body: "Protect yourself and your family, especially children and the elderly, from daytime bites.",
    tips: ["Use registered repellents as directed on the label", "Wear long sleeves and trousers", "Use window screens and bed nets — including for daytime naps"] },
];

export const DAILY_CHECKLIST = [
  "Check flower-pot trays and vases for standing water",
  "Change water in pet bowls and bird baths",
  "Keep water storage containers tightly covered",
  "Apply repellent before going out during the day",
  "Close or screen windows and doors in the early morning and late afternoon",
  "Dispose of household waste in a covered bin",
];

export const WEEKLY_CHECKLIST = [
  "Empty, scrub and dry buckets, drums and containers",
  "Inspect the rooftop and balcony for collected rainwater",
  "Clean air-conditioner and refrigerator drip trays",
  "Check and clear roof gutters and drains",
  "Store or cover tyres and unused containers",
  "Inspect construction materials or debris around the home",
  "Check plant axils, bamboo stumps and tree holes in the garden",
  "Talk to neighbours about their weekly container check",
];

export const INSPECTION_STEPS = [
  { title: "Prepare", text: "Take a torch, gloves, a small brush and a phone camera. Inspect in daylight." },
  { title: "Walk the perimeter", text: "Start outside: yard, rooftop, balcony, drains, garden and parking areas." },
  { title: "Look inside every container", text: "Shine the torch on the water surface. Watch for wriggling larvae or comma-shaped pupae." },
  { title: "Photograph & analyse", text: "Take a clear photo and use the AI Image Analyzer (demo) to log the result." },
  { title: "Act immediately", text: "Empty water onto dry soil, scrub the walls, and cover or discard the container." },
  { title: "Record & follow up", text: "Register the site, add notes and re-inspect in 3–7 days." },
];

export const FAQ = [
  { q: "Does dengue spread from person to person?", a: "No. Dengue is spread by the bite of an infected Aedes mosquito. It does not spread through casual contact, coughing or sharing food. Rarely, it can pass from mother to baby, or through blood transfusion." },
  { q: "Can mosquitoes breed in clean water?", a: "Yes. Aedes mosquitoes — the dengue vectors — prefer relatively clean, still water in containers. Clear water is not automatically safe." },
  { q: "Do all mosquitoes spread dengue?", a: "No. Only Aedes mosquitoes (mainly Aedes aegypti and Aedes albopictus) spread dengue. Culex and Anopheles mosquitoes transmit other diseases." },
  { q: "How often should I clean water containers?", a: "At least once a week. Scrub the inside walls because eggs stick just above the waterline and can survive dry for months." },
  { q: "Which medicine is safe for a fever during dengue season?", a: "Consult a doctor. Health authorities advise paracetamol for fever and pain, and avoiding aspirin and ibuprofen, which can increase bleeding risk. Do not self-medicate with antibiotics." },
  { q: "When should someone with dengue go to hospital?", a: "Immediately if warning signs appear: severe abdominal pain, persistent vomiting, bleeding gums or nose, blood in vomit or stool, rapid breathing, restlessness, or cold clammy skin. Warning signs often appear as the fever goes down." },
  { q: "Is the risk score in this app a medical prediction?", a: "No. It is a transparent demonstration score that combines environmental and detection factors to help prioritise inspections. It is not a validated epidemiological model." },
];

export const RESOURCES = [
  { title: "WHO — Dengue and severe dengue fact sheet", url: "https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue", org: "World Health Organization" },
  { title: "US CDC — Dengue", url: "https://www.cdc.gov/dengue/", org: "Centers for Disease Control and Prevention" },
  { title: "US CDC — Mosquito control at home", url: "https://www.cdc.gov/mosquitoes/", org: "Centers for Disease Control and Prevention" },
  { title: "DGHS Bangladesh", url: "https://dghs.gov.bd", org: "Directorate General of Health Services" },
  { title: "IEDCR Bangladesh", url: "https://iedcr.gov.bd", org: "Institute of Epidemiology, Disease Control and Research" },
];
