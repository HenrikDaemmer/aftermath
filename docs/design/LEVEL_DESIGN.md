# LEVEL_DESIGN — three progressive levels

> Status: design proposal. Coordinates are rough and in level pixels (era height
> 336 px, max jump ≈ 96 px high / 176 px far, bridges 300 px). Exact numbers are
> tuned during implementation and pinned by tests. Variables: CAUSAL_MODEL.md.
> Rules R.., chains C..: INTERACTION_MATRIX.md. Items P../F..: ITEM_LIBRARY.md.
> Records H..: HISTORY_LIBRARY.md.

## Progression at a glance

| | Level 1 · The Crossing | Level 2 · Beaver Creek | Level 3 · The Heron of Ashford |
| --- | --- | --- | --- |
| Years | 1826 → 1926 (100) | 1790 → 1890 (100) | 1850 → 2000 (150) |
| Teaches | items age; books change the world | systems interact; order matters; side effects | dates matter; objects travel through time; preserved **and** accessible |
| New past items | seed, planks, stone (exist) | beavers, wolves, pick, tinderbox | Bronze Heron, notebook, tobacco (+ rabbits, strongbox stretch) |
| Books | 1 (deep history) | 3 | 3 (4 stretch) |
| Future tools | — | rope, chainsaw (conditional) | spade, electric pump + detector (conditional) |
| Width | 1280 | ~2560 | ~2560 |
| Solutions | 2 | 5 | 5 |

Every level opens with a title card: place name, both years and the gap
("Beaver Creek · 1790 · one hundred years later · 1890"). Every level ends with
the full chronicle reveal (INTERACTION_MATRIX §6.5).

---

## Level 1 — The Crossing (tutorial, retained)

Keep the existing level (`src/levels/defs/01-the-crossing.ts`) as is. Only
presentation changes:

| Change | Why |
| --- | --- |
| Neutral item descriptions (ITEM_LIBRARY P01–P03) | Do not reveal "wood does not last" before the player sees it rot |
| Headline after each use replaces `story`: "1826 · The seed was planted. By 1926 an oak stood by the river." | Consequence shown after the fact |
| Camera pan to the oak / rotted stumps | Teaches "look at the other screen" |
| Chronicle retitled as **deep history** ("Town Chronicle · Long before anyone remembers") | Resolves the contradiction with "future = society's reaction": this is the one record that changes the past screen |
| Title card "1826 · one hundred years later · 1926" | Fixed time gap per level |
| End-of-level chronicle (3–4 lines) | Teaches the reveal |

Solutions stay: (a) seed + planks + rewrite, (b) stone blocks + rewrite.
Design note: L1 is the only level where a book changes the past screen. That
is fine for a tutorial and is explained by the title "long before anyone remembers".

---

## Level 2 — Beaver Creek (systemic exploration)

### Premise

A wild valley in 1790. A creek cuts a deep gorge between a meadow and a high
ridge. By 1890 the valley could be a nature reserve, a coal town, a scorched
sheep run, or a gold-rush ghost town.

### Layout (left → right)

```
   millbank (0–700)      lowwood (700–1150)        gorge (1150–1650)          ridge (1650–2560)
   meadow, mill site,    low hollow, woods,        500 px wide, deep,         slope rising to a 200 px cliff;
   3 books in future     coal seam in the wall     torrent; damSite;          quartz vein at the cliff foot;
   (mill loft, station   (lowland: floods)         past: fallen giant pine    exits on top (future)
   roof, charter board)                            spans it (era: past)       and at the foot (past)
```

* **Past player** crosses the gorge on the fallen giant pine (past only, rotted
  by 1890). Their challenge is *where and in what order* to use items. Placing
  on the ridge means crossing first; the pine also hints how tall trees here can get.
* **Future player** starts at millbank. Obstacles: the 500 px gorge (stone
  blocks reach 300, leaving an un-jumpable 200) and the 200 px cliff.
* Zones: `millbank`, `lowwood` (`lowland`, upstream of the gorge),
  `gorge` (`riverbank`, `damSite`), `ridge` (slope + top).

### Starting state and defaults

* `warmth 0`, ridge and gorge `forest 3` (old growth), lowwood `forest 2`.
* Default chronicle:
  * **H02** energy, 1840: "the mills turned to **the river**" → a small weir at
    millbank (does not affect the gorge), `industry 1`.
  * **H03** woods, 1800: "the old woods were declared **common timber**" →
    logging takes mature woods down to `forest 1` by epoch 2. **The default future
    shows a stump at the cliff edge** (clue: there was an anchor here).
  * **H05** railway, 1865: "the railway **never came**".
