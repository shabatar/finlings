# Finlings

A pixel-art fishkeeping game for the browser, built on real fish data. Keep fish as a real-time pet or speed time up. Works on phones, tablets and desktops.

## Play

Open `index.html` in a browser. No install, server or internet connection is needed.

For hosting or installing it as an app, serve the folder over HTTP, for example `python3 -m http.server`, then open the address it prints. Over HTTP it also works offline after the first visit.

Internet is only used for one optional feature: the "search every town" button in the city picker.

Keyboard: `Space` pauses, `1`-`8` set the speed, `F` opens feeding, `M` mutes, `Esc` closes the panel.

## What's in the game

- **Real species:** 6,117 fish from FishBase, with real temperature ranges, diets, growth, lifespans, spawning months and diseases.
- **Local fish:** pick any city, and the shop's "Common here" list shows the country's most-recorded fish from GBIF.
- **Real climate:** 13,700 cities with WorldClim monthly climate. Seasons follow the hemisphere, day length follows latitude, and ponds warm, cool and freeze accordingly. Other towns can be found online.
- **Real water chemistry:** the nitrogen cycle, toxic ammonia that depends on pH and temperature, oxygen, carbonate hardness, pH crashes, algae, chlorine, salinity.
- **Fish with characters:** each fish has its own boldness, energy, aggression, sociability and curiosity. Offspring partly inherit them. Fish choose what to do for themselves, and they learn feeding times and remember scares.
- **Challenges:** new-tank syndrome, disease, overfeeding, stunting, crowding, bullying, predators, winterkill, heatwaves, equipment failure.
- **Progress:** coins, levels, goals, 12 habitats from a 20 litre nano aquarium to a 100,000 litre lake, plus equipment, food, plants, decor and breeding.
- **Imaginary fish:** invent a species, or blend two real ones.
- **Advice when you need it:** a coach line names the most urgent problem and opens the right panel. In expert mode it tells you to test the water rather than giving the answer away. The shop's "Good starters" list shows only fish that suit your habitat today and when fully grown, and ponds warn ahead of time if your city's winters will freeze them solid.
- **Fish book:** remembers every species you have kept, with a collection of the most common fish of your country.
- **Sound:** water, rain, wind and wildlife that follow the scene and the season, all synthesised live, with a mute button.
- **Explanations:** with scientific names or facts on, `?` buttons explain terms like nitrite, KH and trophic level, and Menu has a searchable glossary.
- **Coming back:** a report of what happened while you were away.
- **Your choices:** level of detail, event frequency per category, scientific names and facts on or off, what happens while you're away.
- **34 languages**, including right-to-left Arabic. Croatian and Maltese are missing because no open translation model covers them.

## Folder layout

| Path | Contents |
|---|---|
| `index.html`, `css/`, `js/`, `assets/` | The game. No dependencies and no build step. |
| `data/` | Generated game data: species, countries, cities and climate, fish names, translations. |
| `data_raw/` | Compressed copy of the downloaded source data. Not needed to play. |
| `tools/` | Scripts that rebuild `data/`, plus the rules that turn taxonomy into sprites (`genes.mjs`). |
| `tests/` | Science unit tests, realism scenarios, robot player and browser test. |
| `DATA_SOURCES.md` | Every source, with licences, and which numbers are data and which are game tuning. |

## Test mode

Add `?test=1` to the address (`index.html?test=1`), tick it in the last setup step, or turn it on in Settings. Coins are unlimited and everything is unlocked. Your real coins come back when you turn it off (`?test=0` also works).

## How you earn coins

Tap your coins at the top to see the breakdown. Money comes from time passing (a small allowance), healthy fish (paid daily, reduced by dirty water), raising fish to each growth stage while healthy, fish you keep for years, a weekly bonus for a care streak, goals, and selling fish.

## How the fish move

Everything here is real fish behaviour, only drawn a little fondly. The tail narrows at the ends of each stroke because it sweeps towards and away from you. Fish kick and glide rather than cruise at one speed, fan their pectoral fins to hold still, and swing round through a narrow head-on view when they turn. Pupils follow food, your pointer, neighbours and where the fish is going. Mouth and gill covers pump together, faster when oxygen is short, and fish occasionally yawn. They fade when asleep or unwell. Fish have no eyelids, so they never blink.

## The cat

The cat sits on the rug and keeps itself busy: it watches the nearest fish, washes a paw, yawns, stretches, folds into a loaf, naps, and pats at the glass when a fish swims close, which startles or attracts the fish. It sleeps at night. Click it to pet it.

## Your save

The game saves in this browser's storage and keeps one backup, which it restores if the main save is damaged. Clearing browser data deletes both, so download a save file from Settings now and then. If the game is opened in a second tab, the first one pauses so they can't overwrite each other.

## Tests

```
cd tools && npm install        # only for the browser test and data rebuilds
cd ../tests
node --test science.test.mjs   # formulas against published values
node scenarios.mjs             # realism scenarios and robot player, printed as time series
node e2e.mjs /some/folder      # drives real Chrome at phone, tablet and desktop sizes
node journey.mjs /some/folder  # a new player's first session, plus damaged saves and two open tabs
node monkey.mjs 40             # random clicks at high speed, checks for exceptions and bad numbers
node play.mjs /some/folder     # real clicks: speed, movement, feeding, purchases, upgrades, action animations, alert fixes, goals
```

## Rebuilding the data

```
cd tools && npm install
node 01_fetch_fishbase.mjs RAW/fishbase
node 02_fetch_gbif.mjs RAW/gbif RAW/geo/countryInfo.txt RAW/fishbase/families.json
node 04_build_cities.mjs RAW ..      # needs GeoNames cities15000.zip in RAW/geo and WorldClim zips in RAW/wc
node 03_build_fish.mjs RAW ..
node 05_translate.mjs .. --extract   # refreshes the English string list
python -I 05b_argos.py .. CACHE      # local translation with Argos; needs argostranslate and argos_index.json in CACHE
node 06_finish_i18n.mjs ..           # applies the hand glossary and fixes in i18n_overrides.json
node 07_fix_names.mjs ..             # converts Latin-letter fish names to the language's script
node 09_wikidata_names.mjs RAW ..    # fills every fish name in every language: Wikidata, FishBase, hand-checked names, then fish group + Latin name. RAW/names_base holds the output of the two steps above
node 08_check_i18n.mjs ..            # catches repeated words, lost placeholders and other machine faults
```

## Licence

The code is released under the MIT licence (see `LICENSE`). The data in `data/` and `data_raw/` is not covered by it and keeps the licences of its sources.

FishBase and WorldClim allow non-commercial use only, and WorldClim also restricts redistribution. Read `DATA_SOURCES.md` before publishing or selling this game.

## Seasons and holidays

`js/seasons.js` decides how the scene looks from the player's city: lying snow, bare trees, palms and desert from the WorldClim normals, and holidays by country and date (Christmas, New Year, Lunar New Year, Diwali, Eid al-Fitr, Halloween, cherry blossom). They only change the picture and one yearly greeting. The country lists and moving-feast dates were written from general knowledge, cover 2025 to 2035, and can be a day off locally.

## Problems, fixes and tooltips

`FL.problems` in `js/coach.js` lists every current problem across all homes, and the tray in `js/ui.js` shows them with a fix button and a link to the right section. Fixes that cost money charge the price shown on the button. Information uses tooltips (`data-tip`, plus fish and scene hover), and confirmation dialogs stay as windows. `js/tabicon.js` animates the tab icon.
