/* Static educational content for the Prevention & Awareness Center, in English and Bengali.
   Based on general public guidance from WHO, US CDC and DGHS Bangladesh.
   Checklist progress is stored by item index, so both languages must keep the same order. */

export interface Bi { en: string; bn: string }

export const TOPICS: { key: string; icon: string; title: Bi; body: Bi; tips: Bi[] }[] = [
  { key: "sites", icon: "search",
    title: { en: "Identifying mosquito breeding sites", bn: "মশার প্রজননস্থল চেনা" },
    body: {
      en: "Aedes mosquitoes breed in small, clean-looking water in containers near homes: flower-pot trays, buckets, tyres, water drums, AC trays, rooftop water and construction sites.",
      bn: "এডিস মশা বাড়ির আশপাশের পাত্রে জমে থাকা অল্প, পরিষ্কার দেখতে পানিতে বংশবিস্তার করে: ফুলের টবের ট্রে, বালতি, টায়ার, পানির ড্রাম, এসির ট্রে, ছাদে জমা পানি ও নির্মাণস্থল।",
    },
    tips: [
      { en: "Look for any object holding water for more than a few days", bn: "কয়েক দিনের বেশি পানি জমে থাকে এমন যেকোনো জিনিস খুঁজুন" },
      { en: "Check under, behind and on top of things — rooftops and balconies are common", bn: "জিনিসপত্রের নিচে, পেছনে ও ওপরে দেখুন — ছাদ ও বারান্দায় প্রায়ই পানি জমে" },
      { en: "Use a torch to spot wriggling larvae", bn: "নড়াচড়া করা লার্ভা দেখতে টর্চ ব্যবহার করুন" },
    ] },
  { key: "standing", icon: "droplets",
    title: { en: "Preventing standing water", bn: "পানি জমতে না দেওয়া" },
    body: {
      en: "Remove the water and you remove the mosquito. Even a bottle cap of water can produce mosquitoes if it stands for a week.",
      bn: "পানি সরালেই মশা দূর হয়। এক সপ্তাহ জমে থাকলে বোতলের ছিপির সমান পানিতেও মশা জন্মাতে পারে।",
    },
    tips: [
      { en: "Store buckets and containers upside down", bn: "বালতি ও পাত্র উল্টো করে রাখুন" },
      { en: "Drill drainage holes in tyres or keep them under cover", bn: "টায়ারে পানি বের হওয়ার ছিদ্র করুন অথবা ঢেকে রাখুন" },
      { en: "Fill unused pots and holes with sand or soil", bn: "অব্যবহৃত টব ও গর্ত বালু বা মাটি দিয়ে ভরে দিন" },
    ] },
  { key: "cleaning", icon: "brush",
    title: { en: "Cleaning household water containers", bn: "ঘরের পানির পাত্র পরিষ্কার করা" },
    body: {
      en: "Empty and scrub containers at least once a week. Aedes eggs stick to container walls and survive drying for months, so rinsing alone is not enough.",
      bn: "সপ্তাহে অন্তত একবার পাত্র খালি করে ঘষে পরিষ্কার করুন। এডিসের ডিম পাত্রের দেয়ালে লেগে থাকে এবং শুকনো অবস্থায় কয়েক মাস বাঁচে, তাই শুধু ধুয়ে ফেলা যথেষ্ট নয়।",
    },
    tips: [
      { en: "Scrub inner walls with a brush, especially near the waterline", bn: "ব্রাশ দিয়ে ভেতরের দেয়াল ঘষুন, বিশেষ করে পানির রেখার কাছে" },
      { en: "Dry containers in the sun before refilling", bn: "আবার পানি ভরার আগে পাত্র রোদে শুকান" },
      { en: "Clean pet bowls and vases every few days", bn: "পোষা প্রাণীর বাটি ও ফুলদানি কয়েক দিন পরপর পরিষ্কার করুন" },
    ] },
  { key: "waste", icon: "trash",
    title: { en: "Proper waste management", bn: "সঠিক বর্জ্য ব্যবস্থাপনা" },
    body: {
      en: "Discarded plastic, cans, coconut shells and packaging collect rainwater and become breeding sites.",
      bn: "ফেলে দেওয়া প্লাস্টিক, ক্যান, নারকেলের খোসা ও মোড়কে বৃষ্টির পানি জমে প্রজননস্থল তৈরি হয়।",
    },
    tips: [
      { en: "Use covered bins and dispose of waste regularly", bn: "ঢাকনাযুক্ত ময়লার পাত্র ব্যবহার করুন ও নিয়মিত ময়লা ফেলুন" },
      { en: "Crush cans and cap bottles before disposal", bn: "ফেলার আগে ক্যান চ্যাপ্টা করুন ও বোতলের মুখ বন্ধ করুন" },
      { en: "Join neighbourhood clean-up drives", bn: "এলাকার পরিচ্ছন্নতা অভিযানে যোগ দিন" },
    ] },
  { key: "storage", icon: "container",
    title: { en: "Protecting water storage", bn: "সংরক্ষিত পানি সুরক্ষা" },
    body: {
      en: "Water tanks, drums and clay pots used for storage must be tightly covered so mosquitoes cannot lay eggs.",
      bn: "পানি রাখার ট্যাংক, ড্রাম ও মাটির কলস শক্ত করে ঢেকে রাখতে হবে, যাতে মশা ডিম পাড়তে না পারে।",
    },
    tips: [
      { en: "Fit tight lids or fine mesh on tanks and drums", bn: "ট্যাংক ও ড্রামে শক্ত ঢাকনা বা সূক্ষ্ম জাল লাগান" },
      { en: "Check overflow pipes and vents for gaps", bn: "ওভারফ্লো পাইপ ও ভেন্টে ফাঁক আছে কিনা দেখুন" },
      { en: "Clean storage tanks at least monthly", bn: "মাসে অন্তত একবার পানির ট্যাংক পরিষ্কার করুন" },
    ] },
  { key: "community", icon: "users",
    title: { en: "Community-based prevention", bn: "সমাজভিত্তিক প্রতিরোধ" },
    body: {
      en: "Mosquitoes travel between houses, so prevention works best when the whole neighbourhood takes part.",
      bn: "মশা এক বাড়ি থেকে আরেক বাড়িতে যায়, তাই পুরো এলাকা একসাথে অংশ নিলে প্রতিরোধ সবচেয়ে কার্যকর হয়।",
    },
    tips: [
      { en: "Organise weekly 'search and destroy' sessions", bn: "প্রতি সপ্তাহে 'খুঁজুন ও ধ্বংস করুন' কার্যক্রম আয়োজন করুন" },
      { en: "Engage schools, mosques, markets and offices", bn: "স্কুল, মসজিদ, বাজার ও অফিসকে সম্পৃক্ত করুন" },
      { en: "Report hotspots to the city corporation or health office", bn: "ঝুঁকিপূর্ণ স্থানের কথা সিটি কর্পোরেশন বা স্বাস্থ্য অফিসকে জানান" },
    ] },
  { key: "lifecycle", icon: "refresh",
    title: { en: "Understanding the mosquito life cycle", bn: "মশার জীবনচক্র বোঝা" },
    body: {
      en: "Egg → larva → pupa → adult can take only 7–10 days in warm weather. Weekly action breaks the cycle before adults emerge.",
      bn: "গরম আবহাওয়ায় ডিম → লার্ভা → পিউপা → পূর্ণবয়স্ক হতে মাত্র ৭–১০ দিন লাগতে পারে। প্রতি সপ্তাহে পদক্ষেপ নিলে পূর্ণবয়স্ক মশা জন্মানোর আগেই চক্র ভেঙে যায়।",
    },
    tips: [
      { en: "Eggs hatch when covered by water", bn: "পানিতে ডুবলে ডিম ফোটে" },
      { en: "Larvae feed and grow for about 4–6 days", bn: "লার্ভা প্রায় ৪–৬ দিন খেয়ে বড় হয়" },
      { en: "Pupae become biting adults within about 2 days", bn: "পিউপা প্রায় ২ দিনের মধ্যে কামড়ানো পূর্ণবয়স্ক মশায় পরিণত হয়" },
    ] },
  { key: "aedes", icon: "bug",
    title: { en: "Identifying Aedes mosquitoes", bn: "এডিস মশা চেনা" },
    body: {
      en: "Aedes are small, dark mosquitoes with white bands on their legs and body. They bite mainly during the day, especially early morning and late afternoon.",
      bn: "এডিস ছোট, কালো রঙের মশা, যার পা ও শরীরে সাদা ডোরা থাকে। এরা মূলত দিনে কামড়ায়, বিশেষ করে সকালে ও বিকেলে।",
    },
    tips: [
      { en: "Aedes aegypti: lyre-shaped white marking on the back", bn: "এডিস ইজিপ্টাই: পিঠে বীণার মতো সাদা দাগ" },
      { en: "Aedes albopictus: a single white stripe down the back", bn: "এডিস অ্যালবোপিক্টাস: পিঠ বরাবর একটি সাদা রেখা" },
      { en: "Night-biting brown mosquitoes are usually Culex (not dengue vectors)", bn: "রাতে কামড়ানো বাদামি মশা সাধারণত কিউলেক্স (ডেঙ্গু বাহক নয়)" },
    ] },
  { key: "bites", icon: "shield",
    title: { en: "Personal bite prevention", bn: "ব্যক্তিগত কামড় প্রতিরোধ" },
    body: {
      en: "Protect yourself and your family, especially children and the elderly, from daytime bites.",
      bn: "নিজেকে ও পরিবারকে, বিশেষ করে শিশু ও বয়স্কদের, দিনের বেলার মশার কামড় থেকে রক্ষা করুন।",
    },
    tips: [
      { en: "Use registered repellents as directed on the label", bn: "লেবেলের নির্দেশনা মেনে অনুমোদিত মশা তাড়ানোর ক্রিম ব্যবহার করুন" },
      { en: "Wear long sleeves and trousers", bn: "লম্বা হাতার জামা ও ফুলপ্যান্ট পরুন" },
      { en: "Use window screens and bed nets — including for daytime naps", bn: "জানালায় নেট ও মশারি ব্যবহার করুন — দিনের ঘুমেও" },
    ] },
];