* L2 variant of **H03**: `[common timber / common pasture / a protected reserve]`
  (pasture = sheep: `grazers 2` from 1800, no regrowth below `forest 1`, farmers
  shoot wolves).
* Default future: torrent in the gorge, stumps on the ridge, no mine. Nobody
  can cross. The future player has the **rope** but nothing to tie it to.

### Zone states (CAUSAL_MODEL §7)

| Zone | States (priority order) |
| --- | --- |
| gorge | trestle-burned · trestle · dam (crest walkable) · dam-breached (3 piles, jumps ≤ 150) · silted (gravel bar + climbable banks) · log-bridge (chainsaw) · torrent |
| ridge | scree (eroded, `forest ≤ 1`) · old-growth (anchor pine at the edge) · logged (stumps) · burned (snags) · replanted (young trees, no anchor) |
| lowwood | flooded (pond, drowned snags; mine flooded) · woods · mine-head (coal) |
| ridge foot | gold-mine (open) · gold-mine-collapsed · rail-tunnel portal |

### Solution paths

| # | Path | Past | Future | Chains |
| --- | --- | --- | --- | --- |
| **A** | **Let nature work** | Release **beavers** at the gorge bank | Rewrite **H03 → protected reserve** (old growth kept) · **rope** from the edge pine | C01, C04 |
| **B** | **Coal and rail** | **Pick** on the black seam in lowwood (coal). Leave the creek without an active dam | **H02 → coal**, **H05 → followed the creek** (trestle) · climb via the coal mine adit to the ridge top | C07, C12 |
| **C** | **Fire and sheep** | **Tinderbox** on the ridge (the old growth burns in 1790) | **H03 → common pasture** (sheep keep it bare) → erosion: **scree ramp** up the ridge + **silted** gorge | C05, C06 |
| **D** | **Gold and tunnel** | **Pick** on the white quartz at the cliff foot (gold rush) + **beavers** (any dam state crosses) | **H05 → tunnelled through the ridge** (rush gives `settlement 2`); the gold mine itself has collapsed by 1890 | C10 |
| **E** | **Saw your own bridge** | **Pick** on the coal seam (no rail) | **H02 → coal** (combustion → **chainsaw**), **H03 → reserve** · fell the old-growth pine at the gorge edge into a log bridge · rope or adit up the ridge | C04, C07 |

Order puzzle (optional, rewarding): **beavers, then wolves**. The beavers
build the dam, the wolves thin them out, the dam is abandoned and breaches
(C02). The future has stepping stones across the gorge **and** a dry lowwood,
so the coal mine adit stays usable. Path B + this order = a crossing without
the trestle, which avoids the fire risk of the railway.

#### Worked example: path B in the model

| Epoch | Year | What happens |
| --- | --- | --- |
| 0 | 1790 | Coal found in lowwood (`mine = dug`, `industry 1`) |
| 1 | 1815 | Logging begins (H03 default 1800): ridge `forest 2` |
| 2 | 1840 | H02 coal: `industry 3`. Ridge `forest 1`. End of epoch: `warmth 1` |
| 3 | 1865 | H05 creek: `industry ≥ 2` ✓ → trestle, sparks. `warmth 2`. Ridge fire check: fuel 1 + dryness 2 = 3 < 4 → no fire |
| 4 | 1890 | `warmth 3`. Coal mine working. Future: trestle across the gorge, adit to the ridge top |

The same inputs with **H03 → reserve** instead: ridge fuel 3 + dryness 2 = 5 ≥ 4,
sparks → the ridge burns in 1865, spreads to the forested gorge banks, and **the
trestle burns** (C09). The reserve replants the ridge, so no scree either. That
is the level's signature unintended consequence: combining the "green" and the
"industrial" fix destroys both.

### Interesting failed approaches

