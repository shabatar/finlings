# Data sources and how far to trust them

The game mixes four kinds of numbers. This file says which is which.

## 1. Downloaded data

| Source | Used for | Licence |
|---|---|---|
| [FishBase](https://www.fishbase.org), April 2025 version (v25.04), via the rOpenSci snapshot on Hugging Face (`cboettig/fishbase`) | Species, families, sizes, weight, growth, lifespan, temperature, pH, hardness, diet, food items, schooling, spawning, reproduction, oxygen use, swimming speed, recorded diseases, vernacular names, country records, IUCN status, price category | **CC BY-NC: non-commercial only** |
| [GBIF](https://www.gbif.org) occurrence search | How common each fish is per country (most-recorded species) | Records are CC0, CC BY or CC BY-NC per dataset. GBIF asks for a citation with a DOI on publication; this project has not generated one. |
| [GeoNames](https://www.geonames.org) `cities15000` | City names, coordinates, elevation, population | CC BY 4.0 |
| [WorldClim 2.1](https://www.worldclim.org) at 10 arc-minutes, 1970-2000 (Fick & Hijmans 2017, *Int. J. Climatology* 37:4302) | Monthly mean, minimum and maximum temperature and precipitation, sampled per city | **Non-commercial use; redistribution not allowed without permission** |
| [Open-Meteo Geocoding](https://open-meteo.com) (optional, at runtime) | Finding towns not in the offline list | CC BY 4.0 |
| Jersey 20 (Latin; other scripts use the system font) | Fonts | SIL OFL |

"Common here" means *most recorded*. GBIF counts reflect survey and fishing effort as well as abundance. Countries with few records are topped up from FishBase's own country notes on abundance, fisheries and aquaculture.

### Gaps in FishBase and how they are filled

When FishBase has no value, the build estimates one and the game marks it with ≈:

- **Temperature:** 3,000+ species have no measured range, so the range comes from the climate zone (tropical, temperate and so on).
- **Growth K:** from the typical growth performance φ' = log K + 2 log L∞ with φ' = 2.6.
- **Length-weight:** defaults by body shape.
- **Lifespan:** from 3/K, with a floor based on body length.
- **Diet:** from trophic level and feeding type.
- **Shoaling:** FishBase rarely flags it for aquarium fish, so it is also set from well-known family and genus behaviour.

## 2. Published formulas (`js/science.js`, checked in `tests/science.test.mjs`)

| Relationship | Reference |
|---|---|
| Un-ionised ammonia fraction | Emerson et al. 1975, *J. Fish. Res. Board Can.* 32:2379 |
| Oxygen saturation | Benson & Krause 1984, as in APHA Standard Methods 4500-O |
| Ammonia from feed (0.092 × feed × protein) | Timmons & Ebeling, *Recirculating Aquaculture* |
| Nitrification stoichiometry and Monod kinetics | Standard biofilter engineering, e.g. Chen et al. 2006, *Aquacultural Engineering* 34:179 |
| Metabolic scaling (mass^0.8, Q10) | Clarke & Johnston 1999, *J. Animal Ecology* 68:893 |
| von Bertalanffy growth, length-weight | Standard fisheries biology, with FishBase parameters |
| Day length | Forsythe et al. 1995, *Ecological Modelling* 80:87 |
| Ice growth | Stefan's law, with an empirical coefficient for small snowy lakes |
| Carbonate-pH chart | CO₂ = 3 × KH × 10^(7−pH), the common aquarium approximation |
| Gape limit, about 1/3 of predator length | Mittelbach & Persson 1998, *Can. J. Fish. Aquat. Sci.* 55:1454 |
| Personality axes | Réale et al. 2007, *Biological Reviews* 82:291 |
| Personality heritability, about 0.3 | Dochtermann et al. 2015, *Proc. R. Soc. B* 282:20142201 |
| Protein need vs trophic level | The direction follows NRC 2011, *Nutrient Requirements of Fish and Shrimp*; the linear formula is a simplification |

References were written from memory without internet lookup of each paper. Check the details before citing them elsewhere.

## 3. Curated by hand, from general husbandry knowledge

These are typical values, not measurements, and not taken from one citable source:

- **Keeper care ranges** for about 45 popular species (`CARE` in `tools/03_build_fish.mjs`), used where FishBase is missing or misleading for captive fish. For example, FishBase's stock-level figures for brown trout were unusable.
- **Food composition** (`js/catalog.js`): typical label values for protein, fat and fibre.
- **Equipment figures:** typical wattage and flow. Filter bacteria capacities are game estimates.
- **Diseases:** the pathogens and scientific names are real, and the temperature ranges and treatments are simplified from aquaculture references. Per-species records come from FishBase, but the outbreak model does not use them yet.
- **Sprites:** body plans and colours in `tools/genes.mjs` follow common appearance, curated for about 180 genera and species. Other species use family defaults, adjusted by FishBase morphology fields and keywords in its descriptions, so rare species are only approximate.

## 4. Game tuning, not science

Tuned so that scenarios behave plausibly and the game is playable. **Do not treat these as biology:**

- Thresholds where stress and damage begin, and damage rates (loosely based on commonly cited safe limits, such as NH₃ about 0.02 mg/L).
- Minimum volume rule, 0.25 × length^2.4. A rule of thumb, not a welfare recommendation.
- Event probabilities, disease spread, aggression, predation and breeding rates.
- Species personality priors, derived from ecology and family by simple rules.
- Pond thermal lag, algae, plant uptake, oxygen exchange rates and decomposition rates.
- Prices, income and experience.
- Pond forecasts in the shop and coach: peak ice = 1.75 × √(freezing degree-days) was fitted to this game's own simulation, and the water temperature extremes are simple offsets from the monthly air averages. `tests/science.test.mjs` checks them against simulated years, not against real ponds.

This is a game: **please don't use it as veterinary or husbandry advice.**

## Translations

English is the source. Russian was rewritten line by line, and every other language is machine translation with hand corrections. None of it has been reviewed by native speakers.

- **Russian:** all 873 strings rewritten line by line, because the machine version was often badly wrong.
- **German, Spanish, French, Italian, Portuguese:** first pass from Google's public web translate endpoint, which is undocumented and has no service guarantee. Later strings from Argos.
- **All other languages:** [Argos Translate](https://www.argosopentech.com), an open-source model that runs locally. Expect rough results, especially in Bengali, Hindi, Arabic, Korean and Japanese.
- **Corrected by hand, about 1,000 entries (`tools/i18n_overrides.json`):** every string `tools/08_check_i18n.mjs` and a play-through flagged, plus corrections from a review of about 50 of the most visible labels in each language. Faults the checks cannot see, such as a grammatical sentence with the wrong meaning, remain in unreviewed lines.
- **Short, ambiguous terms** such as "Bold" and "Fish shop" were translated by hand (`tools/glossary.mjs`).
- **Fish names:** FishBase stores many Russian, Bulgarian and Japanese names in Latin letters. `tools/07_fix_names.mjs` converts them by spelling rules, which can produce mistakes. Species with no local name show the English one. City names stay as GeoNames lists them, in Latin letters.

Strings that fail validation stay in English. Put corrections in `tools/i18n_overrides.json`. Croatian and Maltese are not offered because no open model covers them.

Fish names come from FishBase and exist only where it has one, so coverage varies a lot by language, from about 5,400 species in Chinese to about 55 in Hindi. Missing names appear in English, and Japanese names are mostly in Latin letters.