export const DAILY_CHECKLIST: Bi[] = [
  { en: "Check flower-pot trays and vases for standing water", bn: "ফুলের টবের ট্রে ও ফুলদানিতে পানি জমেছে কিনা দেখুন" },
  { en: "Change water in pet bowls and bird baths", bn: "পোষা প্রাণী ও পাখির পানির পাত্রের পানি বদলান" },
  { en: "Keep water storage containers tightly covered", bn: "পানি রাখার পাত্র শক্ত করে ঢেকে রাখুন" },
  { en: "Apply repellent before going out during the day", bn: "দিনে বাইরে যাওয়ার আগে মশা তাড়ানোর ক্রিম লাগান" },
  { en: "Close or screen windows and doors in the early morning and late afternoon", bn: "ভোরে ও বিকেলে জানালা-দরজা বন্ধ রাখুন বা নেট লাগান" },
  { en: "Dispose of household waste in a covered bin", bn: "ঘরের ময়লা ঢাকনাযুক্ত পাত্রে ফেলুন" },
];

export const WEEKLY_CHECKLIST: Bi[] = [
  { en: "Empty, scrub and dry buckets, drums and containers", bn: "বালতি, ড্রাম ও পাত্র খালি করে ঘষে পরিষ্কার করুন ও শুকান" },
  { en: "Inspect the rooftop and balcony for collected rainwater", bn: "ছাদ ও বারান্দায় বৃষ্টির পানি জমেছে কিনা দেখুন" },
  { en: "Clean air-conditioner and refrigerator drip trays", bn: "এসি ও ফ্রিজের পানির ট্রে পরিষ্কার করুন" },
  { en: "Check and clear roof gutters and drains", bn: "ছাদের নালা ও ড্রেন পরীক্ষা করে পরিষ্কার করুন" },
  { en: "Store or cover tyres and unused containers", bn: "টায়ার ও অব্যবহৃত পাত্র সরিয়ে রাখুন বা ঢেকে দিন" },
  { en: "Inspect construction materials or debris around the home", bn: "বাড়ির আশপাশের নির্মাণসামগ্রী বা আবর্জনা পরীক্ষা করুন" },
  { en: "Check plant axils, bamboo stumps and tree holes in the garden", bn: "বাগানে গাছের পাতার খাঁজ, বাঁশের গোড়া ও গাছের গর্ত দেখুন" },
  { en: "Talk to neighbours about their weekly container check", bn: "প্রতিবেশীদের সাপ্তাহিক পাত্র পরীক্ষার কথা বলুন" },
];