| Attempt | What players see | Lesson |
| --- | --- | --- |
| Wolves, then beavers | Past: beavers bolt from the crate. Future: torrent. "1790 · The beavers did not survive their first winter." | Order matters |
| Beavers + coal adit | Crossing works, the adit is flooded ("DANGER — FLOODED WORKINGS") | Side effects upstream |
| Coal + rail + reserve | Charred trestle pylons | Combining fixes can backfire |
| Tinderbox alone | Old-growth forest as if nothing happened; headline "The pines grew back thicker than before." | Nature recovers unless something stops it |
| Tinderbox + reserve | Neat rows of young trees | Policy reverses a disaster |
| Stone blocks over the gorge | A stone bridge that ends 200 px short | The dominant L1 item is not enough |
| Pick on plain grey rock | "Prospectors found nothing." | Read the rock |
| H05 creek without industry or a rush | "The surveyors came and went." | Thresholds |
| Chainsaw on the edge pine you needed for the rope | Bridge but no anchor (if no other ridge route) | Tools compete for the same resource |

### Both players contribute

* Every path needs at least one past item **and** at least one rewrite
  (path C needs the pasture rewrite: with the default logging the burned
  ridge simply regrows).
* The past player decides **where** (gorge bank vs lowwood; seam vs quartz vs
  plain rock) and **in what order** (beavers/wolves).
* The future player reaches books by platforming (mill loft, station roof),
  chooses the society, uses tools, and **reports side effects** the past
  player cannot see ("the mine is flooded", "there's a stump where a tree should be").

### Soft-locks and how they are avoided

| Risk | Mitigation |
| --- | --- |
| Pick wasted on plain rock / tinderbox lit in lowwood | Paths A, C or A, B remain. `R` resets the level and restores its crate |
| A book submerged when lowwood floods | All three books are on the millbank side, above any water state (level-report check) |
| Future player inside the adit when a rewrite floods it | Nudged to spawn (CAUSAL_MODEL §6 rule 7) |
| Future player falls into the torrent | Water is a hazard → respawn (exists) |
| Carry-over items | None required. Stone blocks or a seed from L1 give extra options only |

### Why it is not obvious

* Item descriptions never say "dam", "fire" or "rail".
* The beaver dam only forms where the beavers can reach the `damSite`
  (released on the gorge bank). Released in lowwood they build a pond (no crossing).
* The pick's result depends on the rock; one pick, two very different futures.
* Path C's benefit comes from a policy that sounds unrelated to fire.
* The best-known "good" choice (protected reserve) is the one that burns the trestle.

---

## Level 3 — The Heron of Ashford (advanced historical puzzle)

### Premise

1850. A sculptor in the little river town of Ashford has cast a bronze heron and
asks the past player to give it a home. In 2000, the future player must **find
the Heron, intact and reachable**. Touching it is the future player's exit
condition (the Lost Masterpiece puzzle). Ashford meanwhile lives through a war
(1916, scripted), a museum (maybe), a reservoir (maybe), an estate (maybe).

### Layout

```
   hill & new town (0–900)          old town (900–1500)        meadow (1500–2000)         cave (2000–2560)
   future spawn, war memorial,      plaza + pedestal,          riverbank soil,            hill-foot cave, mouth at
   museum site, estate on the       wooden houses, sculptor's  floods every spring        river level (lowland)
   hilltop (walls if estate)        workshop, stone archive    (lowland)
```

* Past player (1850) walks the whole valley (old stone bridge, dry paths) and
  sets the Heron down at one of four location types: **plaza pedestal**,
  **cave**, **meadow soil**, **hilltop**. `canPlace` refuses anywhere else.
* Future player (2000) starts in the new town on the hill. By default a
  reservoir covers old town, meadow and the cave mouth; the spire of the old
  church pokes out of the water.

### Chronicle (defaults first)

| Book | Where | Default | Alternatives |
| --- | --- | --- | --- |
| H09 war, 1916 | War memorial (top of a stair) | gave its bronze to the foundries | was spared · was fortified |
| H10 relics | Museum foundation stone / empty plot | left where they lay · in 1924 | cleared away · gathered into a museum; 1888 |
| H11 river, 1935 | Pumping station (rooftops) | dammed for the mills | left to run wild · walled into a channel |
| H08 hill, 1890 ⭐stretch | Estate gatehouse | the people of Ashford | the Montague estate |

Prosperity (needed for a museum, R32) comes from **tobacco** (plantation),
**the notebook** (electric light) or industry.

### Solution paths

