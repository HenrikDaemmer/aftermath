# INTERACTION_MATRIX — rules, dependencies, causal chains, discovery

> Status: design proposal. Variables: CAUSAL_MODEL.md §2. Items: ITEM_LIBRARY.md.
> Records: HISTORY_LIBRARY.md. ⭐ = MVP rule (MVP_SCOPE.md).

## 1. Interaction types

| Code | Type | Meaning |
| --- | --- | --- |
| **+** | positive | Opens a route or protects something |
| **−** | negative | Closes a route or destroys something |
| **?** | conditional | Only applies if another variable is in a range |
| **⟳** | reinforcing | Feeds a loop that grows over epochs |
| **↺** | reversing | Undoes the effect of another cause |

Dependency tags: **O** order (arrival), **D** date order, **T** threshold,
**L** delayed (needs N epochs), **🔒** irreversible within a timeline.

## 2. Rule table

Process numbers follow CAUSAL_MODEL §4 (1 fauna, 2 flora, 3 hydrology,
4 economy, 5 climate, 6 hazards, 7 heritage, 8 decay; 0 = on arrival).

| Id | Proc | When | Then | Type | Dep | Visible as |
| --- | --- | --- | --- | --- | --- | --- |
| R01 ⭐ | 0/1 | Beavers arrive in a zone where `wolves ≥ 1` | `beavers = 0` (never establish) | − | O | Past: beavers bolt from the crate |
| R01b ⭐ | 1 | `beavers ≥ 1` established and `wolves ≥ 1` | `beavers` −1 per epoch | − | O, L | Future: silent lodge |
| R02 ⭐ | 1 | `beavers ≥ 1`, `forest ≥ 1`, zone has `damSite` | `dam = active` (epoch 1; epoch 0 if planks lie in the gorge) | + | L | Dam mound |
| R03 ⭐ | 1 | H04 = trapped, from its epoch | `beavers = 0` | − ↺ | D | Trapper's hut, pelts |
| R04 ⭐ | 1 | `wolves ≥ 1` in zone or adjacent | `grazers = 0` next epoch | ↺ | L | Wolf tracks |
| R05 ⭐ | 3 | `dam ∈ {active, human}` | upstream zones `water` → 3, downstream `water` −1 | + / − | — | Pond, drowned trees |
| R06 ⭐ | — | zone state | Active dam crest = walkable crossing; breached = 3 piles with jumpable gaps | + | — | Zone state |
| R07 ⭐ | 3 | `mine ≥ 1` in a `lowland` zone and upstream `water = 3` | `mine = flooded` (passage closed) | − | — | Water in the adit, "FLOODED" boards |
| R08 ⭐ | 2 | `grazers ≥ 1` | `forest` −1 per epoch down to 1 (grazers cannot kill old trees), saplings die, no regrowth while `forest ≤ 1` (burned land stays bare) | − ⟳ | L | Bare, nibbled slopes |
| R09 ⭐ | 2 | no grazers, no logging, `settlement(z) ≤ 1` | `forest` +1 per epoch (max 3) | + | L | Thicker woods |
| R10 | 1 | H03 = hunting ground or common pasture, from its epoch | `wolves = 0` | ↺ | D | Fences, a gamekeeper's hut / sheep folds |
| R11 ⭐ | — | derived | `fuel = forest + wooden buildings` | ? | — | — |
| R12 ⭐ | 0 | Pick used on `seam` / `quartz` / plain rock | coal: `mine = dug`, `industry` +1; gold: rush; plain: nothing | + / ? | — | Past: black lump / glint / dust |
| R13 ⭐ | 4 | H02 = coal | `industry` +1 (+1 if coal found) | + | — | Chimneys |
| R14 | 3 | H02 = the river | `dam = human` at `millDam` (replaces a beaver dam) | + / − | D | Stone weir |
| R15 ⭐ | 4 | Gold found | epoch 1: `settlement` +2 in zone, `forest` −1, saloons (pipes if tobacco or H06 common) | + / − | L | Tents → timber town |
| R16 ⭐ | 4 | Settlement growth: cleared land (burn, bridge, gold, industry ≥ 1) | `settlement` +1 per epoch up to cap; at 2 the zone's woods are cleared unless `protected` | ⟳ | L | Houses |
| R17 ⭐ | 4 | H05 ≠ never, and `settlement ≥ 2` or `industry ≥ 2` **by H05's epoch** | `infra.rail` on the chosen route, `tech.rail` | + | D, T | Trestle / tunnel portal |
| R18 ⭐ | 5 | `industry ≥ 2` | `warmth` +1 at the end of the epoch (max 3) | − ⟳ | T, L | Haze, browner palette |
| R19 ⭐ | — | derived | `dryness = warmth + drought − wet` | ? | — | — |
| R20 | 3 | `warmth ≥ 2` → ice melts (exists); `warmth = 3` and no dam → creek `water` −1 per epoch | Melted ice; dry creek bed | + / − | T | Cracked mud, exposed stones |
| R21 ⭐ | 6 | `infra.rail` in zone | `ignition.sparks` there and in adjacent wooded zones | − | — | Sparks |
| R22 | 6 | Tobacco exists (P09) and H06 = common pleasure (or gold saloons) | `ignition.pipes` in settled zones + adjacent woods | − | — | Pipe smoke |
| R23 ⭐ | 6 | `fireRisk(z) ≥ 4` and `ignited(z)` and not (`firefighting` and settled) | `burned(z) = epoch` 🔒; spread to adjacent zones with `fuel ≥ 3` | − | T 🔒 | Camera pan to flames (during reveal), ash |
| R24 ⭐ | 6 | `burned(z)` this epoch | `forest(z) = 0`. Old oaks (≥ 3 epochs old) become charred climbable snags | − / + | — | Black snags |
| R25 ⭐ | 6 | `burned(z)` | Wooden infra in z destroyed 🔒 (trestle, planks, houses, a notebook in a wooden building) | − | 🔒 | Charred pylons |
| R26 | 6 | `forest(z) ≤ 1` and zone has hidden `ruin` entities | Ruins exposed (ancient stair becomes a platform) | + | — | Old stonework appears |
| R27 ⭐ | 2 | `forest(z) = 0` for ≥ 1 full epoch, not `protected`, z is a slope | `ground = eroded`: slope becomes a **scree ramp**; the downstream gorge becomes **silted** (low, walkable) | + / − | L | Scree, gravel bar |
| R28 ⭐ | 2 | `protected(z)` and `burned(z)` | Replanted: `forest` = 2 next epoch, no erosion | ↺ | L | Neat rows of young trees |
| R29 | 4 | H07 choice | `tech.archaeology` or `tech.electric` or meadow protected | + | D | Lab, lamps, trenches |
| R30 | 4 | Notebook in a building that is not burned by epoch 2 | `tech.electric` = 1 at epoch 2 | + | D | Lamps early |
| R31 ⭐ | 7 | War = requisition, at its epoch | `known` bronze with custodian `town`/`nobody` → `lost` 🔒 | − | D 🔒 | Empty pedestal, plaque |
| R32 ⭐ | 7 | H10 = museum, at its date, `prosperity ≥ 1` | `known`, intact, reachable objects → `custodian = museum`, moved to museum | + | D | Display case |
| R33 | 7 | H08 = estate | Hill objects `custodian = estate`, `cover = locked` | − | D | Gate |
| R34 | 6/7 | Fire in an object's zone | Bronze survives; wooden buildings around it collapse → `cover = rubble`; an estate's wooden gate burns → unlocked | ? | — | Rubble, burnt gate |
| R35 ⭐ | 3 | H11 = dammed | Lowland zones `water = 3` (reservoir) | − | D | Drowned village |
| R36 ⭐ | 7 | `water(z) = 3` | Objects in z `submerged` | − | — | Glint under water |
| R37 | 7 | `buried` object and z `eroded` or `burrowed` | Object uncovered (`cover = none`), becomes `known` | + | L | Bronze wing sticking out of scree |
| R38 | 4 | Planks rotted and `settlement ≥ 1` on both sides | Town builds a stone footbridge (new entity) | + | L | New bridge |
| R39 ⭐ | 8 | `dam = active` and `beavers = 0` | `abandoned`; one epoch later `breached` | ↺ | L | Broken dam |
| R40 | 1 | `settlement(z) ≥ 2` | `wolves(z) = 0` | − | — | — |
| R41 | 2 | `grazers ≥ 1` on soil | `ground = burrowed` | ? | — | Warren holes |
| R42 | 3 | `burrowed` above a `lowland` mine | New mine entrance (passage) | + | L | Sinkhole |
| R43 | 4 | `settlement ≥ 3` or `tech.electric` and meadow not `protected` | Meadow `ground = built-over`; objects there `built-over` | − | D | Terraced houses |
| R44 | 3 | H11 = run wild | Riverbank zones `ground = silted` each epoch; objects there `buried` | − / ? | L | Silt layers |
| R45 | 7 | H10 = cleared away, at its date | `known` objects (custodian `nobody`/`town`) → `lost` 🔒 ("sold abroad") | − | D 🔒 | Auction poster |
| R46 | 7 | War = fortified | Hilltop bunker; hilltop objects `sealed`; military road (walkable) | − / + | D | Concrete |
| R47 | 4 | H02 = wind and ridge `forest ≤ 1` | Windmill towers on the ridge (climbable) | + | ? | Windmills |
| R48 | 6 | `firefighting` | Settled zones survive fire; woods still burn | ↺ | — | Fire bell, scorched walls |
| R49 ⭐ | 0 | Tinderbox and past `fireRisk ≥ 3` | Zone burns at epoch 0 | − / + | — | Past: flames |
| R50 | 4 | Zone burned at epoch 0 and settlement arrives | That zone becomes the town centre (`settlement` +1) | + | O | Town where the fire was |
| R51 | 8 | Gold mine and the rush ends (epoch 2) | Abandoned; `mine = collapsed` at epoch 4 (coal mines stay open while `industry ≥ 2`) | − | L | Fallen timbers in the adit |
| R52 | 2 | H03 = common timber and `forest ≥ 2` | `forest` −1 per epoch (min 1); burned woods regrow normally | − | D | Stumps |

