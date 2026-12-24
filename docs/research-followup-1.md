# Follow-up #1 — message to paste to the browser agent

Paste this after the agent's first report (`docs/research/report-1.md`). It overrides
the "no living people" rule, asks for verification of the risky/uncertain findings,
and broadens the search.

```text
Follow-up #1 — corrections, verification, living people, and broader search

Thank you — good progress on the maternal Marques/Cró lines. Please continue in the
same read-only mode (do not edit public/data.json or any repository file) and return a
new report with the same A-F sections, plus a separate section "Living people — review
before publishing".

A. LIVING PEOPLE — the family now authorises you to include living people, with limits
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
5. Never infer private facts. Report only what a named source states, with the URL and
   access date, and quote only the minimum needed to prove the relationship.
6. Return living people in a SEPARATE section titled "Living people — review before
   publishing", clearly marked "living", with the source for each fact. Do not merge
   them into the proposed data.json changes or mark them as confirmed public facts —
   the family will decide what to add to the public site.
7. If no lawful public source exists, write "not found" and stop. Do not guess names
   from social profiles of people with the same name.

B. CORRECTIONS AND VERIFICATION NEEDED ON YOUR REPORT
1. Index-only claims: label every fact "confirmed (image)" or "confirmed (index only —
   image not viewed)". Give a full URL/permalink and exact transcription (names, ages,
   parents, dates, places, occupations, witnesses) for every index-only claim,
   including José Marques's 1984 death (Bol. 462 mç. 6), the 1902 marriage, the
   1903-1910 baptisms, the elder Cró baptisms of 1883/1885/1889, Maria Rodrigues Cró's
   1916 birth (n.º 1567/1916), Martinho's 1935 birth and 1998 death averbamentos, and
   Cidália's 1942 averbamento. Also include the full contents of your three line
   reports (paternal.md, maternal-silva.md, maternal-marques-cro.md).
2. Martinho's parentage (most important): the 1960 marriage image says João Gomes da
   Silva + Maria de Jesus da Silva, while the tree has José Silva + Maria. Open the
   1893 baptism image (João, son of José Gomes da Silva + Maria de Jesus da Silva) and
   the 1960 marriage image and answer:
   - Is José Gomes da Silva the carpenter ("carpinteiro") who died young of alcoholism
     in the family notes, or a different man?
   - Who exactly is Maria de Jesus da Silva: João's mother, his wife, or two different
     women with the same name? Quote the names and parentages from both records.
   - Is João Gomes da Silva b. 15 Jul 1893 the same person as the tree's joao_gs (the
     man with 7 children in Massachusetts), or a different João? Is he Martinho's
     father?
   - Are Vera Gomes da Silva, Maria Ascenção Gomes da Silva and Olivia Gomes da Silva
     Martinho's siblings or children of João? Find their birth/baptism records (civil
     registration from 1911 if needed) and any records naming their parents.
   - Find João Gomes da Silva's marriage record (civil or parish) and death record;
     find Martinho's full birth record (1935 averbamento).
   Give a clear recommendation: which existing IDs keep or relink, and whether José
   Silva + Maria move up one generation to grandparents.
3. Joana das Mercês Marques name variants and her children:
   - Confirm with images which name appears in the 1902 marriage (Joana de Jesus?), the
     1903-1910 baptisms (Joana Gomes / Gomes da Silva?), and the 1913 birth (Joana das
     Mercês). Confirm her parents António Gomes da Silva + Joana da Encarnação from the
     1913 image; then find their marriage, deaths and parents (next generation back).
   - IMPORTANT — do not add duplicate children: the tree ALREADY contains António
     Marques, Luís Marques, João Marques ("João de cima"), Maria Marques and Joana
     Marques ("Joaninha") as children of joana_mercedes_marques. In the current tree they
     are attached to an unknown "second partner" (id joana_partner2: "Segundo
     companheiro de Joana das Mercês Marques; nome desconhecido"). Your report lists
     Maria/João/Joana/António as siblings "to add" — use the existing people instead.
   - Open the 1903-1910 baptism images and tell us, child by child, who the father is
     named as. If it is Manuel Marques Júnior for all of them, then the "second partner"
     is unsupported by records: recommend relinking those children to manuel_marques_pai
     and merging/removing joana_partner2 (or tell us what evidence supports a second
     partner).
   - Confirm whether the 1907 Joana is the tree's joaninha, the 1905 João is the tree's
     joao_marques ("João de cima"), and whether Luís Marques (not in your 1903-1910
     list) has a birth/baptism record (civil registration 1911-1914 if needed) or is a
     family-memory person/error.
4. Manuel Marques Júnior: the tree's existing manuel_marques_pai is probably the same
   man. Do NOT create a new person id manuel_marques_junior — propose updating the
   existing ID with his full name, approximate birth, occupation, parents (Manuel
   Marques senior + Joana de Jesus), and find records for the senior couple (marriage,
   baptism, death, parents). Same rule for every proposed person: check the existing 149
   IDs first and reuse them; list genuinely new people separately and clearly.
   Also note your proposed joao_gomes_silva_pai_martinho + maria_jesus_silva may be the
   same people as existing tree entries (joao_gs / jose_silva_pai / maria_mae_martinho)
   one generation up. Do not create duplicates; give us a relink plan using existing IDs
   where possible.
5. Cró family: distinguish clearly the elder couple Manuel Rodrigues Cró + Virgínia de
   Jesus (parents of Manuel Cró b. c.1881) from the younger Manuel Cró + Virgínia de
   Jesus (married 1910). Confirm which Virgínia is which, find the missing f.10v of the
   1910 marriage (Virgínia's parents) on Tombo.pt/FamilySearch, and the elder couple's
   marriage (pre-1870/other parish) and children. Open Maria Rodrigues Cró's birth
   record n.º 1567/1916 and her death record; find Manuel Cró's death record to test
   the levada/pneumonia story (date/place). Clarify whether the 1939 marriage names
   Maria's parents as "Manuel Rodrigues Cró + Virgínia Rodrigues" or "Virgínia de
   Jesus". Also find João Silvino Cró's birth record and parents.
6. José Marques: confirm the death of 18 Dec 1984 with image/record and place; find
   Curaçao emigration/passport/arrival/refinery records; confirm the 1939 marriage
   details. Keep family-memory notes (barber, wicker, Curaçao refinery) and ADD record
   facts rather than replacing them.
7. Martinho + Cidália: confirm the 31 Oct 1960 marriage, Martinho's birth c.1935 and
   death 4 Mar 1998 from images; Cidália's birth c.1942 if public or family-provided.
8. In general: do not overwrite family-memory jobs/notes with a single record's
   "agricultor" — add dated record facts in notes or separate fields. Use existing IDs;
   no duplicate people. Put places in separate fields (born place / died place /
   married / residence), dates in born/died; keep citations in the report (and
   optionally a sources field).

C. MORE RESEARCH — PEOPLE AND PLACES STILL MISSING
Paternal line (currently zero records):
- Search ALL Madeira parishes, not just Santo António/Travessa: Funchal (Sé, São
  Martinho, Monte, São Roque, Santa Luzia, São Pedro, Santo António), Câmara de Lobos,
  Ribeira Brava, Calheta, Ponta do Sol, Machico, Santa Cruz, Santana, São Vicente, Porto
  Moniz, Porto Santo, etc. Search spelling variants: Hermínio / Herminio, Amador de
  Almeida / Amador Almeida, Deolinda do Carmo Sousa, Benjamin / Benjamim dos Santos,
  Irene Clutilde / Clotilde da Costa, Clarinda dos Santos / Clarinda de Jesus, "de Sousa Almeida"
  vs "Sousa Almeida". “Isabela” was an incorrect earlier family name, not a variant.
- Search Amador de Almeida + Deolinda do Carmo Sousa marriage and Benjamin dos Santos + Irene Clutilde da Costa marriage
  (approx 1900-1935) and Herminio + Clarinda marriage (approx 1955-1975; marriages over
  50 years old may be public — try civil registration 1963-1976 at ABM/CRC Funchal).
  Also search their baptisms/deaths and Herminio's siblings (António Amador de Almeida,
  José Sousa Almeida, Unknown de Almeida). Luís Miguel's birth only if public or
  family-provided.
- Family has now confirmed the parents' names; ask only for the paternal parish/origin and Herminio + Clarinda's marriage place/year, and verify the names in primary records.
- If Madeira yields nothing, search mainland Portugal (FamilySearch Portugal
  parish/civil records, Tombo.pt, Arquivo Distrital) and emigration destinations
  (Venezuela, Brazil, USA, France, Jersey/Guernsey, South Africa).

Living people (public lawful sources only, separate section):
- Try to fill the 33 Unknown names/relationships, prioritising: João Gomes da Silva's
  7 children in Massachusetts (US census 1920-1950, passenger manifests,
  naturalization, Massachusetts vital records/death index, obituaries,
  Portuguese-American newspapers); Sabrina Silva (Brazil); spouses/children of
  Martinho and Cidália's children; the Unknown spouses/children of Sandro, Carlo,
  Hélder, Almerino, Suraida, Joana, António, Rubina, João Marques, Joaninha, Marco,
  Sónia, Carla and Graça; Herminio's unknown sibling.
- Do not collect sensitive data; do not publish minors' details; put living people in
  the separate "Living people — review before publishing" section with source URLs.

Other archives and record sets:
- Madeira civil registration (CRC Funchal / ABM) for post-1911 births/marriages/deaths
  (e.g. 1916 Maria, 1935 Martinho, 1942 Cidália, 1960 marriage, 1984 death). For
  records inside privacy windows, note what a family member could request at the
  Conservatória rather than seeking the record yourself. Also try ABM for 1911-1976
  civil marriage books across Funchal parishes.
- FamilySearch: free account needed — Madeira Catholic Church Records 1044-1990
  (collection 4426199), Portugal civil registration, and catalog searches for Madeira
  passport/emigration/census collections. If you cannot log in, tell us exactly what
  you would search and which film/image numbers, and we will have João log in.
- Tombo.pt: browse Santo António and all Funchal/Madeira parish books pre-1911 around
  1850-1911 for Marques, Cró, Gomes da Silva, Rodrigues, Jesus, Encarnação; also look
  for the missing f.10v of the 1910 Santo António marriage book (Liv.6720A) and any
  duplicate copy of that book.
- ABM Archeevo images behind login: if free registration is needed, tell us exactly
  which images/books are restricted so João can register — do not bypass.
- ABM other collections: passports/emigration registers (search variants and 1915-1962
  beyond the Travessa index), censuses/electoral rolls (1864-1981) for Trapiche,
  Chamorra, Boliqueime, Precurilhadas; notarial records (proprietário António Gomes
  da Silva); military recruitment/matrícula records for men born c.1860-1940; cemetery
  records in Funchal; Diário de Notícias da Madeira / Jornal da Madeira / A Madeira
  newspapers for obituaries and emigration notices.
- Curaçao: National Archives of Curaçao (Nationaal Archief Curaçao) — civil registry,
  population registers, passenger lists; Shell/CPIM refinery personnel records (Dutch
  National Archives / Shell archive); Amigoe di Curaçao, La Prensa and Papiamentu
  newspapers; check whether José Marques's death (18 Dec 1984) and wife Maria's
  movements are recorded in Curaçao or Madeira.
- USA: Ellis Island/passenger manifests, US Census 1920/1930/1940/1950, WWI and WWII
  draft cards, naturalization records, Massachusetts birth/marriage/death indexes,
  Portuguese-American newspapers and obituaries for João Gomes da Silva b.1893 and
  his 7 Massachusetts children; check if he is Martinho's father or a brother/uncle.
- Brazil: FamilySearch Brasil, Arquivo Nacional, São Paulo immigration records for
  Sabrina Silva. Also consider Madeiran emigration destinations if the paternal line
  is not in Madeira: Venezuela, Hawaii, South Africa, Jersey/Guernsey, France, UK,
  Canada, Australia.
- Mainland Portugal: FamilySearch Portugal parish/civil records, Tombo.pt, Arquivo
  Distrital, Arquivo Nacional Torre do Tombo, military archives — if Madeira yields
  nothing for Amador/Almeida or Benjamim/Santos.
- Genealogy trees (Geneanet, MyHeritage, Geni, WikiTree) only as leads; never treat
  unsourced trees as confirmation.

D. OUTPUT
- Same A-F structure as before, plus "Living people — review before publishing".
- Separate confirmed (image), confirmed (index only), and hypothesis; include full
  citations and exact transcriptions; include negative searches.
- Top next steps: 1) resolve Martinho / João Gomes / José Silva parentage with images;
  2) open the missing images (1893 baptism, f.10v of the 1910 marriage, 1916 birth,
  1902 marriage, 1903-1910 baptisms); 3) broaden the paternal search; 4) living
  relatives via public records; 5) Curaçao and Massachusetts emigration records.
```
