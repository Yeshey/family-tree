# Genealogy research brief — paste-ready prompt for a browser agent

This file contains two things:

1. **The exact prompt** to give your browser agent (copy the fenced block below in full).
2. **Reference notes** on the current data gaps, Portuguese/Madeira sources, and privacy rules.

The prompt is written so the agent only researches and reports. It must **not** edit
`public/data.json`, the app, or any other repository file — you review its report and
apply the confirmed facts yourself (or ask an assistant to apply them).

---

## 1. Exact prompt for the browser agent

```text
You are a careful Portuguese genealogy researcher with a web browser. Your job is to
extend and document the family tree in this repository:
/mnt/OneDrive/ISCTE/PersonalFiles/2026/Projects/family-tree/public/data.json

READ-ONLY RULE: Do not edit, create, or delete any file in this repository. Do not
modify public/data.json. Only read it, then browse public genealogy sources and return
a research report in your final message (and, if your environment lets you save a file
outside the repo, save the same report as research-report.md in your working folder).

GOAL
The tree currently has 149 people in one connected family, rooted at:
  João Filipe Silva de Almeida, born 19 July 2002, Madeira, Portugal.
The data has almost no dates: only 7 people have a birth date and 2 have a death date,
33 people have an unknown first name, and only 3 have an occupation. Most of the
earliest known people are from Madeira (Funchal / Câmara de Lobos / Ribeira Brava area
is likely, but do NOT assume a parish — verify it in records).

Your goals, in priority order:
1. Document the DIRECT ANCESTORS of João Filipe with dates and places of baptism,
   marriage, and death, and their parents (one or more generations further back).
2. Confirm or correct the identities, names, and relationships of the people already
   in the tree, starting from the direct ancestors listed below.
3. Add newly discovered direct ancestors (with their parents/siblings where records
   clearly prove the link).
4. If records clearly prove them, fill in names for the 33 "Unknown" people in the
   tree — but ONLY if they are deceased and the record is public. If a person may still
   be living, leave the name as Unknown and say why.
5. Record occupations, places, and short documented notes when a record states them.
6. Report negative searches too (what you looked for, where, and what you did not find).

KNOWN DIRECT ANCESTORS TO START FROM (from public/data.json)
- Father: Rui Manuel dos Santos Almeida, born 27 January 1970.
  - Paternal grandfather: Herminio de Sousa Almeida.
    - His parents: Amador de Almeida and Deolinda do Carmo Sousa (family-confirmed; primary civil/parish records pending; “Isabela” was incorrect).
  - Paternal grandmother: Clarinda Dos Santos Almeida.
    - Her parents: Benjamin dos Santos and Irene Clutilde da Costa (family-confirmed; primary civil/parish records pending; archival variants Benjamim dos Santos and Irene Clotilde da Costa).
- Mother: Tânia José Marques Silva de Almeida, born 13 September 1974.
  - Maternal grandfather: Martinho Gomes da Silva.
    - His parents: José Silva (a carpenter, "carpinteiro", who died young of alcoholism)
      and Maria.
  - Maternal grandmother: Cidália Rodrigues Marques.
    - Her parents: José Marques (emigrated to Curaçao and worked at a refinery; a barber
      and farmer who worked with wicker, "barbeiro e agricultor; trabalhava vimes") and
      Maria Rodrigues Cró (a masseuse and embroiderer who kept chickens and sold eggs;
      "fazia rezas para afastar o mau-olhado").
      - José Marques's parents: Manuel Marques and Joana das Mercês Marques.
      - Maria Rodrigues Cró's parents: Manuel Cró (died of pneumonia after falling
        asleep drunk in a levada) and Virgínia de Jesus.

These names are leads from family memory, not yet proven by records. Treat spellings as
variants and verify each link with a record that names parents/spouse/place.

SOURCES TO USE (Madeira, Portugal)
- Tombo.pt — Madeira parish registers (baptisms, marriages, deaths). Search by parish
  and book, and check the "Madeira" district / Funchal, Câmara de Lobos, Ribeira Brava,
  etc. Only the parishes relevant to the records you find.
- Digitarq (Arquivo Regional e Biblioteca Pública da Madeira / ABM) — parish registers,
  civil registration, passports ("passaportes"), and other Madeira collections.
- FamilySearch — "Portugal, Madeira, Catholic Church Records, 1538-1911" and Portugal
  civil registration collections. Use catalog images where available; note whether an
  entry is an index only or the actual image.
- Arquivo Regional da Madeira (ABM) catalog and any other public Portuguese archives.
- Portuguese civil registration began in 1911. For events after 1911, civil registration
  offices hold the books; online availability is limited and privacy rules apply.

PRIVACY AND ETHICS (must follow)
- Portuguese archival privacy windows: do not seek or publish records of births less
  than 100 years old, marriages less than 50 years old, or deaths less than 30 years
  old, unless the person is clearly deceased and the record is lawfully public.
- Do not research or identify living people beyond what is already in the tree.
- Respect each site's terms of service, robots rules, and rate limits. Do not bypass
  logins, paywalls, CAPTCHAs, or access controls.
- Never invent a name, date, place, or relationship. If a record is ambiguous (common
  names, two possible couples, damaged image, illegible handwriting), say so explicitly
  and label it "uncertain" or "hypothesis" rather than "confirmed".
- Distinguish evidence from inference. A record is "confirmed" only when you can cite
  the exact source and image/page where the fact appears.

METHOD
1. Read public/data.json first. Build a short list of the people, their current IDs,
   and the missing fields you will try to fill.
2. For each direct ancestor, search from the most recent event backwards: find the
   marriage first if possible (it usually names parents and parishes), then baptisms of
   children, then deaths. Baptism records give the child's parents and often grandparents.
3. Search spelling variants: accents (Cró/Cro), "das Mercês"/"Merces", "Gomes da
   Silva", "de Sousa"/"Sousa", "Almeida", "Rodrigues", "Marques", "Silva", "Santos",
   "Jesus", "Cró", and common abbreviations. Try both parents' surnames in different
   orders.
4. For every hit, record: repository, collection/book, volume/year range, image or page
   number, permalink/URL, date accessed, and the exact transcription of the key fields
   (names, parents, spouse, dates, places, occupations, godparents if useful).
5. Before adding a person, check that the record's parents/spouse/place/date fit the
   existing person and generation. If two people with the same name exist, do not merge
   them without a record that connects them.
6. Work in batches. After every 5-8 confirmed records, pause and summarise what you
   found and what you are checking next.

OUTPUT FORMAT (return this in your final message)
A. Summary: how many records you checked, how many facts confirmed, how many uncertain,
   and which direct ancestor lines you advanced.
B. Confirmed facts table with one row per fact:
   | Person (current ID or proposed ID) | Field | Old value | New value | Source (repository, book/collection, image/page, URL) | Confidence |
C. Proposed new people in the same shape as public/data.json:
   { "id": "...", "data": { "first name": "...", "last name": "...", "gender": "M|F",
     "born": "...", "died": "...", "job": "...", "notes": "..." },
     "rels": { "spouses": ["..."], "children": ["..."] } }
   Use the existing IDs from public/data.json where the person already exists. For new
   people use a short stable lowercase ID (e.g. "manuel_marques_pai_2"). Include a
   "sources" array or a sources table for every new person and every changed fact.
D. Uncertain or conflicting findings: what you found, why it is not confirmed, and what
   record would resolve it.
E. Negative searches: sources/books searched with no result, so nobody repeats the work.
F. Next steps: the top 5 records or archives to check next.

Start by reading public/data.json and listing the missing fields for the direct
ancestors above. Then begin browsing. Do not edit any repository files.
```