## 3. Matrices

### 3.1 Past item × past item

`·` no interaction. Cells read **row then column** where order matters.

| | Beavers | Wolves | Rabbits | Seed | Pick | Tinderbox | Tobacco | Heron | Planks |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Beavers** | — | dam, then breached (O) | · | eat bank trees: oak near creek felled | dam + lowland mine → flooded | fire before: no bank trees → no dam | · | upstream Heron submerged | planks in gorge speed the dam |
| **Wolves** | no dam (O) | — | no rabbits | protects the sapling (cascade) | · | · | · | · | · |
| **Rabbits** | · | boom, then gone | — | sapling eaten | burrows → second mine entrance | no regrowth → erosion | · | burrows uncover a buried Heron | · |
| **Seed** | · | · | eaten if rabbits came first (O) | — | · | burns if fire after (O) | · | oak = rope anchor over the Heron's hill | · |
| **Pick** | · | · | · | · | — | · | gold rush + tobacco → saloons | gold town builds over a meadow Heron | · |
| **Tinderbox** | see beavers | · | see rabbits | burns sapling | · | — | · | wooden plaza burns → Heron under rubble | burns planks |
| **Tobacco** | · | · | · | · | warmth (coal) lets it grow | · | — | pipes → town fire → rubble / burnt estate gate | · |

