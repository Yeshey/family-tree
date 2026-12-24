# Genealogy research report — João Filipe Silva de Almeida family tree
Date accessed: 24 Dec 2026. Read-only; repo Yeshey/family-tree public/data.json (149 people) not edited.
Line reports: paternal.md, maternal-silva.md, maternal-marques-cro.md (same folder).

**Later family correction:** Hermínio's parents are Amador de Almeida + Deolinda do Carmo Sousa; “Isabela” in this report was incorrect. Clarinda's parents are Benjamin dos Santos + Irene Clutilde da Costa (archival variants Benjamim dos Santos, Irene Clotilde da Costa). Names are family-provided; primary civil/parish records remain pending. The zero-result searches below preserve earlier reported spellings.

## A. Summary
Confirmed record-level facts concentrated in maternal line, Santo António parish, Funchal.
Paternal line (reported at the time as Amador/Isabela and Benjamim/Irene, since corrected by family): 0 records found in ABM Travessa index or public web.
Key correction: Martinho Gomes da Silva's parents are João Gomes da Silva + Maria de Jesus da Silva (1960 marriage image), not José Silva + Maria as in tree. José Silva is likely one generation earlier (candidate: José Gomes da Silva, father of João b.1893).

## B. Confirmed facts
| Person | Field | Old | New | Source | Confidence |
|---|---|---|---|---|---|
| jose_marques | born | — | 27 Jul 1913, sítio do Trapiche, Santo António, Funchal; registered 31 Jul 1913 n.º881 | CRC Funchal Liv.4166 f.441, PT/ABM/CRCFUN/001/00756/000441, https://arquivo-abm.madeira.gov.pt/descriptions/2585401 (image) | confirmed |
| jose_marques | parents/grandparents | Manuel Marques + Joana das Mercês Marques | Manuel Marques Júnior (trabalhador, 47 in 1913, b.c.1866, Santo António) + Joana das Mercês (doméstica, 33, b.c.1880, Santo António); paternal grandparents Manuel Marques + Joana de Jesus (deceased by 1913); maternal António Gomes da Silva (proprietário) + Joana da Encarnação | same birth image | confirmed |
| jose_marques + maria_rodrigues_cro | marriage | — | 19 Oct 1939, CRC Funchal, n.º420, Liv.92 f.423-423v, PT/ABM/CRCFUN/002/00081/000023, https://arquivo-abm.madeira.gov.pt/descriptions/704337 (image) | confirmed |
| jose_marques | job/residence 1939 | barbeiro e agricultor; vimes; Curaçao refinery | agricultor, sítio do Trapiche, Santo António, age 26, single | 1939 marriage image | confirmed |
| jose_marques | died | — | 18 Dec 1984 (index note, dissolved by husband's death, Bol.462 mç.6) | 1939 marriage index | confirmed (index) |
| maria_rodrigues_cro | born/residence | — | b.c.1916/17 (age ~22 in Oct 1939; birth record n.º1567/1916), natural Santo António, sítio da Chamorra, jornaleira [reading] | 1939 marriage image+index | confirmed approx |
| maria_rodrigues_cro | parents | Manuel Cró + Virgínia de Jesus | Manuel Rodrigues Cró (agricultor, Santo António) + Virgínia Rodrigues (doméstica, Santo António) | 1939 marriage image | confirmed |
| manuel_cro + virginia_jesus | marriage | — | 25 Apr 1910 [April reading], Santo António parish, Liv.6720A f.10-10v, PT/ABM/PFUN05/002/00058/000010, https://arquivo-abm.madeira.gov.pt/descriptions/400647 (image f.10 only; f.10v not digitised in object) | confirmed |
| manuel_cro | born/job/residence | levada/pneumonia note | b.c.1881 (29 in 1910), trabalhador, sítio das Precurilhadas [?], Santo António, son of Manuel Rodrigues Cró + Virgínia de Jesus (elder couple, same names) | 1910 marriage image | confirmed |
| virginia_jesus | born | — | b.c.1887 (23 in 1910), empregada no serviço doméstico | 1910 marriage image | confirmed approx |
| martinho + cidalia | marriage | — | 31 Oct 1960, Santo António church, CRC Funchal n.º641 Liv.4030 f.642-642v, PT/ABM/CRCFUN/002/00187/000032, https://arquivo-abm.madeira.gov.pt/descriptions/699099 (image) | confirmed |
| martinho | parents | jose_silva_pai + maria_mae_martinho | João Gomes da Silva + Maria de Jesus da Silva, both deceased by 1960, natural Santo António — TREE CORRECTION | 1960 marriage image | confirmed |
| martinho | born/job/residence | — | b.c.1935 (25 in 1960; birth averbamento 1935), trabalhador agrícola, sítio do Boliqueime, Santo António; death averbamento 4 Mar 1998 [reading] | 1960 marriage image | confirmed approx |
| cidalia | born/residence | — | b.c.1942 (18 in 1960; averbamento 1942), doméstica, sítio da Chamorra, Santo António; father José Marques resident in Curaçau in 1960, mother Maria at Chamorra | 1960 marriage image | confirmed |
| manuel_marques_pai (Manuel Marques Júnior) + joana_mercedes_marques | marriage | — | 1902, Santo António, Liv.6720-A f.8v-9, https://arquivo-abm.madeira.gov.pt/descriptions/400229, bride recorded Joana de Jesus (index; image not opened) | confirmed (index) |
| joana_mercedes_marques | name variants | Joana das Mercês Marques | Joana de Jesus (marriage 1902), Joana Gomes/Gomes da Silva/da Silva (children baptisms 1903-1910), Joana das Mercês (José birth 1913); father António Gomes da Silva explains Gomes da Silva | Travessa baptisms + 1913 birth image | confirmed |
| Manuel Marques Júnior + Joana children | siblings of José | only José in tree | Maria bapt.18 Jul 1903; João 30 Jun 1905; Joana 18 May 1907; António 24 Jun 1910 (all Santo António); José b.27 Jul 1913 | Travessa baptism index | confirmed (index) |
| Elder Manuel Rodrigues Cró + Virgínia de Jesus children | — | — | Manuel bapt.17 Oct 1880 n.º200 Santo António Liv.6682-A f.93 https://arquivo-abm.madeira.gov.pt/descriptions/380903; António 1883; António 1885; Maria 1889 (Santo António) | Travessa baptism index | confirmed (index) |

## C. Proposed new people (JSON shape, do not apply uncertain)
{ "id": "manuel_marques_junior", "data": {"first name":"Manuel","last name":"Marques Júnior","gender":"M","born":"c.1866 Santo António, Funchal","job":"Trabalhador/agricultor"}, "rels":{"spouses":["joana_mercedes_marques"],"children":["jose_marques"],"parents":["manuel_marques_senior","joana_de_jesus_marques"]} }
Note: tree's manuel_marques_pai is probably this Manuel Júnior; his father is Manuel Marques (senior).
{ "id": "manuel_marques_senior", "data":{"first name":"Manuel","last name":"Marques","gender":"M","job":"Trabalhador"}, "rels":{"spouses":["joana_de_jesus_marques"],"children":["manuel_marques_junior"]} }
{ "id": "joana_de_jesus_marques", "data":{"first name":"Joana","last name":"de Jesus","gender":"F","died":"before Jul 1913"}, "rels":{"spouses":["manuel_marques_senior"]} }
{ "id": "antonio_gomes_silva", "data":{"first name":"António","last name":"Gomes da Silva","gender":"M","job":"Proprietário"}, "rels":{"spouses":["joana_encarnacao"],"children":["joana_mercedes_marques"]} }
{ "id": "joana_encarnacao", "data":{"first name":"Joana","last name":"da Encarnação","gender":"F","job":"Doméstica"}, "rels":{"spouses":["antonio_gomes_silva"]} }
{ "id": "manuel_rodrigues_cro_senior", "data":{"first name":"Manuel","last name":"Rodrigues Cró","gender":"M"}, "rels":{"spouses":["virginia_jesus_senior"],"children":["manuel_cro"]} }
{ "id": "virginia_jesus_senior", "data":{"first name":"Virgínia","last name":"de Jesus","gender":"F"}, "rels":{"spouses":["manuel_rodrigues_cro_senior"]} }
{ "id": "joao_gomes_silva_pai_martinho", "data":{"first name":"João","last name":"Gomes da Silva","gender":"M","died":"before Oct 1960","notes":"Father of Martinho per 1960 marriage image. Possibly same as joao_gs in tree (7 children in Massachusetts) — UNPROVEN, do not merge yet."}, "rels":{"spouses":["maria_jesus_silva"],"children":["martinho"]} }
{ "id": "maria_jesus_silva", "data":{"first name":"Maria de Jesus","last name":"da Silva","gender":"F","died":"before Oct 1960"}, "rels":{"spouses":["joao_gomes_silva_pai_martinho"]} }
Siblings to add if desired: Maria/João/Joana/António Marques (children of Manuel Júnior+Joana, bapt.1903/1905/1907/1910 Santo António); Manuel/António/António/Maria Cró (elder couple, bapt.1880/1883/1885/1889).

## D. Uncertain / conflicting
- João Gomes da Silva b.15 Jul 1893 Santo António, son of José Gomes da Silva + Maria de Jesus da Silva (Liv.6686-A f.46, index) — strong candidate for Martinho's father (age 42 at Martinho birth 1935) and explains tree José Silva+Maria as grandparents. Needs image + his marriage to Maria de Jesus da Silva (not found in Travessa) to confirm. Note mother and wife would share name Maria de Jesus da Silva.
- Is joao_gs (7 children Massachusetts) Martinho's father, or a brother/uncle? If father, Martinho's siblings Vera/Maria Ascenção/Olivia may be João's children, and Massachusetts children are half/full siblings. Unproven.
- Manuel Cró levada/pneumonia death: not yet documented; civil death record Santo António/Funchal would test it.
- Maria Rodrigues Cró exact birth: record n.º1567/1916 not opened.
- Virgínia de Jesus (younger) parents: on f.10v of 1910 marriage, not in digital object. Tombo.pt Santo António marriage book 1910 or FamilySearch image may have it.
- Elder Cró marriage 1870-1885 negative in Travessa; may be pre-1870/other parish.
- Paternal line entirely undocumented; Amador/Benjamim may be mainland, other island, or post-index marriages. Clarinda living — no records sought.

## E. Negative searches (summary; full lists in line reports)
Travessa marriages: Amador de Almeida × Isabela/Isabel 1880-1962 =0, groom-only=0; Benjamim dos Santos × Irene 1880-1962=0 (groom-only hits: Senhorinha de Freitas 1930, Augusta de Jesus 1902 — non-matches); Herminio × Clarinda 1950-1962=0; Manuel Marques × Joana das Mercês (that exact name)=0; João Gomes da Silva × Maria de Jesus da Silva=0.
Travessa baptisms: Amador+Isabel children=0; Benjamim+Irene children=0; João Gomes+Maria de Jesus children 1920-1950=0 (post-1911 civil).
Passports: José Marques Curaçao 1915-1962=0; João Gomes da Silva Massachusetts=0 (index mostly pre-1915).
Web/Geneanet/MyHeritage/Geni exact couples: no usable hits (see line reports).

## F. Next steps
1. FamilySearch free login (João to create) — Madeira Catholic Records 1044-1990 collection 4426199; search Santo António baptisms/marriages: elder Cró, Manuel Marques senior, António Gomes da Silva, João Gomes da Silva b.1893 image, Virgínia younger parents.
2. Ask family: paternal parish/origin (Amador, Benjamim, Herminio/Clarinda marriage place/year); Martinho siblings' relation to Massachusetts children; Manuel Cró death year/place.
3. ABM Travessa images behind Archeevo login (some baptisms) — check if free registration opens them.
4. Civil records via Conservatória/ABM certificate request for post-1962 marriages (Herminio+Clarinda) if family consents.
5. Tombo.pt Santo António books pre-1911 browse around 1860-1910 for Marques/Cró/Gomes da Silva generations.