| # | Path | Past | Future | Chains |
| --- | --- | --- | --- | --- |
| **A** | **The museum** | Heron on the **plaza** pedestal · **tobacco** or **notebook** (money) | **H10 → gathered into a museum in 1888** (before the war; the Heron is carried up the hill long before the reservoir) · walk to the museum | C13 |
| **A′** | **A town that kept it** | Heron on the **plaza** | **H09 → spared**, **H11 → channel** (no reservoir) · walk down to the dry old town | C14 reversed |
| **B** | **Hidden in the dark** | Heron in the **cave** (unknown: no war, no museum) · **notebook** in the stone archive | Default reservoir floods the cave. Its inner chamber is a closed pocket behind the mouth, so the **electric pump** can drain it (unlike the open reservoir); detector pings confirm. *Or* **H11 → channel** (dry cave) | C15, C20 |
| **C** | **Buried by the river** | Heron on the **meadow** | **H11 → run wild**: spring floods bury it in silt · **spade** (and the detector if the notebook made electricity) | C16 |
| **D** ⭐stretch | **The Duke's garden** | Heron on the **hilltop** · **tobacco** | **H08 → Montague estate** (private, so exempt from the requisition) → pipes start a fire that burns the estate hedge and gate → the Heron stands among scorched roses | C18 |

### Mismatch clues (theme)

| Situation | Chronicle says | World shows |
| --- | --- | --- |
| Heron hidden in the cave | "The Heron vanished in 1851. Some say it was melted down." | Detector pings by the cave; a bronze glint under the water |
| Heron on the meadow, wild river | "The Heron stood in the water meadow until the floods of the 1880s." | A beak sticking out of the silt after a dry year |
| Heron in the estate | "The Montagues kept the Heron, and visitors at the gate." | A heron weathervane on the gatehouse; the statue visible through the bars |

### Interesting failed approaches

| Attempt | Result |
| --- | --- |
| Plaza + defaults | Melted in 1916 🔒. Memorial plaque: "…and the Heron, given for the guns." |
| Plaza + museum in 1924 | Too late: melted in 1916; the museum shows a photograph |
| Plaza + museum 1888 without tobacco/notebook | "There was no money for a museum until 1962." By then old town was under water |
| Plaza + spared (reservoir kept) | Survives, then drowns with old town: a glint below the boats (the pump cannot drain a reservoir) |
| Relics **cleared away** | Sold to a collector abroad 🔒 |
| Meadow + channel + notebook (electricity) | The town grows over the meadow: built-over (only the excavation kit, a stretch tool, reaches it) |
| Hilltop + people + requisition | Melted 🔒 |
| Hilltop + fortified | Sealed in a bunker. With quarry charges (stretch): destroyed 🔒 |
| Notebook in the wooden workshop when old town burns | Lost: no electricity, no pump |

### Both players contribute

* Past: where the Heron lives, whether there is money (tobacco/notebook),
  where the notebook is kept.
* Future: the dates and decisions of the century (war, museum, river), the
  tools, reaching the Heron, and reading clues that only exist in 2000
  (plaques, pings, the drowned spire).
* No path is past-only or future-only.

### Soft-locks and how they are avoided

| Risk | Mitigation |
| --- | --- |
| The Heron is single-use | Every allowed location has ≥ 2 recovery combinations (plaza: A, A′; cave: B and B-channel; meadow: C, or channel + excavation; hilltop: D, or people + spared). `canPlace` refuses other spots |
| Melted/sold is irreversible | Only *within* a resolution. Rewriting the war or relics record recomputes from scratch |
| Tobacco or notebook already spent | Paths A′, B-channel, C need neither |
| Books under water | All books are on the hill side (memorial, museum plot, pumping station roof), above the reservoir |
| Heron not reachable *at all* in some state | Level report enumerates the Heron's final state for every location × record combination (4 × 3 × 3 × 3 = 108, cheap) and flags states with no exit |

### Why it is not obvious

* The obvious spot (the plaza) fails twice by default (war, then reservoir).
* Hiding a work of art feels wrong; giving it to an aristocrat feels wrong.
  Both work.
* The museum phrase has two parts, and the date is the important one.
* Money for the museum comes from a seemingly unrelated item (tobacco).

---

## Level-design rules (all levels)

1. Every path needs at least one past action and one future action.
2. No single record opens an obstacle on its own.
3. Every book is reachable in every zone state.
4. Every single-use key object has at least two recovery combinations.
5. One signature unintended consequence per level (L2: the burning trestle;
   L3: the drowned plaza).
6. Default history is never neutral: it is what happens if nobody acts, and it
   always leaves a clue (stump, plaque, drowned spire).
7. Keep the zone count ≤ 5 and states per zone ≤ 7.