### 3.2 Past item × chronicle record

| | H02 energy | H03 woods | H04 fur | H05 rail | H06 pipes | H07 society | H08 hill | H09 war | H10 relics | H11 river |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Beavers | river: weir replaces dam | hunting: wolves gone (beavers safe) | trapped → breached | — | — | — | — | — | — | dammed replaces |
| Wolves | — | hunting culls them ↺ | — | — | — | — | — | — | — | — |
| Rabbits | wind: bare ridge for mills | reserve: replant blocks erosion | — | — | — | — | — | — | — | — |
| Seed | — | timber: felled · reserve: kept | — | sparks may burn it | pipes may burn it | — | people: park keeps it | — | — | reservoir drowns lowland oak |
| Pick (coal) | coal ×2 industry | — | — | industry ≥ 2 enables rail | — | — | — | — | — | — |
| Pick (gold) | — | — | — | settlement ≥ 2 enables rail | saloons | — | — | — | — | — |
| Tinderbox | — | reserve replants | — | — | — | — | — | — | — | — |
| Tobacco | — | — | — | — | **required** for pipes | — | — | — | — | — |
| Heron | — | — | — | — | — | antiquities: excavated | estate: locked | requisition: melted 🔒 | museum date vs 1916 | dammed: submerged · wild: silted |
| Notebook | — | — | — | — | — | electricity redundant → frees the slot | — | — | — | — |
| Strongbox | — | — | — | — | — | — | — | immune | — | wild: deeper silt |

