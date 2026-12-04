"""Mock knowledge base for the DengueShield AI assistant.

Content summarises public guidance from the WHO, US CDC and the Directorate
General of Health Services (DGHS) Bangladesh. It is general education only and
will later be replaced by a retrieval-augmented (RAG) pipeline over verified
sources.
"""

SOURCES = {
    "who": {"title": "WHO - Dengue and severe dengue (fact sheet)", "url": "https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue"},
    "cdc": {"title": "US CDC - Dengue", "url": "https://www.cdc.gov/dengue/"},
    "cdc_mosq": {"title": "US CDC - Mosquitoes: prevention & life cycle", "url": "https://www.cdc.gov/mosquitoes/"},
    "dghs": {"title": "DGHS Bangladesh - Health Emergency Operation Center", "url": "https://dghs.gov.bd"},
    "iedcr": {"title": "IEDCR Bangladesh", "url": "https://iedcr.gov.bd"},
}

MEDICAL_DISCLAIMER = (
    "This is general educational information, not a medical diagnosis. If you or someone else feels unwell, "
    "contact a qualified health professional. In Bangladesh you can call the national health helpline 16263 "
    "or emergency services on 999."
)

KNOWLEDGE_BASE: list[dict] = [
    {
        "id": "what_is_dengue", "medical": True,
        "keywords": ["what is dengue", "dengue fever", "about dengue", "define dengue", "dengue virus", "what dengue"],
        "answer": (
            "**Dengue** is a viral infection caused by the dengue virus (DENV), which has four types (DENV-1 to DENV-4). "
            "It is spread to people through the bite of infected *Aedes* mosquitoes.\n\n"
            "- Many infections cause no symptoms or only a mild illness.\n"
            "- Some people develop high fever with severe headache, pain behind the eyes, muscle and joint pain, nausea and rash.\n"
            "- A small proportion develop **severe dengue**, which can be life-threatening and needs hospital care.\n"
            "- Being infected a second time with a different virus type increases the risk of severe dengue.\n\n"
            "There is no specific antiviral treatment; early detection and good medical care greatly reduce the risk of death."
        ),
        "sources": ["who", "cdc"],
    },
    {
        "id": "how_spread", "medical": False,
        "keywords": ["how does dengue spread", "spread", "transmit", "transmission", "contagious", "catch dengue", "infected"],
        "answer": (
            "Dengue spreads mainly through the **bite of an infected female Aedes mosquito**.\n\n"
            "- A mosquito becomes infected after biting a person who has the virus in their blood.\n"
            "- After about 8-12 days the mosquito can pass the virus on for the rest of its life.\n"
            "- Dengue does **not** spread directly from person to person through casual contact, coughing or sharing food.\n"
            "- Rarely, it can pass from mother to baby during pregnancy, or through blood transfusion or organ donation.\n\n"
            "This is why removing mosquito breeding sites around homes is the most effective community-level prevention."
        ),
        "sources": ["who", "cdc"],
    },
    {
        "id": "which_mosquitoes", "medical": False,
        "keywords": ["which mosquito", "which mosquitoes", "aedes aegypti", "albopictus", "vector", "culex", "anopheles", "species"],
        "answer": (
            "Dengue is transmitted by **Aedes** mosquitoes:\n\n"
            "- **Aedes aegypti** - the principal dengue vector, living close to people in cities and breeding in household containers.\n"
            "- **Aedes albopictus** (Asian tiger mosquito) - a secondary vector, common in greener peri-urban areas.\n\n"
            "Other common mosquitoes in Bangladesh do **not** spread dengue:\n\n"
            "- **Culex** mosquitoes (night-biting house mosquitoes) can spread filariasis and Japanese encephalitis.\n"
            "- **Anopheles** mosquitoes can spread malaria, mostly in hilly border districts.\n\n"
            "So a mosquito detection is not automatically a dengue risk - species matters."
        ),
        "sources": ["who", "cdc_mosq"],
    },
    {
        "id": "identify_larvae", "medical": False,
        "keywords": ["identify larvae", "larvae look", "larva", "larvae", "wrigglers", "identify mosquito larvae", "pupa"],
        "answer": (
            "Mosquito larvae (often called **wrigglers**) are easy to spot with a torch:\n\n"
            "- Thin, worm-like, 2-12 mm long, moving with an S-shaped wriggling motion.\n"
            "- They rise to the surface to breathe and dive when disturbed.\n"
            "- **Aedes and Culex** larvae hang at an angle below the surface using a breathing tube (siphon).\n"
            "- **Anopheles** larvae lie flat, parallel to the water surface.\n"
            "- **Pupae** are comma-shaped and tumble when disturbed; adults emerge from them within about 2 days.\n\n"
            "Tip: Aedes eggs stick to container walls just above the waterline, so **scrub** containers - rinsing alone leaves eggs behind."
        ),
        "sources": ["cdc_mosq"],
    },
    {
        "id": "identify_aedes", "medical": False,
        "keywords": ["identify aedes", "aedes look", "recognize aedes", "tiger mosquito", "striped mosquito", "white stripes"],
        "answer": (
            "Adult **Aedes** mosquitoes are small and dark with distinctive white markings:\n\n"
            "- **White bands on the legs** and white spots on the body.\n"
            "- *Aedes aegypti*: a silver-white **lyre-shaped** pattern on the thorax.\n"
            "- *Aedes albopictus*: a **single white stripe** down the centre of the thorax.\n"
            "- They bite mainly **during the day**, especially early morning and late afternoon, often around ankles.\n\n"
            "Night-biting brownish mosquitoes are more likely to be Culex, which do not transmit dengue."
        ),
        "sources": ["cdc_mosq", "who"],
    },
    {
        "id": "breeding_places", "medical": False,
        "keywords": ["breeding place", "breeding places", "where do mosquitoes breed", "breeding site", "breed", "common breeding"],
        "answer": (
            "Aedes mosquitoes lay eggs in **small amounts of standing water**, mostly in man-made containers:\n\n"
            "- Flower-pot trays and vases\n"
            "- Buckets, drums and uncovered water tanks\n"
            "- Discarded tyres, bottles, cans and plastic packaging\n"
            "- Coconut shells, tree holes and bamboo stumps\n"
            "- Air-conditioner and refrigerator drip trays\n"
            "- Construction sites (curing tanks, lift pits, basements)\n"
            "- Blocked roof gutters and rooftop water\n\n"
            "Even a bottle cap of water can be enough if it stands for about a week."
        ),
        "sources": ["who", "cdc_mosq"],
    },
    {
        "id": "cleaning_frequency", "medical": False,
        "keywords": ["how often", "how frequently", "clean container", "cleaning", "frequency", "weekly", "every week"],
        "answer": (
            "Empty and **scrub water-holding containers at least once a week**.\n\n"
            "- Aedes can develop from egg to adult in about 7-10 days in warm weather, so weekly cleaning breaks the life cycle.\n"
            "- Scrub the inner walls with a brush - eggs stick just above the waterline and can survive dry for months.\n"
            "- Cover containers you cannot empty (tanks, drums) with tight lids or fine mesh.\n"
            "- Check again within 1-2 days after heavy rain."
        ),
        "sources": ["cdc_mosq", "dghs"],
    },
    {
        "id": "prevent_home", "medical": False,
        "keywords": ["prevent", "prevention", "at home", "stop mosquito", "home", "protect my house", "prevent breeding"],
        "answer": (
            "Practical ways to prevent mosquito breeding at home:\n\n"
            "- **Empty** water from flower-pot trays, buckets and containers weekly.\n"
            "- **Scrub** containers to remove eggs before refilling.\n"
            "- **Cover** water storage tanks and drums tightly.\n"
            "- **Discard** or store upside-down tyres, bottles, cans and coconut shells.\n"
            "- **Clean** roof gutters and AC/fridge drip trays.\n"
            "- Use **window screens**, bed nets (including for daytime naps) and repellents.\n"
            "- Coordinate with neighbours - mosquitoes fly between houses, so community action matters."
        ),
        "sources": ["who", "cdc_mosq", "dghs"],
    },
    {
        "id": "high_risk_meaning", "medical": False,
        "keywords": ["high risk", "high-risk", "risk mean", "risk score", "critical risk", "risk level", "classified"],
        "answer": (
            "In DengueShield BD a **high-risk breeding site** means several conditions favourable to mosquito breeding were found together, for example:\n\n"
            "- Larvae were detected, especially of *Aedes* species\n"
            "- Water has been standing for many days\n"
            "- The container type is a known Aedes habitat (tyre, tank, flower pot)\n"
            "- Warm temperature, high humidity, recent rain or heavy shade\n\n"
            "**Important:** the current score is a transparent demonstration formula, not an epidemiologically validated dengue prediction. "
            "Use it to prioritise inspection and cleaning, not as a statement about disease cases."
        ),
        "sources": ["who"],
    },
    {
        "id": "larvae_detected_action", "medical": False,
        "keywords": ["larvae detected", "found larvae", "what should i do", "if larvae", "larvae found", "detected larvae"],
        "answer": (
            "If larvae are found:\n\n"
            "1. **Empty** the water onto dry ground or soil (not into a drain where larvae can survive).\n"
            "2. **Scrub** the container walls to remove eggs, then dry or cover it.\n"
            "3. If the container cannot be emptied (e.g. a large tank), cover it tightly and contact local authorities about approved larvicide.\n"
            "4. **Check nearby containers** - where there is one site there are often more.\n"
            "5. Re-inspect after 3-7 days and mark the site as cleaned or resolved in the app.\n"
            "6. Report clusters to your local city corporation or health office."
        ),
        "sources": ["cdc_mosq", "dghs"],
    },
    {
        "id": "symptoms", "medical": True,
        "keywords": ["symptom", "symptoms", "signs of dengue", "fever", "rash", "headache", "joint pain"],
        "answer": (
            "Common dengue symptoms usually start **4-10 days** after an infected mosquito bite and last 2-7 days:\n\n"
            "- Sudden **high fever** (around 40 °C / 104 °F)\n"
            "- Severe headache and **pain behind the eyes**\n"
            "- Muscle and joint pain\n"
            "- Nausea, vomiting\n"
            "- Swollen glands and skin **rash**\n\n"
            "**Warning signs of severe dengue** often appear around the time the fever goes down (24-48 hours later):\n\n"
            "- Severe abdominal pain or persistent vomiting\n"
            "- Bleeding gums or nose, blood in vomit or stool\n"
            "- Rapid breathing, restlessness, extreme tiredness\n"
            "- Pale, cold skin or feeling very weak\n\n"
            "If any warning sign appears, **go to a hospital immediately**."
        ),
        "sources": ["who", "cdc"],
    },
    {
        "id": "seek_care", "medical": True,
        "keywords": ["seek medical", "doctor", "hospital", "when should", "medical attention", "treatment", "medicine", "paracetamol", "emergency"],
        "answer": (
            "See a doctor if you have a **fever** during dengue season, especially with headache, body pain or rash. A blood test (NS1 antigen or antibody test) can confirm dengue.\n\n"
            "**Go to a hospital immediately** if you notice warning signs: severe abdominal pain, persistent vomiting, bleeding from gums or nose, blood in vomit or stool, rapid breathing, drowsiness or restlessness, or cold clammy skin.\n\n"
            "General care guidance from health authorities:\n\n"
            "- Rest and drink plenty of fluids (ORS, water, soups).\n"
            "- **Paracetamol** may be used for fever and pain as advised by a health professional.\n"
            "- **Avoid aspirin and ibuprofen** (NSAIDs), which can increase bleeding risk.\n"
            "- Do not self-medicate with antibiotics - they do not treat viral infections."
        ),
        "sources": ["who", "cdc", "dghs"],
    },
    {
        "id": "community", "medical": False,
        "keywords": ["community", "communities", "outbreak", "neighbourhood", "neighborhood", "city", "campaign"],
        "answer": (
            "Communities can prevent dengue outbreaks by working together:\n\n"
            "- Organise **weekly clean-up drives** to remove discarded containers, tyres and plastic waste.\n"
            "- Keep drains and gutters flowing.\n"
            "- Ensure construction sites cover or drain water-holding structures.\n"
            "- Share inspection checklists with schools, mosques, markets and offices.\n"
            "- Report breeding hotspots to the city corporation or upazila health office.\n"
            "- Encourage anyone with fever to get tested early.\n\n"
            "Shared monitoring data (like the map in this app) helps target efforts where they matter most."
        ),
        "sources": ["who", "dghs"],
    },
    {
        "id": "life_cycle", "medical": False,
        "keywords": ["life cycle", "lifecycle", "how long", "egg", "stages", "develop"],
        "answer": (
            "The mosquito life cycle has four stages:\n\n"
            "- **Egg** - Aedes eggs stick to container walls and can survive dry for several months.\n"
            "- **Larva** - hatches when water covers the eggs; feeds and grows for about 4-6 days.\n"
            "- **Pupa** - non-feeding stage lasting about 1-2 days.\n"
            "- **Adult** - emerges and can begin biting within a few days.\n\n"
            "In warm weather the full cycle can take only **7-10 days**, which is why weekly emptying and scrubbing is recommended."
        ),
        "sources": ["cdc_mosq"],
    },
    {
        "id": "bite_protection", "medical": False,
        "keywords": ["bite", "repellent", "net", "protect myself", "avoid bites", "clothing"],
        "answer": (
            "To avoid mosquito bites:\n\n"
            "- Use registered repellents (e.g. DEET, picaridin, IR3535 or oil of lemon eucalyptus) as directed on the label.\n"
            "- Wear long sleeves and trousers, especially during the day when Aedes bite.\n"
            "- Use window and door screens; sleep under a bed net, including for daytime naps for babies and the elderly.\n"
            "- Use coils or vaporisers with care and good ventilation."
        ),
        "sources": ["cdc", "who"],
    },
]

FALLBACK_ANSWER = (
    "I'm a demonstration assistant with a limited knowledge base, so I may not have a specific answer to that yet.\n\n"
    "I can help with topics such as:\n\n"
    "- What dengue is and how it spreads\n"
    "- Identifying Aedes mosquitoes and larvae\n"
    "- Common breeding places and how to prevent them\n"
    "- Symptoms and when to seek medical care\n"
    "- Why a monitored site is classified as high risk (try asking about a site ID such as **BS-1001**)"
)

SUGGESTED_QUESTIONS = [
    "What is dengue?",
    "How does dengue spread?",
    "Which mosquitoes transmit dengue?",
    "How can I identify mosquito larvae?",
    "How do I identify Aedes mosquitoes?",
    "What are common mosquito breeding places?",
    "How frequently should water containers be cleaned?",
    "How can I prevent mosquito breeding at home?",
    "What does a high-risk breeding site mean?",
    "What should I do if larvae are detected?",
    "What are the common symptoms of dengue?",
    "When should someone seek medical attention?",
    "How can communities prevent dengue outbreaks?",
    "Why is site BS-1001 classified as high risk?",
    "Summarise the current sensor readings",
    "Which areas have the most alerts right now?",
]