export const INSPECTION_STEPS: { title: Bi; text: Bi }[] = [
  { title: { en: "Prepare", bn: "প্রস্তুতি" },
    text: { en: "Take a torch, gloves, a small brush and a phone camera. Inspect in daylight.", bn: "টর্চ, গ্লাভস, ছোট ব্রাশ ও মোবাইল ক্যামেরা নিন। দিনের আলোয় পরিদর্শন করুন।" } },
  { title: { en: "Walk the perimeter", bn: "চারপাশ ঘুরে দেখুন" },
    text: { en: "Start outside: yard, rooftop, balcony, drains, garden and parking areas.", bn: "বাইরে থেকে শুরু করুন: উঠান, ছাদ, বারান্দা, ড্রেন, বাগান ও পার্কিং।" } },
  { title: { en: "Look inside every container", bn: "প্রতিটি পাত্রের ভেতরে দেখুন" },
    text: { en: "Shine the torch on the water surface. Watch for wriggling larvae or comma-shaped pupae.", bn: "পানির ওপর টর্চের আলো ফেলুন। নড়াচড়া করা লার্ভা বা কমার মতো পিউপা খুঁজুন।" } },
  { title: { en: "Photograph & report", bn: "ছবি তুলুন ও রিপোর্ট করুন" },
    text: { en: "Take a clear photo and report the site with the citizen reporting form (demo).", bn: "পরিষ্কার ছবি তুলে নাগরিক রিপোর্ট ফর্মে (ডেমো) স্থানটি রিপোর্ট করুন।" } },
  { title: { en: "Act immediately", bn: "সঙ্গে সঙ্গে ব্যবস্থা নিন" },
    text: { en: "Empty water onto dry soil, scrub the walls, and cover or discard the container.", bn: "পানি শুকনো মাটিতে ফেলুন, দেয়াল ঘষে পরিষ্কার করুন এবং পাত্র ঢেকে রাখুন বা ফেলে দিন।" } },
  { title: { en: "Record & follow up", bn: "লিপিবদ্ধ করুন ও আবার দেখুন" },
    text: { en: "Register the site, add notes and re-inspect in 3–7 days.", bn: "স্থানটি নিবন্ধন করুন, নোট যোগ করুন এবং ৩–৭ দিন পর আবার পরিদর্শন করুন।" } },
];

