"""Bengali (বাংলা) labels for data values produced by the backend.

Used by the assistant and citizen-report services when the client asks for
Bengali output. Keys mirror the English catalogs (categories, statuses,
risk factors, sensors) so no data value is invented, only translated.
"""

CATEGORY_LABELS_BN = {
    "flower_pot": "ফুলের টব", "bucket": "পানিভর্তি বালতি", "tire": "পরিত্যক্ত টায়ার", "drain": "ড্রেন",
    "water_tank": "ছাদের পানির ট্যাংক", "plastic_container": "প্লাস্টিকের পাত্র", "coconut_shell": "নারকেলের খোসা",
    "bottle": "বোতল", "puddle": "জমে থাকা পানি", "open_water_storage": "খোলা পানির পাত্র / ড্রাম",
    "construction_site": "নির্মাণস্থানের পানি", "other": "অন্যান্য",
}

CONTAINER_ACTIONS_BN = {
    "flower_pot": "টবের নিচের ট্রে প্রতি সপ্তাহে খালি করুন অথবা বালু দিয়ে ভরে দিন।",
    "bucket": "বালতি খালি করে ঘষে পরিষ্কার করুন এবং উল্টো করে রাখুন।",
    "tire": "টায়ার সরিয়ে ফেলুন, পানি বের হওয়ার জন্য ছিদ্র করুন অথবা ছাউনির নিচে রাখুন।",
    "water_tank": "ট্যাংকে শক্ত ঢাকনা বা সূক্ষ্ম জাল লাগান এবং প্রতি মাসে ভেতরটা পরিষ্কার করুন।",
    "plastic_container": "পাত্রটি ফেলে দিন বা রিসাইকেল করুন; কখনো খোলা অবস্থায় বাইরে রাখবেন না।",
    "coconut_shell": "খোসা ভেঙে ফেলুন, মাটিতে পুঁতে দিন অথবা ঢাকনাযুক্ত ডাস্টবিনে ফেলুন।",
    "open_water_storage": "পাত্র শক্তভাবে ঢেকে রাখুন এবং প্রতি সপ্তাহে ভেতরের দেয়াল ঘষে পরিষ্কার করুন।",
    "construction_site": "কিউরিং ট্যাংক ও গর্তের পানি নিষ্কাশন করুন; পানি জমে এমন নির্মাণসামগ্রী ঢেকে রাখুন।",
    "drain": "ড্রেনের বাধা পরিষ্কার করুন যাতে পানি সবসময় প্রবাহিত থাকে।",
    "bottle": "বোতলের মুখ বন্ধ করুন, চ্যাপ্টা করুন বা ঢাকনাযুক্ত ডাস্টবিনে ফেলুন।",
    "puddle": "মাটি দিয়ে গর্ত ভরাট করুন অথবা পানি নিষ্কাশনের ব্যবস্থা করুন।",
    "other": "পানি জমে এমন যেকোনো বস্তু খালি করুন বা ঢেকে রাখুন।",
}

AREAS_BN = {
    "Dhaka": "ঢাকা", "Savar": "সাভার", "Narayanganj": "নারায়ণগঞ্জ", "Gazipur": "গাজীপুর",
    "Chattogram": "চট্টগ্রাম", "Cumilla": "কুমিল্লা",
}

SITE_STATUS_BN = {
    "active": "সক্রিয়", "under_inspection": "পরিদর্শনাধীন", "cleaned": "পরিষ্কার করা হয়েছে",
    "resolved": "সমাধান হয়েছে", "follow_up": "ফলো-আপ প্রয়োজন",
}

RISK_LEVEL_BN = {"low": "নিম্ন", "moderate": "মাঝারি", "high": "উচ্চ", "critical": "সংকটপূর্ণ"}

RISK_FACTOR_BN = {
    "larvae": "লার্ভার উপস্থিতি", "species": "মশার প্রজাতি", "stagnation": "পানি জমে থাকার সময়কাল",
    "container": "পাত্র / উৎসের ধরন", "accumulation": "পানি জমার পরিমাণ", "temperature": "পরিবেশের তাপমাত্রা",
    "humidity": "আর্দ্রতা", "rainfall": "সাম্প্রতিক বৃষ্টিপাত", "shade": "রোদ / ছায়া", "history": "আশপাশে শনাক্তের ইতিহাস",
}

SENSOR_LABELS_BN = {
    "ph": "পানির pH", "water_temp": "পানির তাপমাত্রা", "air_temp": "বাতাসের তাপমাত্রা", "humidity": "আর্দ্রতা",
    "turbidity": "পানির ঘোলাটে ভাব", "water_depth": "পানির গভীরতা", "light": "আলোর তীব্রতা",
    "sunlight_hours": "সূর্যালোকের সময়", "rainfall": "বৃষ্টিপাত", "soil_moisture": "মাটির আর্দ্রতা",
    "stagnation": "পানি জমে থাকার সময়", "uv_index": "ইউভি সূচক", "dissolved_oxygen": "দ্রবীভূত অক্সিজেন",
    "conductivity": "পরিবাহিতা",
}

READING_STATUS_BN = {"normal": "স্বাভাবিক", "warning": "সতর্কতা", "critical": "সংকটপূর্ণ"}
DEVICE_STATUS_BN = {"online": "অনলাইন", "offline": "অফলাইন", "maintenance": "রক্ষণাবেক্ষণে"}

SPECIES_BN = {
    "aedes_aegypti": "এডিস ইজিপ্টাই (Aedes aegypti)", "aedes_albopictus": "এডিস অ্যালবোপিকটাস (Aedes albopictus)",
    "culex": "কিউলেক্স (Culex) প্রজাতি", "anopheles": "অ্যানোফিলিস (Anopheles) প্রজাতি", "unknown": "অজানা প্রজাতি",
}