---

## 2. Current data gaps (from `public/data.json`, 149 people)

- **Dates:** only 7 birth dates and 2 death dates. All 23 people at generation −3 or
  older have no dates at all.
  - Birth dates: João Filipe (2002), David Silva de Almeida (2004), Rui Manuel dos
    Santos Almeida (1970), Tânia José Marques Silva de Almeida (1974), Magna José
    Marques Silva Vasconcelos (1965), Mariano José Marques da Silva (1971), Nuno
    Rodrigo Marques da Silva (1980).
  - Deaths: Ivo José Marques da Silva (2018), Mariano José Marques da Silva (2004).
- **Names:** 33 people have an unknown first name (mostly spouses/children of
  collateral relatives; many may still be living).
- **Gender:** 13 people have no recorded gender.
- **Occupations:** only 3 — José Silva (carpenter), José Marques (barber and farmer,
  wicker work), Maria Rodrigues Cró (masseuse/embroiderer, kept chickens and sold eggs).
- **Places:** no birth/marriage/death places are stored yet.
- **Notes:** 49 people have notes, mostly family memory. These are leads, not proof.

### Research priority list

1. Herminio de Sousa Almeida + Clarinda Dos Santos Almeida — marriage and primary-record verification of family-confirmed parents (Amador de Almeida + Deolinda do Carmo Sousa; Benjamin dos Santos + Irene Clutilde da Costa; archival variants Benjamim dos Santos + Irene Clotilde da Costa).
2. Martinho Gomes da Silva + Cidália Rodrigues Marques — marriage and parents
   (José Silva, Maria; José Marques, Maria Rodrigues Cró).