export const FAQ: { q: Bi; a: Bi }[] = [
  { q: { en: "Does dengue spread from person to person?", bn: "ডেঙ্গু কি মানুষ থেকে মানুষে ছড়ায়?" },
    a: { en: "No. Dengue is spread by the bite of an infected Aedes mosquito. It does not spread through casual contact, coughing or sharing food. Rarely, it can pass from mother to baby, or through blood transfusion.",
      bn: "না। সংক্রমিত এডিস মশার কামড়ে ডেঙ্গু ছড়ায়। সাধারণ সংস্পর্শ, কাশি বা খাবার ভাগাভাগিতে ছড়ায় না। কদাচিৎ মা থেকে শিশুতে বা রক্ত পরিসঞ্চালনের মাধ্যমে ছড়াতে পারে।" } },
  { q: { en: "Can mosquitoes breed in clean water?", bn: "পরিষ্কার পানিতে কি মশা জন্মায়?" },
    a: { en: "Yes. Aedes mosquitoes — the dengue vectors — prefer relatively clean, still water in containers. Clear water is not automatically safe.",
      bn: "হ্যাঁ। ডেঙ্গুর বাহক এডিস মশা পাত্রে জমে থাকা তুলনামূলক পরিষ্কার, স্থির পানি পছন্দ করে। পানি স্বচ্ছ হলেই নিরাপদ নয়।" } },
  { q: { en: "Do all mosquitoes spread dengue?", bn: "সব মশা কি ডেঙ্গু ছড়ায়?" },
    a: { en: "No. Only Aedes mosquitoes (mainly Aedes aegypti and Aedes albopictus) spread dengue. Culex and Anopheles mosquitoes transmit other diseases.",
      bn: "না। শুধু এডিস মশা (মূলত এডিস ইজিপ্টাই ও এডিস অ্যালবোপিক্টাস) ডেঙ্গু ছড়ায়। কিউলেক্স ও অ্যানোফিলিস মশা অন্য রোগ ছড়ায়।" } },
  { q: { en: "How often should I clean water containers?", bn: "কত দিন পরপর পানির পাত্র পরিষ্কার করা উচিত?" },
    a: { en: "At least once a week. Scrub the inside walls because eggs stick just above the waterline and can survive dry for months.",
      bn: "সপ্তাহে অন্তত একবার। ভেতরের দেয়াল ঘষে পরিষ্কার করুন, কারণ ডিম পানির রেখার ঠিক ওপরে লেগে থাকে এবং শুকনো অবস্থায় কয়েক মাস বাঁচতে পারে।" } },
  { q: { en: "Which medicine is safe for a fever during dengue season?", bn: "ডেঙ্গুর মৌসুমে জ্বরে কোন ওষুধ নিরাপদ?" },
    a: { en: "Consult a doctor. Health authorities advise paracetamol for fever and pain, and avoiding aspirin and ibuprofen, which can increase bleeding risk. Do not self-medicate with antibiotics.",
      bn: "চিকিৎসকের পরামর্শ নিন। স্বাস্থ্য কর্তৃপক্ষ জ্বর ও ব্যথায় প্যারাসিটামল খেতে এবং অ্যাসপিরিন ও আইবুপ্রোফেন এড়িয়ে চলতে বলে, কারণ এগুলো রক্তপাতের ঝুঁকি বাড়াতে পারে। নিজে থেকে অ্যান্টিবায়োটিক খাবেন না।" } },
  { q: { en: "When should someone with dengue go to hospital?", bn: "ডেঙ্গু রোগীকে কখন হাসপাতালে নিতে হবে?" },
    a: { en: "Immediately if warning signs appear: severe abdominal pain, persistent vomiting, bleeding gums or nose, blood in vomit or stool, rapid breathing, restlessness, or cold clammy skin. Warning signs often appear as the fever goes down. In an emergency call 999; for health advice call 16263.",
      bn: "বিপদচিহ্ন দেখা দিলে এখনই: তীব্র পেটব্যথা, বারবার বমি, মাড়ি বা নাক দিয়ে রক্তপাত, বমি বা মলে রক্ত, দ্রুত শ্বাস, অস্থিরতা, বা ঠান্ডা ও ভেজা ত্বক। জ্বর কমার সময়ই প্রায়ই বিপদচিহ্ন দেখা দেয়। জরুরি প্রয়োজনে ৯৯৯-এ এবং স্বাস্থ্য পরামর্শের জন্য ১৬২৬৩-এ কল করুন।" } },
  { q: { en: "Is the risk score in this app a medical prediction?", bn: "এই অ্যাপের ঝুঁকি স্কোর কি চিকিৎসা-পূর্বাভাস?" },
    a: { en: "No. It is a transparent demonstration score that combines environmental and detection factors to help prioritise inspections. It is not a validated epidemiological model.",
      bn: "না। এটি একটি স্বচ্ছ প্রদর্শনী স্কোর, যা পরিদর্শনের অগ্রাধিকার ঠিক করতে পরিবেশগত ও শনাক্তকরণের বিভিন্ন বিষয় একত্র করে। এটি যাচাইকৃত মহামারিবিদ্যা মডেল নয়।" } },
];

