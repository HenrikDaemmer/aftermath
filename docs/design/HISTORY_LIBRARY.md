# HISTORY_LIBRARY — chronicle passages, editable phrases and their alternatives

> Status: design proposal. Variables refer to CAUSAL_MODEL.md, rules to
> INTERACTION_MATRIX.md.

## 1. What the future player edits

The future player does not edit events. They edit **how society chose to
react** during the century between the eras (CAUSAL_MODEL §0, §6). Each
record is:

* **one or two sentences** written like a real local history,
* with **one editable phrase** (at most two in Level 3), shown underlined,
* cycled with `Enter` while standing at the book (existing mechanic),
* placed somewhere the future player has to **platform to** (a lectern in the
  town hall, a ledger in a hut on the ridge, a plaque at the war memorial).

### Style rules (to keep passages from reading like solutions)

1. Write about people, money, faith, fear and fashion, not about obstacles.
   ✅ "The old woods were declared a protected reserve."
   ❌ "The forest was preserved so the tree would be tall enough to climb."
2. Every alternative must be a plausible thing a 19th-century town would
   choose. No alternative is labelled better.
3. Each phrase has **at least two system effects**, one of which is usually a
   drawback. A phrase with a single obvious effect is a lever, not a choice.
4. Mention places by their in-world names (Millbank, Raven Cliff, the Heron),
   never by mechanics (bridge, ladder, exit).
5. Max ~25 words per passage. Reading load stays low for play-testers.
6. Fictional, loosely inspired by real history (enclosures, the fur trade, the
   railway mania, wartime bronze requisition, reservoirs drowning villages).
   Accuracy does not matter.

### Dynamic text

The passage line is fixed; a second line (grey) is **generated** from what the
simulation did with that choice. This is where consequences are told *after* the
fact, and where mismatches show up:

> The mills turned to **coal**.
> *Coal had to be hauled over the hills, and the mills struggled.*  ← no coal was ever found

The generated line only describes what happened in the current resolution. It
never mentions what other phrases would have done.

---

## 2. Records

Format per record: **Title (where it lives)** · class · date · passage ·
alternatives with effects · generated lines · notes.

### H01 ⭐ Raven Cliff (Level 1, exists) — *deep history*

| | |
| --- | --- |
| Book | "Town Chronicle" on the lectern in the meadow |
| Date | "Long before anyone remembers" (proposed retitle; today "1926") |
| Passage | "Nobody ever found a way up Raven Cliff." ↔ "Villagers carved stone steps into Raven Cliff." |
| Effect | Adds steps to the baseline (both screens). |
| Note | The only record that changes the past screen. Retitling it as *deep history* resolves the contradiction with "future = society's reaction" without changing the tutorial. |

### H02 ⭐ Energy — "The Mill Ledger" (Millbank mill, upstairs)

| | |
| --- | --- |
| Class / date | century · 1840 (epoch 1–2 depending on level) |
| Passage | "When steam came to the valley, the mills turned to **[the river / coal / the wind]**." |
| the river | Human dam (`dam = human`) at the level's `millDam` site, replaces any beaver dam. Upstream `water` 3, lowland mines flood (R07). No warming. `industry` +1. |
| coal | `industry` +1, +1 more if a coal seam was found (P07). `warmth` +1 per epoch while `industry ≥ 2` (R18). `tech.combustion` at epoch 3 if industry ≥ 2. |
| the wind | Windmills on the hilltop/ridge zone if `forest ≤ 1` there (they need open ground); windmill towers are climbable. Otherwise "the hills were too wooded; the mill sails never turned" and `industry` stays 0. |
| Generated | "Coal smoke hung over Millbank for eighty years." / "Coal had to be hauled over the hills, and the mills struggled." / "The weir drowned the low meadows." / "Six windmills crowned the ridge." |
| Interactions | Beaver dam (replaced), mines, fire (warmth), ridge forest (wind needs it bare), tech tools. |

### H03 ⭐ Conservation — "Charter of the Woods" (carved board, forest edge)

| | |
| --- | --- |
| Class / date | century · 1855 |
| Passage | "By order of the council, the old woods were declared **[common timber / the Duke's hunting ground / a protected reserve]**." (Level 2 uses **[common timber / common pasture / a protected reserve]**, dated 1800.) |
| common timber | Logging of mature woods: `forest` −1 per epoch while `forest ≥ 2` (min 1). Burned woods regrow normally. `prosperity` +1, `infra.road` logging track. |
| common pasture | Sheep: `grazers = 2` in wooded and open zones (R08: no regrowth once `forest ≤ 1`), farmers shoot the wolves (R10). |
| hunting ground | Wolves culled (`wolves` → 0 at start epoch, R10), so grazers and beavers recover. Forest unchanged. Fences around the woods (solid in some zone states). |
| protected reserve | No logging; after any fire, replanted (`forest` back to 2 next epoch, no erosion, R28); `protected` = 1. Fuel stays high. |
| Generated | "Every winter the woodcutters went a little further up the ridge." / "The last wolf in the valley was shot on the Duke's land in {year}." / "After the fire of {year}, the reserve was replanted row by row." |
| Notes | A **reversing** record: "hunting ground"/"pasture" undo wolves; "reserve" undoes erosion. |

