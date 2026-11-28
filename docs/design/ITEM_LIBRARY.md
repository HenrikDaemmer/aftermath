# ITEM_LIBRARY — past items and future tools

> Status: design proposal. Variable names refer to CAUSAL_MODEL.md, rule ids
> (R01…) to INTERACTION_MATRIX.md, levels to LEVEL_DESIGN.md.
> ⭐ = in the MVP (see MVP_SCOPE.md).

## How items work

* **Past items** are single-use and belong to the campaign. Each level hands the
  past player a small **crate** of new items on arrival; unused items carry
  over. That keeps the "spend it now or save it" tension from the original spec
  without making a later level unsolvable (see soft-locks in LEVEL_DESIGN.md).
* **Future tools** are **reusable within a level** and do not carry over. Which
  ones the future player has depends on the future world (technology, docks,
  mines). The future era is the end of the causal chain, so tool uses can never
  create a paradox.
* **Descriptions are neutral.** They say what the thing *is* and how it feels,
  never what it *does* to the future. The consequence text (`story` in today's
  `ItemDef`) moves into the post-use chronicle headline, generated from what
  actually happened.

> **Change to existing items.** Today's descriptions give the answer away
> ("Wood does not last.", "Huge in a century."). Proposed neutral versions are
> below. `story` should be replaced by the generated headline (CAUSAL_MODEL §8).

## Field legend

`Pre` preconditions · `Direct` immediate effect in the past screen · `Delayed`
what develops over the epochs · `Interacts` items/vars it touches · `Neg`
drawbacks · `Order` order dependency · `Space` spatial dependency · `Visual`
how it shows · `Chronicle` generated entries · `Cx` implementation complexity.

---

## A. Past items (physical causes)

### P01 ⭐ `seed` — Oak Seed *(exists)*

| | |
| --- | --- |
| Timeline | Past |
| Description | "An acorn from the old oak on the hill." |
| Pre | On soil. Not in water. |
| Direct | Sapling (decor). |
| Delayed | Ancient oak (climbable trunk + walkable canopy) by epoch 4 if `forest` process lets it live; `zone.forest` +1 (min 2). |
| Interacts | Grazers eat saplings unless wolves are present (R08). Fire (R24) kills it if it burns before epoch 3; after epoch 3 the trunk survives as a charred climbable snag. Provides a **rope anchor** (F01) and **chainsaw target** (F07). Settlement growth can clear it (R16) unless `protected`. |
| Neg | Adds fuel to its zone. Its canopy can block a jump arc. |
| Order | Seed then rabbits (same zone) → sapling eaten. Rabbits then wolves then seed → survives. |
| Space | Canopy is centred on the planting spot; the trunk is a route only where it reaches a ledge. |
| Visual | Grows from sapling with a short time-lapse in the future screen. |
| Chronicle | "{year}: A young oak took root by the {zone}." / "{year}: Rabbits stripped the young oak." / "{year}: The oak by the {zone} burned but did not fall." |
| Cx | Low (exists; grazing/fire checks are Medium) |

### P02 ⭐ `wooden-planks` — Wooden Planks *(exists)*

