"""Simulated field teams that inspect and clear breeding sites.

Each monitoring location belongs to exactly one team, so new reports can be routed
automatically. In a real deployment these would be the ward-level vector-control
teams of the city corporation or upazila health office the pilot works with.
Team and officer names are placeholders.
"""

TEAMS: list[dict] = [
    {"id": "TEAM-MIR", "name": "Mirpur Field Team", "area": "Dhaka", "officers": ["Field Officer 1", "Field Officer 2", "Field Officer 3"],
     "locations": ["LOC-DHK-MIR"]},
    {"id": "TEAM-DHN", "name": "Dhanmondi & Mohammadpur Field Team", "area": "Dhaka", "officers": ["Field Officer 4", "Field Officer 5"],
     "locations": ["LOC-DHK-DHN", "LOC-DHK-MHP"]},
    {"id": "TEAM-NRT", "name": "Uttara & Badda Field Team", "area": "Dhaka", "officers": ["Field Officer 6", "Field Officer 7"],
     "locations": ["LOC-DHK-UTT", "LOC-DHK-BAD"]},
    {"id": "TEAM-OLD", "name": "Old Dhaka Field Team", "area": "Dhaka", "officers": ["Field Officer 8", "Field Officer 9"],
     "locations": ["LOC-DHK-LAL"]},
    {"id": "TEAM-OUT", "name": "Savar & Narayanganj Field Team", "area": "Dhaka Division", "officers": ["Field Officer 10", "Field Officer 11"],
     "locations": ["LOC-SAV-BZR", "LOC-NGJ-RVR"]},
    {"id": "TEAM-GZP", "name": "Gazipur Field Team", "area": "Gazipur", "officers": ["Field Officer 12", "Field Officer 13"],
     "locations": ["LOC-GZP-TNG", "LOC-GZP-CHW"]},
    {"id": "TEAM-CTG", "name": "Chattogram Field Team", "area": "Chattogram", "officers": ["Field Officer 14", "Field Officer 15"],
     "locations": ["LOC-CTG-AGR", "LOC-CTG-HAL"]},
    {"id": "TEAM-CML", "name": "Cumilla Field Team", "area": "Cumilla", "officers": ["Field Officer 16"],
     "locations": ["LOC-CML-KDP"]},
]

TEAM_BY_ID = {t["id"]: t for t in TEAMS}
TEAM_BY_LOCATION = {loc: t for t in TEAMS for loc in t["locations"]}

# How quickly a site must get its first field visit, by current risk level (hours).
# Placeholder targets for a pilot; a partner health office would set the real ones.
RESPONSE_SLA_HOURS = {"critical": 24, "high": 48, "moderate": 72, "low": 168}
FOLLOW_UP_HOURS = 7 * 24
# A citizen who reported a site should see a visit within three days whatever the preliminary risk:
# quick responses keep people reporting.
CITIZEN_MAX_HOURS = 72