## 4. Order dependence, investigated

| Pair | A then B | B then A | Kind |
| --- | --- | --- | --- |
| Beavers / wolves (past) | Dam (epoch 1), beavers decline, dam abandoned (2), breached (3): stepping stones, **no upstream flood** | Beavers never establish: no dam | Arrival order |
| Seed / rabbits (past, same zone) | Sapling eaten in epoch 1 | Same: rabbits eat it whenever they are there; but rabbits → wolves → seed: sapling safe | Arrival order + cascade |
| Tinderbox / settlement | Early fire (epoch 0) clears land: town grows there faster (R50); forest regrows elsewhere | Late fire (epochs 2–4, from pipes/sparks) after the town exists: houses, trestle, notebook burn | Date (the past player can only light the *early* one) |
| Museum date / war (H10 vs H09) | Museum 1888 → Heron exempt in 1916 → in the museum | Museum 1924 → Heron melted in 1916 🔒 → museum shows a photo | Date, editable |
| Notebook / town fire | Survives to epoch 2 → electricity | Burns first → lost | Date |
| Dam / fur trade | Dam forms (epoch 1) → trapping from H04 epoch → breached later | (Fur trade can never come before the beavers: policies start at epoch ≥ 1) | Asymmetric on purpose |
| Rail / industry | Industry reaches 2 before H05's epoch → rail built | After → "The surveyors came and went." | Threshold by date |
| River dam / museum | Museum (1888 or 1924) before reservoir (1935) → museum objects saved from the flood | — | Date |
| Electricity / natural history | Meadow protected first → no building over it | Electricity without protection → meadow built over | Policy combination (order-independent: both are standing policies, effect depends on the set) |
| Coal / tobacco | Order-independent: both are stocks, both just need to exist by the epoch that uses them | | Independent |
| Any two chronicle rewrites | **Always order-independent** (rewrites are state) | | Independent by design |

Reversible vs irreversible quick reference:

* Reversible within the century: forest (regrowth), water (dam breach), animal
  populations (unless extinct), rubble (excavation), locked (fire, visitors).
* Irreversible 🔒: `burned` epoch, `lost`/`destroyed` artefacts, burned wooden
  infrastructure, dug mines.

## 5. Causal chains (≥ 15, cross-connected)

Each chain lists its cause → effects, which system(s) it crosses, and where it
is used. ★ = visually entertaining payoff.

