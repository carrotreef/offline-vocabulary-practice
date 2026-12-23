# Attribution / 署名与来源

All three files in this directory are independently formatted **data**, distributed separately from the software, under [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/). The source project identifies **Browne, C., Culligan, B., and Phillips, J.** as the licensors of both word lists. No affiliation or endorsement is implied.

## Sources

- **New General Service List (NGSL 1.2, 2023)** — Browne, C., Culligan, B., & Phillips, J. [Official page and license](https://www.newgeneralservicelist.com/new-general-service-list); [official easy-English definitions workbook](https://www.newgeneralservicelist.com/s/NGSL_12_with_English_definitions.xlsx).
- **New Academic Word List (NAWL 1.2, 2023)** — Browne, C., Culligan, B., & Phillips, J. [Official page and license](https://www.newgeneralservicelist.com/new-academic-word-list); [official easy-English definitions CSV](https://www.newgeneralservicelist.com/s/NAWL_12_with_en_definitions.csv); [official alphabetized description and word list](https://www.newgeneralservicelist.com/s/NAWL_12_alphabetized_description.txt).

Official page citation references date the initial word lists to 2013; the downloaded versions are the 1.2 releases. Source files were downloaded and checked 2026-12-23. The links on the official pages include the easy-English-definition downloads. The resulting TSVs are an adaptation (format/column selection and, where needed, headword filtering), not the official original files or a translation. Do not label the definitions Chinese.

## Files / modifications

- `ngsl-1.2.tsv`: selected `Word` and `Definitons` columns from the official XLSX; all 2809 nonempty unique headwords retained, source row order preserved. No workbook properties, formulas, images, metadata, or other fields included.
- `nawl-1.2-defined.tsv`: selected `Meanings` (headword) and `English Definition` from the official CSV; omitted POS and Japanese translations. The CSV contained 959 data rows; the official alphabetized list has 957 headwords. Only exact normalized matches with nonempty definitions were kept. Three extra CSV headwords (cheers, criteria, founds) were excluded; the official headword cheer has no same-name row and descendent has no usable definition. Thus 955 rows, not a complete 957-word list. Source CSV order preserved; no invented definitions.
- `ngsl-nawl-combined.tsv`: concatenated the two converted lists, applying case/whitespace-normalized deduplication; the selected sets did not overlap; 3764 unique rows. Where conversion needed whitespace cleanup, line breaks/embedded tab characters were normalized to spaces and trailing spaces removed. No translation was created and no unselected fields were added.

## SHA-256 evidence

Source (not redistributed):

| Original | SHA-256 |
|---|---|
| NGSL_12_with_English_definitions.xlsx | 27f8bb4e0948719ffef01a42de0f9e01089b78a12bd576b480d5f14df5e3341c |
| NAWL_12_with_en_definitions.csv | 2eca6b402b2cd17a8a0ce79f0ab6880bef8af2f4dbab38d045321cecaa3284a4 |
| NAWL_12_alphabetized_description.txt | 88a99099e10010ea40992cca4a5119102d05a0f2888ee5d43d4c8b4afd597fef |

Adaptations:

| File | Rows | SHA-256 |
|---|---:|---|
| ngsl-1.2.tsv | 2809 | b94d519ddbf45dbaa13cfed537551a7ed3fd16a43ae5af1b2f546ac0ef5829c9 |
| nawl-1.2-defined.tsv | 955 | 319cb7f235f20b6b28053d7cd53102cddca74f044cbcddef526c8a18676ec9ec |
| ngsl-nawl-combined.tsv | 3764 | 1f2f0f0a6e2dbab05327a1d0be29e2a1245f432915981d4982e2ef80001ecf38 |

All output files use UTF-8, no header, and two Tab-separated columns, accepted by the app's actual TSV validation. The project software and conversion scripts are separately MIT licensed; that license does not replace CC BY-SA 4.0 for these data files. Give appropriate source attribution, link to the data license, describe changes, keep adapted data under CC BY-SA 4.0, and do not apply additional restrictions. Full license legal code: https://creativecommons.org/licenses/by-sa/4.0/legalcode .
