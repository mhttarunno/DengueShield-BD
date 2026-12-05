# DengueShield BD: One-Ward Pilot Plan

A plan for taking DengueShield BD from a demonstration build to a small real-world pilot.
The platform now has the tools for it (Field Operations, Response Performance and Open Data);
this document covers what software can't do: finding a partner and running the pilot.

> **Status:** draft. The deadlines, measures and team set-up below are proposals to agree with a partner, not commitments.

## 1. The question the pilot answers

**Do citizen reports plus a deadline-driven field workflow get *Aedes* breeding sites cleared faster than the current routine?**

The pilot does not test sensors or AI detection. Both stay optional extras. If faster clearance can't be shown with phones and a field team, sensors won't fix it.

## 2. Partner

A pilot needs an organisation that already sends people to inspect and clear breeding sites. In order of fit:

| Candidate | Why | What we ask for |
|---|---|---|
| A city corporation's vector-control / health department (for example a ward in Dhaka North or South) | Already runs larval surveys and clean-up drives; has ward-level field staff | One ward, its field team for 12 weeks, and their current response records as a baseline |
| An upazila health office outside Dhaka | Smaller and easier to reach | Same as above at upazila level |
| A research partner (a university public-health department, or IEDCR for advice) | Credibility, help with evaluation design and ethics | Review of the measures and analysis; ethics guidance |

**What we offer:** the platform free for the pilot, training for field staff, weekly performance reports (the CSV export from Response Performance) and a final evaluation report they can use.

**First conversation checklist**
- How are breeding-site complaints received and handled today, and how long does that take?
- Who are the field staff for one ward, and what do they record on an inspection?
- Do they already compute the Container, House or Breteau index? We should report in the same terms.
- What would make the pilot worth their time?
- Data rules: who owns the data, where it is stored and how reporter privacy is protected.

## 3. Pilot design

| Item | Proposal |
|---|---|
| Area | One ward (the pilot location in Response Performance), compared with similar wards not in the pilot |
| Length | 4 weeks baseline + 12 weeks active, timed to start before the monsoon peak (May–June) |
| Field team | The ward's existing team, each with a smartphone |
| Citizen reporting | Promoted in the ward through mosques, schools, community leaders, local Facebook groups and printed QR codes at markets |
| Deadlines | First visit: critical 24 h, high 48 h, moderate 72 h, low 7 days; citizen reports at most 72 h; follow-up 7 days after an inspection. Agree final numbers with the partner |
| Proof of clearance | Photo by default; a written reason when no photo is possible |

### Measures (all shown in Response Performance)
- **Primary:** median time from report to first field visit, and from report to clearance.
- Share of reports visited within the deadline.
- Share of clearances with photo proof (a data-quality check).
- Number of citizen reports per week (a check that people engage).
- Container Index, House Index and Breteau Index from inspections (entomological outcome; expect noise over 12 weeks).
- Dengue cases in the area (Open Data) are tracked for context only. A 12-week, one-ward pilot cannot show an effect on cases, and the report must not claim one.

### Baseline
Ask the partner for its existing records for the previous 4–8 weeks (or a sample). If none exist, run the first 4 weeks with the field team logging inspections in the platform but **without** citizen-report promotion or deadlines, then switch both on.

## 4. Before going live (engineering)

The demo is not ready for real data. Minimum work before a pilot:

1. **Persistence:** replace the in-memory store with PostgreSQL (PostGIS for locations). Today everything resets on restart.
2. **Accounts and roles:** field officer, ward supervisor and health-office admin. Citizen reporting stays anonymous.
3. **Real locations:** load the ward's boundary and blocks instead of the 13 demo locations; map teams to them.
4. **Remove simulated history:** performance must use only real records (the simulated six-month history in `field_ops.py` exists for the demo).
5. **Privacy:** reporter phone numbers encrypted at rest, a retention period, and a short privacy notice in Bangla.
6. **Offline use:** let field officers save inspections without signal and sync later (at minimum, retry uploads).
7. **Notifications:** SMS to reporters when their report changes stage; daily overdue list to supervisors.
8. **Hosting:** a server in Bangladesh or the region, with backups.

## 5. Timeline (indicative)

| Weeks | Work |
|---|---|
| 1–4 | Partner meetings, agree measures and deadlines, data agreement, ethics advice |
| 3–8 | Engineering items above; field-test with 2–3 officers |
| 9 | Training; citizen-reporting launch materials (Bangla) |
| 9–12 | Baseline period |
| 13–24 | Active pilot; weekly performance export shared with partner |
| 25–26 | Evaluation report and decision on scaling |

## 6. Risks

| Risk | Mitigation |
|---|---|
| Few citizen reports | Community outreach; reply to every report quickly; show the tracking page |
| Field team doesn't use the app | Keep the inspection form short; train in person; supervisor reviews the overdue list daily |
| Fake or abusive reports | Inspector verification already closes unconfirmed reports; rate-limit by device |
| Partner priorities change | Keep the ask small (one ward, one team) and give them useful weekly reports |
| Over-claiming results | Report response times and indices only; no claims about cases from a single-ward pilot |