| # | Chain | Systems | Used in |
| --- | --- | --- | --- |
| C01 ★ | Beavers → dam (R02) → gorge crossing on the crest (R06) + pond floods the lowland (R05) → mine flooded (R07) | Fauna → Water → Industry | L2 |
| C02 ★ | Beavers **then** wolves → beavers decline (R01b) → dam abandoned → breached (R39) → stepping stones **without** the flood → mine stays dry | Fauna (order) → Water | L2 |
| C03 | Beavers + H04 trapped → same breached dam by society (R03, R39) | Fauna ↔ Economy | L2 (alt. to C02) |
| C04 | Wolves → no grazers (R04) → forest recovers (R09) → old growth on the ridge → rope anchor (F01) / chainsaw log bridge (F07) | Fauna → Forest → Tools | L2 |
| C05 ★ | Rabbits → bare slopes (R08) → erosion (R27) → scree ramp up the ridge + silted, walkable gorge | Fauna → Forest → Water | L2 |
| C06 | Tinderbox (epoch 0) → burned ridge → with grazers (rabbits, or sheep from H03 pasture): no regrowth → erosion (C05) / without: regrowth → thicker fuel later (⟳) | Fire → Forest → Society → (Fire) | L2 path C |
| C07 ★ | Pick on seam → coal → H02 coal → industry 2 → warmth +1 per epoch (R18) → dryness → late fire via sparks/pipes (R23) → scree (R27) | Industry → Climate → Fire → Water | L2 |
| C08 | Coal + H02 coal → warmth 3 by epoch 4 → creek dries (R20) → dry gorge floor crossing; beaver pond also dries | Industry → Climate → Water | L2 (hidden alt.) |
| C09 ★ | Coal → H05 creek → trestle → sparks (R21) → ridge fire spreads to the gorge banks → trestle burns 🔒 (R25): the railway destroys its own bridge | Industry → Fire → Infra | L2 failure |
| C10 | Pick on quartz → gold rush (R15) → settlement 2 → H05 tunnel → rail tunnel up the ridge | Industry → Settlement → Infra | L2 |
| C11 ★ | Gold rush + tobacco → saloons, pipes (R22) → town fire → exposed ruins (R26) and rubble over plaza objects (R34) | Settlement → Fire → Heritage | L2/L3 |
| C12 | Dam (beaver C01 or H02/H11 human) + mine → flooded tunnels → electric pump (needs notebook or H07 electricity) → tunnel reopened | Water → Industry → Tech → Tools | L2/L3 |
| C13 ★ | Heron on plaza + H10 museum **1888** → exempt in 1916 (R31) → in the museum → accessible | Heritage (dates) | L3 path A |
| C14 | Heron on plaza + museum 1924 + requisition → melted 🔒 → plaque "melted for shell casings" | Heritage (dates) | L3 failure |
| C15 ★ | Heron in the cave (unknown) → survives requisition → reservoir (H11 dammed) submerges the cave → plaque says "lost" but the detector pings (mismatch) → electric pump → recovered | Heritage → Water → Tech | L3 path B |
| C16 | Heron on the meadow + H11 wild → silt buries it (R44) → H07 antiquities → excavated / spade + detector | Water → Heritage → Tools | L3 path C |
| C17 | Heron on the meadow + electricity (notebook) → town builds over the meadow (R43) → only fire (C11) or the excavation kit reaches it | Tech → Settlement → Heritage | L3 failure / twist |
| C18 ★ | Heron on the hilltop + H08 estate → locked collection → tobacco + pipes → fire burns the estate hedge and gate (R34) → accessible among the scorched roses | Heritage → Fire | L3 path D |
| C19 | Heron on the hilltop + H09 fortified → sealed in a bunker (R46) → quarry charges open it and destroy it (F09) | Conflict → Heritage | L3 failure |
| C20 | Notebook in the wooden workshop + town fire before epoch 2 → lost; in the stone archive → electricity at epoch 2 → pump + detector | Tech → Fire | L3 |
| C21 | H12 wool → sheep (grazers) → bare ridge → H02 wind → windmills (climbable) (R47) | Economy → Forest → Energy | L2 alt. |
| C22 | Rabbits → burrows (R41) over the lowland mine → sinkhole entrance (R42) → bypass a flooded or sealed adit | Fauna → Industry | L2 alt. |
| C23 | Wolves → (later) H03 hunting ground / pasture → wolves culled ↺ → grazers return → the sapling the wolves protected is eaten | Society reverses fauna | L2 failure |