### H04 ⭐ Fur trade — "Trapper's Accounts" (hut by the creek)

| | |
| --- | --- |
| Class / date | century · 1820 (epoch 1) |
| Passage | "The beavers of the creek were **[left in peace / trapped for their pelts]**." |
| left in peace | No effect (default). |
| trapped | `beavers` → 0 at epoch 1 (R03). An established dam becomes abandoned → breached one epoch later (R39). `prosperity` +1. |
| Generated | "Beaver hats were all the fashion; by {year} there were none left to trap." (only if beavers existed) / "Trappers found no beavers worth the walk." (if none) |
| Notes | The future player's version of "wolves after beavers". Two ways to the same breached dam: one by the past player (order), one by society. |

### H05 ⭐ Transport — "Railway Gazette" (station noticeboard)

| | |
| --- | --- |
| Class / date | century · 1865 (epoch 3) |
| Passage | "The railway **[never came / followed the creek / tunnelled through the ridge]**." |
| never came | Default. |
| followed the creek | If `settlement ≥ 2` or `industry ≥ 2` by epoch 3: wooden **trestle** over the gorge (`infra.rail` in creek) and `ignition.sparks` in creek + ridge. Otherwise "The surveyors came and went." |
| tunnelled through the ridge | Same precondition: a rail tunnel portal from the gorge's far bank to the ridge top (passage), `ignition.sparks` in ridge. No gorge crossing. |
| Generated | "The 4:15 to the coast rattled over the creek on timber legs." / "Sparks from the engines set the ridge alight in {year}." |
| Notes | Can't have both routes: forces combination with another crossing or another ridge route. |

### H06 Custom — "Parish Magazine" (chapel porch)

| | |
| --- | --- |
| Class / date | century · 1870 |
| Passage | "In Millbank, a pipe after supper was **[a common pleasure / frowned upon by the chapel]**." |
| common pleasure | If tobacco exists (P09) or gold rush: `ignition.pipes` in every settled zone and its adjacent woods. |
| frowned upon | No pipes ignition. `settlement` growth −1 cap ("a quiet town"). |
| Generated | "Ashford leaf, dried in the barns by the creek, was smoked in every kitchen." / "Pipes were scarce; tobacco came dear from the coast." (no tobacco) |
| Notes | Deliberately harmless-sounding: the fire risk is the unintended consequence. |

### H07 Science — "Proceedings of the Learned Society" (library, top shelf, reached by a ladder)

| | |
| --- | --- |
| Class / date | century · 1880 |
| Passage | "Ashford's learned society was devoted to **[natural history / antiquities / electricity]**." |
| natural history | The meadow zone becomes a nature reserve (`protected` there: no building over it). Pressed-flower exhibit; nothing for tools. |
| antiquities | `tech.archaeology` = 1 (excavation kit F06); `known` objects found by erosion are taken into the museum if one exists (R32). |
| electricity | `tech.electric` = 1 at epoch 3 (pump F04, detector F05); `settlement` +1 (the town grows over the meadow unless protected, R43). |
| Generated | "Members catalogued four hundred kinds of beetle." / "Society members dug trenches in every field." / "By {year}, Ashford's streets were lit by electric lamps." |
| Notes | Each option unlocks a different future toolset → shapes the future player's possibilities. The notebook (P12) gives electricity anyway, freeing this slot. |

### H08 ⭐(L3) Politics / ownership — "Deeds Register" (estate gatehouse)

| | |
| --- | --- |
| Class / date | century · 1890 |
| Passage | "On the old Duke's death, the hill passed to **[the Montague estate / the people of Ashford]**." |
| Montague estate | Hill zone: walls + locked gate (solid). Objects on the hill: `custodian = estate`, `cover = locked`. Estate is stone: fire only burns the wooden gate/hedge (R34). |
| the people | Public park, stairs up the hill (walkable), museum built there if heritage = museum. |
| Generated | "The Montagues kept the Heron in their gardens, and visitors at the gate." / "Ashford's children sledged down the hill every winter." |

### H09 ⭐(L3) Conflict and peace — "War Memorial Plaque" (on the memorial, top of a stair)

| | |
| --- | --- |
| Class / date | century · 1916 (scripted war event in L3) |
| Passage | "In the Great War, the town **[gave its bronze to the foundries / was spared / was fortified]**." |
| gave its bronze | Requisition at 1916: any `known` bronze artefact with custodian `town` or `nobody` → `lost` 🔒. Museum- or estate-held objects exempt. Church bell gone (the church tower becomes climbable: no bell, open belfry ladder — a benefit). |
| was spared | Nothing happens; no memorial road. |
| was fortified | Hilltop bunker (solid concrete, `sealed`): any object on the hilltop is `sealed` inside. A military road up the hill (walkable route). |
| Generated | "1916: The Heron was lowered from its pedestal and melted for shell casings." / "1916: The bells came down; the tower stood empty." / "1917: Soldiers poured a bunker on Heron Hill." |
| Notes | Default (variant 0) in L3 is **gave its bronze**, so the default future shows an empty pedestal with a plaque: the first clue. |

