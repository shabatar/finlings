# Source data

Compressed copy of what was downloaded on 1 November 2026, kept so that the game data can be inspected or rebuilt without downloading again. The game does not read this folder, so you can delete it to save space.

- `fishbase_*.json.gz`: selected columns of FishBase v25.04 tables, for all species (CC BY-NC).
- `gbif_country.json.gz`: per-country top fish species by GBIF occurrence count; `gbif_names.json.gz` maps GBIF keys to names.
- `geonames_cities15000.zip`: GeoNames cities (CC BY 4.0).

The WorldClim climate grids are not included because their licence does not allow redistribution. See `DATA_SOURCES.md`.

To rebuild, unpack these into a RAW folder as `RAW/fishbase/<table>.json` and `RAW/gbif/`, then follow the README.
