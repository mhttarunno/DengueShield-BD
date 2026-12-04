"""Reference information about mosquito genera/species relevant to Bangladesh.

Only Aedes aegypti (primary) and Aedes albopictus (secondary) are dengue vectors.
Culex and Anopheles mosquitoes transmit OTHER diseases and do not spread dengue.
"""

SPECIES: dict[str, dict] = {
    "aedes_aegypti": {
        "key": "aedes_aegypti",
        "name": "Aedes aegypti",
        "common_name": "Yellow fever mosquito",
        "scientific_name": "Aedes (Stegomyia) aegypti",
        "dengue_vector": True,
        "vector_role": "Primary dengue vector",
        "color": "#0f172a",
        "characteristics": [
            "Small, dark mosquito with white bands on the legs",
            "Silver-white lyre-shaped marking on the thorax (back)",
            "Bites mainly during the day, peaking early morning and late afternoon",
            "Breeds in clean or slightly dirty water in artificial containers near homes",
        ],
        "public_health": "The principal vector of dengue, and also of chikungunya, Zika and yellow fever. Closely associated with urban households in Bangladesh.",
        "actions": [
            "Empty, scrub and dry water-holding containers at least once a week",
            "Cover water storage tanks and drums tightly",
            "Report clusters of detections to local health authorities",
            "Use repellents and window screens, especially during daytime",
        ],
        "habitat": "Flower-pot trays, buckets, tyres, water tanks, refrigerator trays, construction sites",
    },
    "aedes_albopictus": {
        "key": "aedes_albopictus",
        "name": "Aedes albopictus",
        "common_name": "Asian tiger mosquito",
        "scientific_name": "Aedes (Stegomyia) albopictus",
        "dengue_vector": True,
        "vector_role": "Secondary dengue vector",
        "color": "#1e293b",
        "characteristics": [
            "Black body with bright white bands on legs and body",
            "Single white stripe running down the centre of the thorax",
            "Aggressive daytime biter, often outdoors and in vegetation",
            "Breeds in natural and artificial containers such as tree holes, coconut shells and tyres",
        ],
        "public_health": "A secondary dengue vector that is common in peri-urban and green areas. Can sustain transmission where Aedes aegypti is less common.",
        "actions": [
            "Remove discarded coconut shells, tyres and plastic containers from yards",
            "Fill tree holes and bamboo stumps with sand or soil",
            "Clear vegetation around homes where adults rest",
            "Wear long sleeves outdoors during the day",
        ],
        "habitat": "Tree holes, coconut shells, tyres, plant axils, garden containers",
    },
    "culex": {
        "key": "culex",
        "name": "Culex species",
        "common_name": "House mosquito",
        "scientific_name": "Culex spp. (e.g. Culex quinquefasciatus)",
        "dengue_vector": False,
        "vector_role": "Not a dengue vector",
        "color": "#78350f",
        "characteristics": [
            "Brownish body without bold white stripes",
            "Bites mostly at night and around dusk",
            "Larvae hang at an angle from the water surface using a long siphon",
            "Breeds in dirty, polluted water such as drains and septic overflows",
        ],
        "public_health": "Does NOT transmit dengue. Can transmit lymphatic filariasis, Japanese encephalitis and West Nile virus. Mainly a nuisance biter in Bangladeshi cities.",
        "actions": [
            "Keep drains flowing and free of solid waste",
            "Cover septic tank vents and repair leaks",
            "Use bed nets at night",
        ],
        "habitat": "Blocked drains, sewage, polluted ponds, septic tanks",
    },
    "anopheles": {
        "key": "anopheles",
        "name": "Anopheles species",
        "common_name": "Malaria mosquito",
        "scientific_name": "Anopheles spp.",
        "dengue_vector": False,
        "vector_role": "Not a dengue vector",
        "color": "#57534e",
        "characteristics": [
            "Rests with the body at a steep angle to the surface",
            "Spotted wings on many species",
            "Larvae lie flat (parallel) on the water surface and have no siphon",
            "Bites mainly at night",
        ],
        "public_health": "Does NOT transmit dengue. Some species transmit malaria, which is mostly found in the hilly and border districts of Bangladesh.",
        "actions": [
            "Use insecticide-treated bed nets at night",
            "Drain or fill ground pools and puddles",
            "Seek testing for fever in malaria-endemic districts",
        ],
        "habitat": "Clean ground pools, rice fields, slow streams, hill-area water bodies",
    },
    "unknown": {
        "key": "unknown",
        "name": "Other / Unknown species",
        "common_name": "Unidentified mosquito",
        "scientific_name": "Not determined",
        "dengue_vector": False,
        "vector_role": "Unknown vector status",
        "color": "#64748b",
        "characteristics": [
            "Image quality or angle was not sufficient for identification",
            "May be a non-biting midge or another insect",
        ],
        "public_health": "Identification is uncertain. Treat standing water as a potential breeding site regardless of species.",
        "actions": [
            "Capture a clearer, close-up image in good light",
            "Remove standing water as a precaution",
            "Ask a trained entomologist or health worker for confirmation",
        ],
        "habitat": "Unknown",
    },
}

SPECIES_KEYS = list(SPECIES.keys())