### H10 ⭐(L3) Cultural preservation — "Museum Foundation Stone" (two phrases)

| | |
| --- | --- |
| Class / date | century · editable date |
| Passage | "Relics of the old town were **[cleared away / left where they lay / gathered into a museum]** in **[1888 / 1924]**." |
| cleared away | At that date: `known` objects with custodian `nobody`/`town` are sold (`lost` 🔒 "sold to a collector abroad"); ruins removed (exposed ruin routes disappear). |
| left where they lay | Nothing moves; ruins stay. |
| gathered into a museum | At that date, every `known`, reachable, intact object → `custodian = museum`, moved to the museum zone (`preservation` = 2). Museum exists from that date (stone building, walkable roof). Needs `prosperity ≥ 1`, else "There was no money for a museum until {later year}." (shifts to epoch 4). |
| 1888 vs 1924 | **Order puzzle**: 1888 precedes the 1916 requisition (museum objects exempt); 1924 comes after it. |
| Generated | "1888: The Heron was carried up to the new museum on the hill." / "1924: The museum opened. Its first case held only a photograph of the Heron." |

### H11 ⭐(L3) River — "Waterworks Report" (pumping station, reached across rooftops)

| | |
| --- | --- |
| Class / date | century · 1935 (epoch 3) |
| Passage | "To serve the growing town, the river was **[left to run wild / dammed for the mills / walled into a channel]**." |
| run wild | Floods every epoch: `riverbank` zones `ground = silted` (R44): objects there become `buried`. |
| dammed | Reservoir: lowland zones (Old Town, meadow, cave mouth) `water = 3` → objects `submerged`. A boat dock (F08). Electricity +1 if hydro. **L3 default.** |
| channel | No floods, no reservoir; riverbank zones get stone embankments (walkable) and the meadow is built over (`built-over`) by epoch 4. |
| Generated | "In 1936 the valley was flooded; the spire of Old Ashford still shows in dry summers." / "Every spring the river left a hand's depth of silt on the meadow." |
| Notes | A drowned village (inspired by real reservoirs) is a strong, sad, memorable image. |

### H12 Economy — "Market Accounts" (market hall)

| | |
| --- | --- |
| Class / date | century · 1850 |
| Passage | "The valley grew rich on **[timber / wool / visitors]**." |
| timber | As H03 common timber, stacked: `forest` −1 everywhere. |
| wool | `grazers` = 2 in open zones (sheep, R08 and R27 apply; wolves get shot by farmers). |
| visitors | `prosperity` +1, footpaths and a viewing tower on the highest point (climbable), estate gardens opened on Sundays (H08 estate becomes accessible through a gate in epoch 4). |
| Notes | Three ways to change land use without a past item. |

### H13 Civic — "Bell-ringers' Rota" (church tower, climb to the bell)

| | |
| --- | --- |
| Class / date | century · 1860 |
| Passage | "The church bell was rung **[only on Sundays / at the first sight of smoke]**." |
| only on Sundays | Default. |
| first sight of smoke | `firefighting` = 1: fires in settled zones are put out the same epoch (buildings survive; woods still burn). |
| Notes | A clean counter to the custom record. Mild; good for L2/L3 depth, not MVP. |

---

## 3. Record placement and access (future player must platform)

| Rule | Why |
| --- | --- |
| Every book is reachable from the future spawn in **every** zone state of the level | Books are the future player's agency; a rewrite must never lock the player out of another rewrite. Checked by the level report (MVP_SCOPE). |
| Books are spread across the level (not all at spawn) | Rewriting costs movement → less brute force, more teamwork ("can you read the one on the ridge?"). |
| At most one book per zone, max 4 per level (L3) | Reading load. |
| A book's location fits its subject (the war plaque on the memorial, the railway gazette at the station) | The world explains where to look. |
| The past screen shows a *related place*, never the book | The past player sees the mill, the chapel, the trapper's hut being built: a hint about what will be written there. |

## 4. Brute force and dominant choices

* 3 books × 3 phrases = 27 combinations. Cheap to brute-force if books sit
  together; expensive when they are spread across a level and a phrase's effect
  shows up somewhere else on the map.
* **No record solves an obstacle on its own**: each solution path in
  LEVEL_DESIGN.md requires at least one past item *and* one rewrite.
* Every phrase has a cost elsewhere (river dam drowns the Old Town; fortified
  builds a bunker over the hilltop; electricity builds over the meadow).
* The generated grey line only ever describes the current history, so cycling
  phrases teaches cause and effect rather than reading out a solution.