The five interconnected systems (CAUSAL_MODEL §3) all appear in at least six
chains each; most chains cross three systems.

## 6. Discovery and feedback system

**Rule:** no consequence is shown before an item is used or a phrase chosen.
After it, the actual consequences are shown clearly. Unexplored possibilities
are never shown.

### 6.1 Before use

| Element | Design |
| --- | --- |
| Inventory hotbar (past) | Icon + name + neutral description (ITEM_LIBRARY). Placement hint only states *where it can go* ("Needs soil", "Face a rock"), never what follows. |
| Future tool rack | Only tools that exist in this future. |
| Chronicle (future) | Shows the current phrase only. `Enter` cycles; the next phrase is shown only once chosen (today's `record:focus` shows `next`; propose hiding it, or keep it as a deliberate low-friction exception, see MVP_SCOPE open questions). |
| Environmental clues | Always present, always ambiguous: a plaque, a stump, a poster, a fenced mine, gravestones, a dry fountain. |

### 6.2 Environmental clue vocabulary

| Clue | Placed where | Suggests |
| --- | --- | --- |
| Plaque that contradicts the world ("The Heron, melted 1916" next to a detector ping) | L3 plaza | **Mismatch** = something is not what history says |
| Ruined pylons in the creek | L2 gorge, default future | Something once crossed here |
| "DANGER — FLOODED WORKINGS" sign | L2 mine (when flooded) | The water came from somewhere |
| Old beaver-gnawed stumps by the creek (past screen) | L2 past | Beavers would live here |
| A sapling cage, nibbled bark | L2 past ridge | Something eats young trees |
| Black streak in the rock / white veins | L2 past rock faces | Two different rocks |
| Spire sticking out of the reservoir | L3 future | A drowned village |
| Empty pedestal | L3 plaza | Something stood here |
| Estate gate with a Heron weathervane | L3 hill | Someone owns a heron |

Clues are written as the world, not as hints. None of them names an item.

### 6.3 After use

1. **Past screen**: the immediate physical result (beavers bolt or start
   gnawing, a fire sweeps, a glint of gold).
2. **Future screen time-lapse** (≤ 1.5 s): changed zones cross-fade or grow
   (`WorldView` already diffs by entity id).
3. **Camera pan**: the future camera pans to the **single most salient changed
   zone** for ~1.2 s, then back to the future player. Other changes are not
   panned to: they are found by exploring (keeps unintended consequences
   surprising, e.g. discovering the mine flooded only when you get there).
4. **Headline toast** (1–2 lines) from the event log, dated:
   "1815 · Beavers dammed the creek. The water behind it rose."
5. Nothing is highlighted permanently. After the pan, the future looks like a
   normal world; you cannot tell from it what the past did unless you remember.

After a **rewrite**: steps 2–4, plus the grey generated line under the passage.

### 6.4 Discovery journal

* Opens with `J` (either player); pauses nothing.
* One card per **rule seen** (`ruleId`), written in history voice with the two
  ends of the link: "Beavers ⟶ a dam across the creek", "A protected reserve ⟶
  burned woods replanted".
* Cards are added only when an event of that rule is shown (headline or pan),
  never for things that happened off-screen and unseen.
* No denominator ("7 discoveries", not "7/50"), no empty slots: an empty slot
  reveals that a possibility exists.
* Persists across levels and resets (CampaignState `journal`), so knowledge
  carries over the way items do.

### 6.5 End-of-level chronicle reveal

A full-screen illuminated page, epoch by epoch, listing **every** event of the
final resolution, including the ones nobody saw, with tiny icons for the past
item or record that caused it. This is where the whole causal web is shown, and
it is safe to show because the level is solved. It never lists events that did
not happen.
