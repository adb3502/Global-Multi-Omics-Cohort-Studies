# Global multi-omics cohort studies

An interactive map of cohorts that have published omics data on healthy or population-based volunteers, with the data behind it.

- [World map](https://adb3502.github.io/Global-Multi-Omics-Cohort-Studies/)
- [India map](https://adb3502.github.io/Global-Multi-Omics-Cohort-Studies/india.html)
- [Version published with the paper](https://adb3502.github.io/Global-Multi-Omics-Cohort-Studies/published-2026/), kept unchanged

The map first appeared as Figure 3 of Asthana et al., "The BHARAT study: a multi-modal, multi-omics investigation of aging signatures in the Indian population", Aging, 2026, [doi:10.18632/aging.206373](https://doi.org/10.18632/aging.206373). This version was checked on December 27, 2026. [CHANGELOG.md](CHANGELOG.md) lists what changed.

## What the map counts

**226 cohorts are counted.** Each one meets all five of the paper's inclusion criteria:

1. It recruited healthy volunteers or a population-based sample, not only people with a disease.
2. It has generated at least one omics dataset from biological specimens. Here that means a published genome-wide or similarly broad dataset. A handful of candidate genes or a small marker panel doesn't count.
3. It is described in a peer-reviewed paper, a preprint or an official website.
4. It has at least 100 participants.
5. Enrollment is under way or finished.

Two groups are drawn but not counted:

- **24 rings:** cohorts with omics whose people came through hospitals, health systems, case-control studies or a paid service.
- **9 dashed circles:** real cohorts with no published omics data yet.

People are counted once. A study inside a larger listed cohort is recorded in the data file but not drawn. Networks, catalogs, pooled panels and sample stores with no enrolled total are left out, and so are microbiome-only surveys with a single visit.

| Region | Counted cohorts | Multi-omics |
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

## Definitions

- **Enrolled** is people who joined, not the target and not the number of samples.
- **Published layers** is how many of six omics layers have published data: genomics, epigenomics, transcriptomics, proteomics, metabolomics and microbiome.
- **Multi-omics** means two or more published layers with at least 100 people each. 172 cohorts qualify.
- **Who counts towards a layer.** People picked because they were already ill when the sample was taken don't count. Where a study compared patients with people without the illness, only the comparison group counts. The patients are listed on the card as patient samples, and in `data/omics_layers.csv`. Blood taken before anyone was diagnosed counts, and is marked as such.
- **Brain donors:** three of ROSMAP's layers were measured in brain tissue after death, from people with and without dementia. They are counted for now.
- **Unclear layers:** ROSMAP's three and five others, whose sources don't say enough about who was measured, are counted and marked "Counted, but unclear" on the card. The `sampled` column of `data/omics_layers.csv` gives the reason.
- **How broad a layer has to be.** Panels of about 50 proteins or fewer, and sets of fewer than 20 people, weren't added in the December 27 recheck.
- **Planned layers** are listed separately and never added to the published count. The same rule applies to every cohort, including BHARAT.
- **Aging study** means aging, longevity or late-life health is a main aim. 70 cohorts qualify, and 57 of them are multi-omics.
- **Omics at all adult ages** means the people behind at least one broad omics dataset run from 30 or younger to 80 or older. 28 counted cohorts and one ring show it, seven of them aging studies. 82 likely cohorts were read for this, and 30 of those don't state the ages of the people with omics, so 28 is a minimum. No South Asian cohort could be confirmed. BHARAT is marked as planned.
- **People measured**, in the country chart, is the largest single omics dataset of each counted cohort, added up by country. Rings are not included. A cohort in two countries sits where its people with omics were recruited: CARRS in Pakistan, ASPREE in Australia, home to 12,343 of its 12,978. EPIC is left out, because its people are in several countries. Some datasets are larger than the number shown, where a source gave only the part it analyzed. Population is the World Bank's figure for 2025 (SP.POP.TOTL, CC BY 4.0), read through the [datasets/population](https://github.com/datasets/population) copy; Taiwan's is from its Ministry of the Interior, end of 2025. The chart's dividing lines are round numbers, except the world average in the per million view.
- **Region** is where the cohort is based. South Asian participants in cohorts elsewhere aren't in the South Asia count.
- **Unverified** on the map means the enrolled total wasn't read in the paper itself, or none could be confirmed. The `enrolled_check` column says which.

The paper scored omics coverage from 0 to 5. This version uses the plain count of published layers instead, because anyone can recheck it. The earlier score is kept in `data/changes_since_paper.csv`.

## Files

| File | What it holds |
|---|---|
| `data/cohorts.csv` | Every cohort, with place, size, layers, category, sources and the date checked |
| `data/omics_layers.csv` | One row per cohort and layer, with people measured and the source |
| `data/data_access.csv` | How outside researchers can get each cohort's omics data: route, who can apply, cost, free summary data and the source |
| `data/open_datasets.csv` | Omics datasets that anyone can download: accession, link, people and what the files hold |
| `data/countries.csv` | Population and people measured per country, for the chart on the world page |
| `data/omics_age_ranges.csv` | Ages of the people with omics in the cohorts checked, with layer, people, note and source |
| `data/changes_since_paper.csv` | The 102 rows of the published table beside their current values |
| `data/published_table.csv` | The published table as it was |
| `data/india_aging_studies_without_omics.csv` | Indian aging studies with no published omics found |
| `data/india_cohorts_by_state_bharatviz.csv` | Counted cohorts by the state of their coordinating site, ready to load in BharatViz |
| `boundaries/` | Map outlines, with sources and licenses |

`data/cohorts.json` and `data/india_aging_studies_without_omics.json` are what the pages read.

## Limits

- 39 of the 259 cohorts drawn have no confirmed enrolled total, and 62 more have a total that wasn't double-checked. Both are marked unverified.
- Cohorts were found through literature and web searches, so some are missing, most likely in countries that publish less in English.
- A dot marks the coordinating center or main site, even when a study recruits nationwide.
- The Indian aging studies without omics are a selection. One-off surveys are left out.

## Report a correction

Open a [correction](https://github.com/adb3502/Global-Multi-Omics-Cohort-Studies/issues/new?template=correction.yml) with a link to the source. Missing cohorts are welcome there too.

## Credits

- India's external boundary: Survey of India, via [DataMeet](https://github.com/datameet/maps) (CC BY 4.0). Details in [boundaries/README.md](boundaries/README.md).
- Other countries: [Natural Earth](https://www.naturalearthdata.com/), public domain.
- The India state file follows the format of [BharatViz](https://github.com/saketlab/bharatviz) by Saket Choudhary (MIT license).
- [D3](https://d3js.org/) and [TopoJSON](https://github.com/topojson/topojson-client) (ISC license), and [IBM Plex Sans](https://github.com/IBM/plex) (SIL Open Font License).
- Many cohort records were found through PubMed and OpenAlex.