| | |
| --- | --- |
| Timeline | Past |
| Description | "Rough-sawn pine, enough for a short span." |
| Pre | Edge of a gap (today's `bridgeCanPlace`). |
| Direct | Wooden bridge (past only crossing). |
| Delayed | Rots to stumps by epoch 2. If `settlement ≥ 1` in an adjacent zone **and** a road/bridge policy exists, the town "replaced it in stone" (R38). |
| Interacts | Burns (R25). Beavers use it as dam material if placed in the gorge (R02: dam forms one epoch sooner). |
| Neg | Gone in the future unless society maintained it. |
| Order | None. |
| Space | 300 px span. Only a gap ≤ 300 px. |
| Visual | Rotted stumps at both ends. |
| Chronicle | "{year}: The old plank bridge rotted and fell into the {zone}." / "{year}: The town rebuilt the crossing in stone." |
| Cx | Low (exists) |

### P03 ⭐ `stone-blocks` — Stone Blocks *(exists)*

| | |
| --- | --- |
| Timeline | Past |
| Description | "Dressed granite. Heavy." |
| Pre | Edge of a gap. |
| Direct | Stone bridge. |
| Delayed | Mossy stone bridge. Submerged if `water = 3` in its zone (R05). |
| Interacts | Survives fire. Dams and reservoirs drown it. A stone bridge counts as `infra.bridge`, so `settlement` grows faster on both banks (R16). |
| Neg | Dominant crossing item: solves both eras at once. Balanced by scarcity and by L2/L3 gaps that are wider than 300 px. |
| Order | None. |
| Space | 300 px span. |
| Visual | Moss. |
| Chronicle | "{year}: Travellers still crossed the {zone} by the old stone bridge." |
| Cx | Low (exists) |

### P04 ⭐ `beavers` — Crate of Beavers

| | |
| --- | --- |
| Timeline | Past |
| Description | "Two beavers in a crate. They gnaw at the slats." |
| Pre | Standing by flowing water (`riverbank` zone flag) with `forest ≥ 1` within the zone. |
| Direct | Beavers emerge and start a small lodge. If wolves are already present: they bolt (visible in the past screen), `beavers = 0`. |
| Delayed | `beavers = 2` → active dam by epoch 1 (R02); upstream `water` +1 (R05), gorge crossing via dam crest (R06). Dam abandoned one epoch after `beavers` drops to 0; breached one epoch later (R39). |
| Interacts | Wolves (R01), fur trade (R03), river policy (dammed for mills replaces beaver dam, R14), mines (R07), artefacts upstream become `submerged` (R36), forest (consume `forest` −1 per epoch at the bank). |
| Neg | Flooding upstream: drowns trails, floods mines, submerges objects. Eats the riverbank woods. |
| Order | **Strong.** Before wolves → dam then breach. After wolves → nothing. Before fur trade policy date → dam then breach; fur trade dated before arrival is impossible (policies start at epoch ≥ 1), so fur trade always arrives *after* the dam. |
| Space | The dam forms at the nearest `damSite` marker downstream of the release point in the same zone; no damSite → lodge only (pond, no crossing). |
| Visual | Past: beavers gnawing, a few sticks. Future: dam mound, raised pond behind it, drowned dead trees upstream. |
| Chronicle | "{year}: Beavers dammed the {zone}. The water behind it rose." / "{year}: Wolves came down to the creek; the beavers' lodge fell silent." / "{year}: The old beaver dam gave way in the spring melt." |
| Cx | Medium |

### P05 ⭐ `wolves` — Wolf Pair

| | |
| --- | --- |
| Timeline | Past |
| Description | "A pair of grey wolves, half-starved, eyes on the treeline." |
| Pre | On ground in a zone with `forest ≥ 1`. |
| Direct | Wolves pad off into the trees. Already-present newly arrived prey (beavers released this epoch, rabbits) scatter in the past screen. |
| Delayed | `wolves = 2` in the zone and adjacent zones. `grazers` → 0 by epoch 1 (R04). Established beavers −1 per epoch (R01). `forest` recovers +1 because grazing stops (trophic cascade, R08). |
| Interacts | Beavers, rabbits, forest, "hunting ground" forest policy (wolves culled, R10), settlement (settlement 2+ drives wolves out, R40). |
| Neg | Kills the beaver dam route if released first. Thick forest → more fuel. |
| Order | **Strong** (see beavers). Wolves after rabbits still clear rabbits (predator wins over time); wolves before rabbits → rabbits never establish. Outcome same, chronicle different. |
| Space | Affects its zone and adjacent zones. |
| Visual | Future: wolf tracks, howl ambience, denser forest; no animals rendered (NPCs out of scope). |
| Chronicle | "{year}: Wolves returned to the {zone}. The rabbits were gone within a decade." |
| Cx | Low (population vars only) |

### P06 `rabbits` — Hutch of Rabbits

| | |
| --- | --- |
| Timeline | Past |
| Description | "A hutch of rabbits from the market. Already more of them than yesterday." |
| Pre | On soil. |
| Direct | Rabbits scatter. |
| Delayed | `grazers = 2` in zone + adjacent unless wolves. `forest` −1 per epoch (min 0) and no regrowth after fire. Ground `burrowed` (R41). Bare + rain → `eroded` (R27). |
| Interacts | Wolves eat them (R04). Seeds/saplings die (R08). Erosion makes scree slopes and silts gorges. Burrowing uncovers buried objects (R37) and collapses into lowland mine tunnels (R42: new entrance). |
| Neg | Strips the land: removes rope anchors, can bury or expose objects. |
| Order | Before wolves: temporary boom, then gone (effects of epoch 1 remain: eaten saplings). After wolves: never establish. |
| Space | Zone + adjacent. |
| Visual | Warren holes, bare slopes, scree. |
| Chronicle | "{year}: Rabbits overran the {zone}. Nothing green grew there for years." |
| Cx | Low |

### P07 ⭐ `prospector-pick` — Prospector's Pick

| | |
| --- | --- |
| Timeline | Past |
| Description | "A miner's pick, the point worn bright. Rock always hides something." |
| Pre | Facing a `rock` surface. |
| Direct | Breaks a chunk. What you find depends on the rock tag: `seam` → black coal; `quartz` → a glint of gold; plain rock → nothing (item still consumed). The past screen shows the find immediately. |
| Delayed | **Coal:** `industry` +1 (and +1 more if energy policy = coal), `mine = dug` in that zone, `tech.steam` at epoch 2, `tech.combustion` at epoch 3 if industry ≥ 2. **Gold:** rush: `settlement` +2 in that zone at epoch 1, `ignition.pipes` if tobacco anywhere (saloons), `mine = dug`, forest −1 (pit props). |
| Interacts | Energy policy, railway, warmth, mines + water (flooding), fire (sparks), settlement, artefacts (built-over). |
| Neg | Coal warms the climate (melts ice, dries creeks, raises fire risk). Gold brings a crowd that builds over things and smokes. |
| Order | Independent of other past items. Date-dependent with the railway: rail needs `industry ≥ 2` or `settlement ≥ 2` *by the epoch the rail policy starts*. |
| Space | **Strong**: same item, different result per rock. |
| Visual | Future: headframe and spoil heaps (coal) or tents → timber town (gold); the mine entrance as a passage. |
| Chronicle | "{year}: Coal was found at {place}. Within a generation the valley smelled of smoke." / "{year}: Gold! The {zone} filled with tents overnight." / "{year}: Prospectors tried the {place} and found nothing." |
| Cx | Medium |

> Merged on purpose: "oil discovery" and "coal discovery" would be two items
> with identical systemic effects. One pick + different rocks is more
> interesting (spatial choice, hidden outcome) and is one item to build.

### P08 ⭐ `tinderbox` — Tinderbox

| | |
| --- | --- |
| Timeline | Past |
| Description | "Flint, steel and dry moss. Warm hands on a cold night." |
| Pre | On ground. |
| Direct | Campfire. If `fireRisk(zone) ≥ 3` in the **past** (dry grass, thicket): it spreads and the zone burns now (epoch 0), visible in the past screen as a fire then ash. Otherwise only a fire ring remains. |
| Delayed | Early burn: forest regrows +1 per epoch (back to old growth by the future) **unless** grazers or settlement keep it bare → erosion. A burned clearing makes the next settlement start there (`settlement` +1, R16). |
| Interacts | Rabbits (no regrowth), forest policy (reserve replants anyway), settlement, erosion, exposed ruins. |
| Neg | Burns any past-placed wooden things in the zone (planks, saplings). |
| Order | **Fire before settlement** clears land (good). The same tinderbox has no way to burn a later town; late fires come from society (pipes, sparks). |
| Space | Only the zone it is lit in, plus adjacent zones with `fuel ≥ 3`. |
| Visual | Past: flames sweep the zone (1–2 s), ash. Future: depends on regrowth: old growth (nothing to see but a charcoal layer), or bare scree slopes. |
| Chronicle | "{P}: A fire swept the {zone}." + "{year}: The pines grew back thicker than before." or "{year}: With nothing to hold the soil, the {zone} slid into the creek." |
| Cx | Medium |

### P09 `tobacco` — Tobacco Seeds

| | |
| --- | --- |
| Timeline | Past |
| Description | "A twist of seeds from a sailor. 'Grows anywhere warm.'" |
| Pre | On soil. |
| Direct | A small patch of broad-leafed plants. |
| Delayed | If `warmth ≥ 1` (or it becomes so): plantation, `prosperity` +1, forest −1 in the zone (cleared fields). Enables the smoking custom: `ignition.pipes` = 1 in every zone with settlement unless the custom policy forbids it (R22). |
| Interacts | Customs policy, gold rush (saloons), fire, prosperity (museum funding, R32). |
| Neg | A permanent ignition source in town and the woods. |
| Order | Threshold with warmth: in a cold level it only grows once coal has warmed things (delayed). |
| Space | Plantation in its zone; ignition everywhere people live. |
| Visual | Future: drying barns, a tobacconist's sign, pipe smoke from windows. |
| Chronicle | "{year}: Ashford tobacco became the pride of the market." / "{year}: A pipe dropped in dry bracken." |
| Cx | Low |

### P10 ⭐(L3) `bronze-heron` — The Bronze Heron

| | |
| --- | --- |
| Timeline | Past (object travels to the future) |
| Description | "A bronze heron, wings half open. The sculptor wants it to have a home." |
| Pre | On ground. Placement location type decides its initial `cover`/`custodian`: plaza pedestal → `none`/`town`, `known`; cave → `none`/`nobody`, unknown; soil anywhere else → `none`/`nobody`, known if `settlement ≥ 1` in zone. |
| Direct | The statue stands there in the past. |
| Delayed | Artefact fate rules (R31–R37): melted in a requisition war if `known`, public and not museum-held; submerged by reservoirs; buried by silt or fire rubble; built over by growth; taken into a museum or an estate collection; uncovered by erosion/rabbits. |
| Interacts | War, heritage, ownership, river, fire, rabbits, settlement, archaeology, future tools (shovel, detector, pump, excavation kit). |
| Neg | The obvious spot (plaza) is the most exposed to war and fire. |
| Order | Date-dependent (museum date vs war date). |
| Space | **Strong**: the whole Level 3 puzzle. |
| Visual | Future: the statue (intact, green patina) or its traces: an empty pedestal with a plaque, a metal-detector ping, a glint under water. |
| Chronicle | "1916: The Heron was taken down and melted for shell casings." / "1888: The Heron was moved into the new museum." / "{year}: Floodwater left a yard of silt over the meadow." |
| Cx | Medium (artefact model) |

### P11 `strongbox` — Iron Strongbox

| | |
| --- | --- |
| Timeline | Past (object travels to the future) |
| Description | "Iron, oiled, with a good lock. The sculptor's papers are inside." |
| Pre | On soil or in a cave. |
| Direct | Buried (soil) or tucked into a crevice (cave). Never `known`. |
| Delayed | Same artefact fate as the Heron, but immune to war (not bronze) and to fire. Silt → deeper (`buried`); built-over → under a house. |
| Interacts | Shovel, metal detector, archaeology. Contents: **the Sculptor's Deed** (future document F10). |
| Neg | Can be lost under a building (only fire or archaeology clears it). |
| Order | None. |
| Space | Where you bury it is where it stays. |
| Visual | Future: nothing until detected/dug. That is the point. |
| Chronicle | Only when found: "2000: An iron box was dug up behind the old mill. Inside: the sculptor's will." |
| Cx | Medium (Low if F10 is cut) |

### P12 `notebook` — Inventor's Notebook

| | |
| --- | --- |
| Timeline | Past |
| Description | "Pages of coils, magnets and a sketch of a lamp. Nobody here can read the notation." |
| Pre | Inside a building (workshop, archive, chapel) in the past. |
| Direct | Left on a shelf. |
| Delayed | If the building survives to epoch 2 and the learned society is not "ridiculed": `tech.electric` = 1 at epoch 2 (instead of never). If the building burns before epoch 2: lost. |
| Interacts | Fire, learned-society policy, preservation (archive keeps it safe from fire), future tools (electric pump, metal detector). |
| Neg | Electricity also lets the town grow (`settlement` +1) and build over the meadow. |
| Order | Date vs fire. |
| Space | Which building (wooden workshop vs stone archive). |
| Visual | Future: street lamps, wires, the electric pump in the tool rack. |
| Chronicle | "{year}: A schoolmaster deciphered an old notebook; Ashford had electric light before the city did." |
| Cx | Low |

### Cut or merged (and why)

| Idea | Verdict |
| --- | --- |
| Oil discovery | Merged into the pick (rock type). |
| Sheep | Merged into `grazers`; appears as the "wool" economy policy. |
| Gold nugget as a separate item | Merged into the pick. |
| Iron rails / cement | Society builds infrastructure, not the past player. Keeps the past/future split clean. |
| Lightning rod, bells, fences | Too passive; better as policy phrases. |
| Dynamite in the past | Same as "delete a cliff now": a dominant, boring solution. |

---

## B. Future-player historical interventions

The chronicle records are specified in HISTORY_LIBRARY.md. Summary of the
categories, so this inventory is complete:

| Id | Category | Record (editable phrase in [ ]) |
| --- | --- | --- |
| H01 | deep history | Raven Cliff steps (exists) |
| H02 | energy | "the mills turned to [the river / coal / the wind]" |
| H03 | conservation | "the old woods were declared [common timber / the Duke's hunting ground / a protected reserve]" (L2: timber / pasture / reserve) |
| H04 | economy, fauna | "beavers were [left in peace / trapped for their pelts]" |
| H05 | transport | "the railway [never came / followed the creek / tunnelled through the ridge]" |
| H06 | social custom | "a pipe after supper was [a common pleasure / frowned upon by the chapel]" |
| H07 | science | "the learned society was devoted to [natural history / antiquities / electricity]" |
| H08 | politics | "the hill passed to [the Montague estate / the people of Ashford]" |
| H09 | conflict | "in 1916 the town [gave its bronze to the foundries / was spared / was fortified]" |
| H10 | cultural preservation | "relics of the old town were [cleared away / left where they lay / gathered into a museum] in [1888 / 1924]" |
| H11 | water, industry | "the river was [left to run wild / dammed for the mills / walled into a channel]" |
| H12 | economic development | "the valley grew rich on [timber / wool / visitors]" |
| H13 | civic | "the church bell was rung [only on Sundays / at the first sight of smoke]" |

---

## C. Future-player physical tools

All tools: reusable in the level, used with the future player's use key at a
target in reach. They never change history; they act on the final future world.
Availability is decided at resolution and shown in the future hotbar. A tool
that is not available is **not shown at all** (showing a locked silhouette would
reveal an unexplored possibility).

### F01 ⭐ `rope` — Grappling Rope

| | |
| --- | --- |
| Timeline | Future |
| Description | "Thirty feet of hemp and an iron hook." |
| Availability | Always. |
| Pre | An `anchor`-tagged entity (tree trunk/canopy, iron railing, statue, headframe) within 200 px above or across. |
| Direct | Climbable rope from the anchor to the ground (vertical) or a sagging rope bridge to the player (horizontal, max 260 px). |
| Delayed | — |
| Interacts | Needs trees (seed, forest ≥ 2, reserve), iron structures (industry), statues. Fire, grazing and logging remove anchors. |
| Neg | None; its limit is the anchor. |
| Order | Used after resolution; re-validated if the anchor disappears. |
| Space | Strong (needs an anchor in reach). |
| Visual | Rope sprite; hook "clink". |
| Chronicle | None (it is the present). |
| Cx | Medium (new climbable entity spawned from a tool; reuses `climbable`) |

### F02 ⭐(L3) `spade` — Spade

| | |
| --- | --- |
| Description | "Sharp edge, short handle." |
| Availability | Always. |
| Pre | Standing on `soil`, `silt` or `burrowed` ground. Not on rock, built-over or rubble. |
| Direct | Digs one 32 px hole; reveals anything `buried` underneath. |
| Interacts | Strongbox, Heron, silt, rabbits (burrowed ground digs twice as deep). |
| Neg | Holes are pits you can fall into (no hazard). |
| Space | Strong: you have to know where. The metal detector tells you. |
| Visual | Dirt particles, object pops up. |
| Cx | Low–Medium |

### F03 `hand-pump` — Hand Pump

| | |
| --- | --- |
| Description | "A cast-iron pump and a length of hose." |
| Availability | Always in L3. |
| Pre | A `basin`-tagged small water body (≤ 200 px wide). |
| Direct | Lowers it to `water = 1` over 3 s. |
| Neg | Too slow for reservoirs or the creek (shows "The water barely moves."). |
| Cx | Medium (shared with F04) |

### F04 `electric-pump` — Electric Pump

| | |
| --- | --- |
| Description | "Heavy, humming, with a long cable." |
| Availability | `tech.electric` = 1 (notebook or learned society: electricity). |
| Pre | Any enclosed water: flooded mine, submerged cave, cellar. Not a free-flowing river. |
| Direct | Drains it (`water` → 0); submerged objects become reachable; flooded mine becomes a passage again. |
| Interacts | Dam + mine flooding (R07), reservoir (R35). |
| Neg | None; availability is the gate. |
| Cx | Medium |

### F05 `metal-detector` — Metal Detector

| | |
| --- | --- |
| Description | "Beeps. Mostly at bottle caps." |
| Availability | `tech.electric` = 1. |
| Pre | — |
| Direct | Pings louder near buried metal within 300 px (strongbox, Heron, old rails, a rusted pick). Shows a small marker at the strongest point. |
| Interacts | Makes hidden objects findable. Also pings decoys (rails, horseshoes), so it is not a solution arrow. |
| Neg | — |
| Cx | Low |

### F06 `excavation-kit` — Excavation Kit

| | |
| --- | --- |
| Description | "Trowels, brushes, string and a clipboard." |
| Availability | `tech.archaeology` = 1 (learned society: antiquities). |
| Pre | `rubble` or `built-over` ground with something underneath (rubble of a burned building, a cellar). |
| Direct | Clears rubble without damage. The only way through `built-over` cover besides fire. |
| Cx | Low (reuse spade with different targets) |

### F07 `chainsaw` — Chainsaw

| | |
| --- | --- |
| Description | "Two-stroke, half a tank, a dull chain." |
| Availability | `tech.combustion` = 1 (coal industry reached 2 by epoch 3). |
| Pre | A tree trunk or wooden barrier in reach. |
| Direct | Tree: falls in the player's facing direction. Its height becomes a log bridge (an old-growth pine spans the L2 gorge; a young tree does not). Barrier: removed. |
| Interacts | Needs forest (seed, reserve). Removes a rope anchor. |
| Neg | One tree, one bridge: felling the anchor you need for the rope is a classic mistake. |
| Order | Re-validated after rewrites (if the tree no longer exists, the bridge vanishes, the tool is still available). |
| Cx | Medium |

### F08 `rowboat` — Rowboat

| | |
| --- | --- |
| Description | "Flat-bottomed, two oars, one leak." |
| Availability | A dock exists: `settlement ≥ 1` on a calm water zone (`water` 2–3, no torrent), e.g. the L3 reservoir or the dam pond. |
| Pre | At a dock or bank. |
| Direct | The player floats on water and can cross it (water stops being a hazard while in the boat). |
| Neg | Cannot go over a dam, waterfall or torrent. |
| Cx | Medium–High (new movement mode). Stretch. |

### F09 `charges` — Quarry Charges

| | |
| --- | --- |
| Description | "Three sticks, waxed paper, a short fuse." |
| Availability | `mine ≥ 1` anywhere (coal or gold). |
| Pre | Next to rock, rubble, a sealed bunker or a dam. |
| Direct | Removes the target. Anything within 96 px is `destroyed` (incl. the Heron). |
| Interacts | Dams (blowing the beaver dam floods downstream again), bunker (L3). |
| Neg | Deliberately the "interesting failure" tool: it opens the bunker and destroys what is inside if the Heron was placed there. |
| Cx | Medium. Stretch. |

### F10 `deed` — The Sculptor's Deed

| | |
| --- | --- |
| Description | "A will. 'The Heron belongs to whoever walks past it.'" |
| Availability | Found in the strongbox (P11). |
| Pre | Shown at the archive lectern. |
| Direct | Unlocks one extra phrase on H08: "the hill passed to … [as the sculptor willed, the public]" even if the estate held it before; in practice opens the estate gates in the present day. |
| Interacts | Object transmission feeding the history system. |
| Cx | Medium. Stretch. |

---

## D. Design review: weak spots found and how they are handled

| Problem | Risk | Fix |
| --- | --- | --- |
| Stone Blocks solve both eras | Dominant item | L2/L3 gaps are > 300 px; stone only helps in combination (lands on the gorge pillar). |
| Chainsaw/charges as universal solvers | Trivial solutions | Both gated by technology, both have hard targets (trees / rock only), both destroy something useful. |
| Fire as "burn everything" | Dominant, joyless | Fire removes rope anchors, burns trestles and the notebook, and with a protected reserve the forest is replanted. It is one tool among three. |
| Pick has a "nothing" outcome | Feels unfair | Rocks are visibly different (black seam, white quartz, plain grey); after the first use the journal records which looked like what. |
| Hidden consequences vs. fairness | Players feel tricked | Every outcome has a visible precursor in the past screen (wolves chase the beavers, the fire spreads) and a clear headline afterwards. |
| Showing locked future tools | Reveals solutions | Tools not available are not shown at all. |