3. José Marques + Maria Rodrigues Cró — marriage, baptism, death; parents Manuel
   Marques, Joana das Mercês Marques, Manuel Cró, Virgínia de Jesus.
4. Parents of Amador de Almeida, Deolinda do Carmo Sousa, Benjamin dos Santos, Irene Clutilde da Costa,
   Manuel Marques, Joana das Mercês Marques, Manuel Cró, Virgínia de Jesus, José Silva,
   Maria — the generation before the current oldest layer.
5. Collateral families with notes that can be documented (e.g. João Gomes da Silva's
   seven children in Massachusetts; José Marques in Curaçao; Manuel Cró's death in a
   levada).

## 3. Madeira / Portugal source notes

- **Tombo.pt** — digitised parish books by district and parish; browse the book's
  baptism/marriage/death sections. Images are not searchable by name, so work
  year-by-year around known dates.
- **Digitarq (ABM)** — Arquivo Regional e Biblioteca Pública da Madeira; holds parish
  registers and civil registration, plus passports and other collections useful for
  emigration (Curaçao, Massachusetts, Brazil, Venezuela).
- **FamilySearch** — "Portugal, Madeira, Catholic Church Records, 1538–1911" (images
  and/or index) and Portugal civil registration. Login may be required.
- **Civil registration:** started in Portugal in 1911. Births under 100 years, marriages
  under 50 years, and deaths under 30 years are private under Portuguese archival rules;
  do not pursue living people.
- **Emigration clues:** José Marques → Curaçao (refinery); João Gomes da Silva's
  children → Massachusetts; Sabrina Silva → Brazil. Passport registers at ABM/Digitarq
  can sometimes document emigrants.
- **Language:** records are in Portuguese; dates may be written out ("mil oitocentos e
  ..."), ages may be approximate, and women are usually recorded by their maiden name.

## 4. Follow-up prompt to include living people

The main prompt tells the agent **not** to research or identify living people. That
restriction was there because public parish/civil records do not cover living people
(100/50/30-year privacy windows), the site is published publicly on GitHub Pages, and
I did not want an agent guessing or scraping private profiles. The tree already
contains living people (João Filipe, his parents, and everyone without a recorded
death) — the restriction only stops the agent from *adding new* living people from
public sources.

You can override that with a follow-up message. Paste this after the main prompt (or
send it later in the same conversation):

```text
Follow-up instruction — this overrides the "no living people" rule in the previous
prompt. You may now include living people, with these limits:

1. Living people already in public/data.json may be documented further, and you may
   look for living relatives (for example spouses/children currently marked "Unknown").
2. Use public, lawful sources only: public family/community announcements, obituaries
   of deceased relatives that name surviving family, public parish or association
   notices, public social profiles, public directories, and official public records
   where lawful. Do not create accounts, do not use deception, do not bypass logins,
   CAPTCHAs or paywalls, and respect site terms and rate limits.
3. Do not collect sensitive data: no home addresses, phone numbers, emails, ID
   numbers, financial information, health data, political/religious views, or
   schools/locations/photos of minors.
4. For anyone under 18, report only first name and relationship if a public source
   explicitly states it — nothing else.
5. Never infer private facts. Report only what a named source states, with the URL
   and access date, and quote only the minimum needed to prove the relationship.
6. Return living people in a SEPARATE section titled "Living people — review before
   publishing", clearly marked "living", with the source for each fact. Do not merge
   them into the proposed data.json changes or mark them as confirmed public facts —
   the family will decide what to add to the public site.
7. If no lawful public source exists, write "not found" and stop. Do not guess names
   from social profiles of people with the same name.
```

## 5. Using the result

Reports received so far and the next message to send the agent:

- `docs/research/report-1.md` — first report (24 Dec 2026).
- `docs/research-followup-1.md` — copy-paste follow-up #1: authorises living people
  (with privacy limits), asks for image-level verification of uncertain claims, resolves
  the Martinho / João Gomes / José Silva parentage question, prevents duplicate IDs,
  and broadens the search (paternal line, Curaçao, Massachusetts, FamilySearch, Tombo,
  ABM, civil registration).

Give the agent's report back to an assistant with: *"Apply the confirmed facts from
this report to public/data.json and update the tree."* Facts marked uncertain should not
be applied without further evidence. After any data change run:

```bash
npm run validate:data
npm test
```
