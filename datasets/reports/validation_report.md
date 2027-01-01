# LinguaRoot Dataset Validation Report
Generated: `2027-01-01T12:27:30Z` | Schema v`1.0.0`

## Scope & Integrity Checks
- **exactly_four_languages**: `PASS`
- **no_santali_present**: `PASS`
- **no_tiwa_duplicated_as_nihali**: `PASS`
- **all_ids_unique_per_language**: `PASS`
- **all_required_fields_present**: `PASS`
- **Nihali vs Tiwa overlap**: 0 token(s) ([]) — genuine separate datasets confirmed.
- **Prototype ZIP note**: Uploaded prototype arrived as `linguaroot_minified.json` (no `.zip`). Zero Nihali or Santali records existed in the prototype.

## Per-Language Summary
| Language | Tier | ISO 639-3 | Total | Clear | Needs Review | EN Gloss | Alt Gloss | Examples |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Nihali | primary | `nll` | 289 | 287 | 2 | 289 | 151 | 17 |
| Tiwa | starter | `lax` | 153 | 151 | 2 | 29 | 78 | 0 |
| Juang | starter | `jun` | 120 | 117 | 3 | 20 | 120 | 0 |
| Ahirani | starter | `ahr` | 146 | 26 | 120 | 146 | 146 | 0 |

## Ahirani Full Forensic Audit (6,982 rows, parts 01–05)
- Status breakdown: `{"clear": 26, "corrupted_needs_review": 5532, "needs_review": 1424}`
- Top corruption flags: `{"macro_substitution_artifact": 4442, "ascii_in_hindi": 3067, "ascii_in_ahirani": 2548, "broken_character_spacing": 713, "cjk_encoding_garbage": 590, "possible_proper_noun_or_unverified_ocr": 408, "truncated_ahirani_glyph": 216, "missing_ahirani": 151, "duplicate_english": 22}`
- Duplicate English keys: `10`
- Full row-by-row audit CSV: `datasets/reports/ahirani_full_audit.csv`
