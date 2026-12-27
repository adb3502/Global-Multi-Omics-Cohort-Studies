# Omics studies of healthy populations

Studies with published omics data on healthy or population-based participants: searchable table, maps and data files.

- [World](https://adb3502.github.io/Global-Multi-Omics-Cohort-Studies/)
- [India](https://adb3502.github.io/Global-Multi-Omics-Cohort-Studies/india.html)
- [Version published with the paper](https://adb3502.github.io/Global-Multi-Omics-Cohort-Studies/published-2026/), unchanged

First published as Figure 3 of Asthana et al., "The BHARAT study: a multi-modal, multi-omics investigation of aging signatures in the Indian population", Aging, 2026, [doi:10.18632/aging.206373](https://doi.org/10.18632/aging.206373). Data last checked December 27, 2026. Changes: [CHANGELOG.md](CHANGELOG.md).

## Inclusion criteria

1. Healthy volunteers or a population-based sample.
2. At least one published omics dataset. Candidate-gene assays and small marker panels are excluded.
3. Description in a peer-reviewed paper, a preprint or on an official website.
4. At least 100 participants.
5. Enrollment under way or complete.

226 studies are included. A further 33 are listed as not included: 24 with hospital-based, health-system, case-control or paid-service recruitment, and 9 with no published omics data. Sub-studies of a listed study, consortia, pooled reference panels, biorepositories without a reported enrollment, and microbiome surveys with a single visit are not listed.

| Region | Studies | Two or more layers, n ≥ 100 each |
|---|---:|---:|
| Europe | 77 | 71 |
| North America | 38 | 34 |
| East Asia | 28 | 23 |
| South Asia | 20 | 7 |
| Latin America | 19 | 11 |
| Oceania | 13 | 8 |
| Africa | 11 | 8 |
| Middle East | 10 | 3 |
| Southeast Asia | 10 | 7 |
| **All** | **226** | **172** |

## Study design

| Design | Definition | Included studies |
|---|---|---:|
| Longitudinal cohort | Participants followed over time by repeat examination, questionnaire, or linkage to registries or health records | 207 |
| Cross-sectional | One assessment per participant, no follow-up | 25 |
| Trial-based | Participants recruited to an intervention trial, including post-trial cohorts | 15 |
| Biobank | Samples and data stored for unspecified future research | 12 |
| Case-control | Participants selected by disease status, with controls without the disease | 0 |
| Not stated | Design not reported, or participants pooled from studies of different designs | 3 |

Studies with two or more designs (35 of 226) are counted under each.

## Definitions

- **Enrolled:** most recent reported number of participants enrolled.
- **Omics layers:** genomics, epigenomics, transcriptomics, proteomics, metabolomics, microbiome. A layer is counted when data on healthy or population-based participants have been published. Layers in the protocol, collected, assayed or scheduled, with no data published, are recorded as unpublished (`layers_unpublished`; 20 studies on the map).
- **Study status:** ongoing (recruitment, follow-up or sample collection in progress), enrollment complete, or not stated. Recorded for studies with unpublished layers, with source and date.
- **n per layer:** participants recruited as patients are excluded; for case-control datasets, n is the number of controls. Patient samples are listed in `data/omics_layers.csv`. Samples taken before diagnosis are counted and marked.
- **Participant selection not reported:** eight layers, three of them from ROSMAP (post-mortem brain tissue, donors with and without dementia), are counted. Reasons are in the `sampled` column of `data/omics_layers.csv`.
- **Panel size:** panels of about 50 proteins or fewer and datasets of fewer than 20 participants were not added in the December 27 recheck.
- **Aging study:** aging, longevity or late-life health as a main aim (70 studies).
- **Omics at ages ≤30 to ≥80:** youngest participant aged 30 or younger and oldest aged 80 or older in at least one omics dataset. 82 studies were assessed, 28 included studies qualify, and 30 of the 82 do not report the ages of the participants with omics data.
- **Participants with omics data:** sum over studies of the n of the largest omics layer. Layers without a reported n are excluded.
- **Country:** country of recruitment of the participants with omics data (ASPREE, Australia, 12,343 of 12,978; CARRS, Pakistan). EPIC, with ten countries, is counted in the world and Europe totals.
- **Population:** World Bank, 2025 (SP.POP.TOTL, CC BY 4.0), through [datasets/population](https://github.com/datasets/population); Ministry of the Interior for Taiwan, end of 2025.

The omics score of 0 to 5 in the published table is replaced by the number of published layers. Earlier scores are in `data/changes_since_paper.csv`.

## Files

| File | Content |
|---|---|
| `data/cohorts.csv` | One row per study: place, design, enrollment, omics layers, category, sources, date checked |
| `data/omics_layers.csv` | One row per study and layer: n and source |
| `data/data_access.csv` | Access route, eligible applicants, fee, conditions, summary statistics and source |
| `data/open_datasets.csv` | Open datasets: accession, link, n and contents |
| `data/countries.csv` | Population and participants with omics data by country |
| `data/omics_age_ranges.csv` | Age range of participants with omics data: layer, n, note and source |
| `data/changes_since_paper.csv` | The 102 rows of the published table beside current values |
| `data/published_table.csv` | The published table |
| `data/india_aging_studies_without_omics.csv` | Aging studies in India with no published omics data found |
| `data/india_cohorts_by_state_bharatviz.csv` | Included studies by state of the coordinating center, BharatViz format |
| `boundaries/` | Map boundaries, with sources and licenses |

`data/cohorts.json` and `data/india_aging_studies_without_omics.json` hold the same data for the web pages. File names and the column `cohort_id` are unchanged from the earlier version.

## Tests

`node tests/filters.test.js` compares the filters with the CSV files (`--all` for every combination). `tests/page.test.js` checks both pages and needs `jsdom`. `tests/touch.html` runs touch events in a browser.

## Limitations

- Enrollment could not be confirmed for 39 of the 259 studies, and 62 totals come from one unrepeated reading. The `enrolled_check` column records this.
- Studies were identified through literature and web searches. Coverage is likely lower for countries that publish less in English.
- Sites are the coordinating center or main recruitment site, including for national studies.
- The list of aging studies in India without omics data is not exhaustive.

## Corrections

[Report a correction or a missing study](https://github.com/adb3502/Global-Multi-Omics-Cohort-Studies/issues/new?template=correction.yml), with a link to the source.

## Credits

- India boundary: Survey of India, via [DataMeet](https://github.com/datameet/maps) (CC BY 4.0). Details in [boundaries/README.md](boundaries/README.md).
- Other boundaries: [Natural Earth](https://www.naturalearthdata.com/), public domain.
- State file format: [BharatViz](https://github.com/saketlab/bharatviz) by Saket Choudhary (MIT license).
- [D3](https://d3js.org/) and [TopoJSON](https://github.com/topojson/topojson-client) (ISC license); [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans) (SIL Open Font License).
- Literature search: PubMed and OpenAlex.