export const RESOURCES: { title: Bi; url: string; org: Bi }[] = [
  { title: { en: "WHO — Dengue and severe dengue fact sheet", bn: "বিশ্ব স্বাস্থ্য সংস্থা — ডেঙ্গু ও মারাত্মক ডেঙ্গু তথ্যপত্র" }, url: "https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue",
    org: { en: "World Health Organization", bn: "বিশ্ব স্বাস্থ্য সংস্থা (WHO)" } },
  { title: { en: "US CDC — Dengue", bn: "US CDC — ডেঙ্গু" }, url: "https://www.cdc.gov/dengue/",
    org: { en: "Centers for Disease Control and Prevention", bn: "মার্কিন রোগ নিয়ন্ত্রণ ও প্রতিরোধ কেন্দ্র (CDC)" } },
  { title: { en: "US CDC — Mosquito control at home", bn: "US CDC — বাড়িতে মশা নিয়ন্ত্রণ" }, url: "https://www.cdc.gov/mosquitoes/",
    org: { en: "Centers for Disease Control and Prevention", bn: "মার্কিন রোগ নিয়ন্ত্রণ ও প্রতিরোধ কেন্দ্র (CDC)" } },
  { title: { en: "DGHS Bangladesh", bn: "স্বাস্থ্য অধিদপ্তর, বাংলাদেশ" }, url: "https://dghs.gov.bd",
    org: { en: "Directorate General of Health Services", bn: "স্বাস্থ্য অধিদপ্তর (DGHS)" } },
  { title: { en: "IEDCR Bangladesh", bn: "আইইডিসিআর বাংলাদেশ" }, url: "https://iedcr.gov.bd",
    org: { en: "Institute of Epidemiology, Disease Control and Research", bn: "রোগতত্ত্ব, রোগ নিয়ন্ত্রণ ও গবেষণা ইনস্টিটিউট (IEDCR)" } },
];
