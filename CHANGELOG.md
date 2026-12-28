# Change log

## December 28, 2026

- Records are called studies, since not all of them are cohorts. New field for study design in `data/cohorts.csv` (`design`, `design_note`, `design_source`), with a filter and a chart. Counts are unchanged: 226 studies included.
- Pages rebuilt: search, filters, study table and map on one screen; map shading by number of studies, participants with omics data, participants per million population or number of omics layers; number of studies beside each filter option.
- Omics filters: exact or minimum number of layers, and all or any of the selected layers. Correction: the filter for two or more layers also returned studies with unpublished layers.
- Five layers with newly found data: UK Biobank transcriptomics (n=4,452), Genes & Health transcriptomics (1,521), Long Life Family Study epigenomics (813), ROSMAP serum metabolomics (530), AMANHI microbiome (61).
- Unpublished layers: new filter, on by default. Studies matched with unpublished layers are listed and counted apart from n. The label "planned" is replaced by "unpublished", and `layers_planned` is renamed `layers_unpublished` in `data/cohorts.csv`.
- Study status checked at the source for the 20 studies that had unpublished layers: 15 ongoing, 4 with enrollment complete, 1 not stated. New fields `study_status`, `study_status_detail`, `study_status_source`, `study_status_date`.
- Korean Genome Project: genomics n changes from 4,157 to 4,596, the healthy participants in the 2026 paper (10,239 genomes). The 5,643 participants with a diagnosed disease are listed as patient samples. The 4,157 genomes of the 2024 paper included 3,071 healthy controls. South Korea, participants with omics data: 230,726 to 231,165.
- Data access notes and other free-text notes reworded. Values unchanged.
- Tests for the filters and pages in `tests/`.

## December 27, 2026

Every row of the published table was checked against the cohort's own papers or site, and a wider search added missing cohorts.

**Data**

- The map now counts 226 cohorts: 55 from the published table and 171 added.
- Of the other 47 rows in the published table, 12 are drawn as rings (hospital, case-control or similar recruitment), 9 have no published omics yet, 6 are inside another listed cohort and 20 are no longer drawn. `data/changes_since_paper.csv` gives the reason for each.
- 29 enrollment figures changed by more than 10%. The usual reasons were a newer count, or a target, sample total or genotyped subset in place of people enrolled.
- 47 pins moved by more than 100 km. Most now sit at the coordinating center instead of a country's midpoint.
- The 0 to 5 omics score is replaced by a count of published layers. Unpublished layers are listed apart.
- Every value has a source link and a check date. Totals that couldn't be confirmed are marked unverified.

- Omics layers were rechecked at their sources: 118 missing layers were added in 90 cohorts, and 24 layers that had no head count now have one. Cohorts with two or more layers go from 135 to 172.
- People who were already ill when sampled no longer count towards a layer. Where a study compared patients with others, only the comparison group counts. This changes Kailuan, NAKO, Qatar Biobank, the Malaysian Cohort, CanPath, Sydney MAS, the Tromso Study, the Drakenstein study and BWHS.
- Gene expression from breast tumors no longer counts as omics of healthy people, in NHS (835 women) and BWHS (417). Both cards still list it as patient samples. NHS moves from "some data open" to "on request".

**India**

- New India map with ten counted cohorts. Added since the paper: LASI-DAD, SANSCOG, the Tata Longitudinal Study of Aging, LoCARPoN, GARBH-Ini, cVEDA, the Pune Maternal Nutrition Study, Mumbai's SARAS KIDS and IndiGen.
- 13 aging studies without published omics are shown apart.
- BHARAT's enrollment target is now 6,000, the pilot target for Karnataka and Gujarat combined (study team, December 2026). The protocol paper said 5,000.

**Map**

- India is drawn with its official external boundary as published by the Survey of India.
- New design with search, filters, region views and a table, and it works on a phone.
- The two-or-more-layers filters also show cohorts that get there with unpublished layers, such as BHARAT. They stay outside the published count.
- New filter for cohorts with omics at all adult ages, with the source on each card and in `data/omics_age_ranges.csv`.
- Plainer page titles. The totals now sit above the table.
- New chart on the world page: population against people measured, by country, with aging studies and per million views.
- The cohort table has its own region, type and omics layer filters, tied to the map, sorts by column and opens details in the row. Its drop-downs, the map's and the chart's show how many counted cohorts match.
- The published version moved to `published-2026/`. The map file itself is unchanged.

## January 13, 2026

Version published with the paper: 102 cohorts. Kept at `published-2026/`.
- Every cohort now says how its omics data can be obtained: some data open, on request, not published yet, not available, or no statement found. `data/data_access.csv` has the route, cost and source for each, and `data/open_datasets.csv` lists the datasets anyone can download.
