# CAUSAL_MODEL — world-state variables, chronology and event resolution

> Status: design proposal, not implemented. Source of truth for variable names
> used in the other design docs (ITEM_LIBRARY, HISTORY_LIBRARY, INTERACTION_MATRIX,
> LEVEL_DESIGN, MVP_SCOPE).

## 0. The three principles

1. **Past player = physical causes. Future player = how society reacted.**
   The past player puts things into the world (animals, seeds, fire, objects,
   mineral finds). The future player edits the chronicle, which records the
   *decisions* people made over the century in between (policies, customs,
   laws). Physical outcomes (a dam, a fire, a melted statue) are never written
   by a player: they are computed.
2. **The future is a pure function** (already true in `src/timeline/resolve.ts`):
   `level + past interventions + chosen chronicle phrases (+ future tool uses)`
   → `past world, future world, event log`. Nothing the simulation produces is
   ever fed back as an input. That is the whole anti-paradox guarantee.
3. **Few discrete values, few authored looks.** Variables are small integers or
   enums (0–3). Each map *zone* has 2–5 hand-authored visual states chosen by
   predicates over the variables. We simulate a little and author the rest.

## 1. Time

```
 PAST ERA (year P)                     the century in between                      FUTURE ERA (year F = P + gap)
 ───────────●──────────────────┬───────────────┬───────────────┬───────────────┬──────────●──────────
        epoch 0              epoch 1         epoch 2         epoch 3         epoch 4     (future-tool uses
   past player acts      (P + gap·1/4)   (P + gap·2/4)   (P + gap·3/4)   (P + gap)       happen here)
```

* Each level declares `pastYear` and `gap` (shown on the level title card:
  "Ashford, 1850 · 150 years later · Ashford, 2000").
* The century is cut into **4 epochs**. Every process (§4) runs once per epoch.
  4 is enough to express "before / after" for every example in the brief and
  small enough to debug by reading a log.
* Any dated thing (a chronicle policy "in 1888", a scripted war "1916") maps to
  an epoch: `epoch = clamp(ceil((date − P) / (gap / 4)), 1, 4)`.
* **Inside one epoch, dated events keep their date order.** The process that
  handles them (usually heritage) applies them sorted by year, then by record
  id. In Level 3 the 1888 museum and the 1916 war fall in the same epoch, and
  the museum still comes first.

### Two orders that must not be confused

| Order | What it is | Does it matter? |
| --- | --- | --- |
| **Player action order** of the past player | The sequence in which the past player used items (`Intervention.order`, already stored) | **Yes**, as *arrival order* inside epoch 0. "Beavers then wolves" means the beavers were in the creek first. Ties never happen: `order` is monotonic. |
| **Player action order** of the future player's rewrites | The sequence in which chronicle phrases were cycled | **Never.** A rewrite is *state* (which phrase is chosen), not an event. Only the final set of chosen phrases is an input. This makes rewrite brute force harmless and removes a whole class of paradoxes. |
| **Historical date** of a policy | The date printed in the passage ("In 1888…") | **Yes**. Policies become active at their epoch and only affect what happens from then on. A date can itself be an editable phrase ("founded in [1888 / 1924]"), which is how the future player controls order. |
| **Historical date** of a process outcome | When the simulation says the dam formed, the fire broke out, etc. | Output only. Written to the event log and the chronicle. |
| **Future tool use order** | Rope, shovel, pump… used in the future era | Applied after epoch 4 in use order; they never touch history. |

## 2. World-state variables

Global variables live in `env` (already `Record<string, number>` in
`src/shared/types.ts`). Per-zone variables are `env` keys namespaced by zone:
`"creek.water"`, `"ridge.forest"`. Enums are stored as small integers; the
names below are for humans.

### 2.1 Global

| Var | Range | Meaning | Starts at |
| --- | --- | --- | --- |
| `warmth` | 0 cold · 1 mild · 2 warm · 3 hot | Climate | level (`env`) |
| `industry` | 0 none · 1 workshops · 2 mills & mines · 3 heavy | Industrial development | 0 |
| `settlement` | 0 wild · 1 hamlet · 2 town · 3 city | Size of the human footprint | level |
| `prosperity` | 0–2 | Money in the valley (drives building, museums) | 0 |
| `tech.steam` `tech.rail` `tech.electric` `tech.combustion` `tech.archaeology` | 0/1 flags | Available technologies (some unlock future tools) | 0 |
| `preservation` | 0 none · 1 archive · 2 museum | Cultural preservation institutions | 0 |
| `war` | 0 none · 1 requisition · 2 fortified · 3 spared | Outcome of a scripted war event, if the level has one | level |
| `ignition.*` | 0/1 per source: `pipes`, `sparks`, `tinder`, `bonfire` | Ignition sources present | 0 |
| `firefighting` | 0/1 | A brigade/bell exists (requires settlement ≥ 1) | 0 |

### 2.2 Per zone

A level is split into 3–6 named zones (`millbank`, `creek`, `ridge`, …) with an
adjacency list (for fire spread and water table) and flags (`lowland`,
`riverbank`, `hilltop`).

| Var | Range | Meaning |
| --- | --- | --- |
| `water` | 0 dry · 1 low/fordable · 2 normal · 3 flooded | Water level |
| `forest` | 0 bare · 1 sparse · 2 wood · 3 old growth | Forest density = fuel = timber = anchors |
| `beavers` `wolves` `grazers` | 0 none · 1 few · 2 thriving | Animal populations (grazers = rabbits or sheep) |
| `dam` | 0 none · 1 active · 2 abandoned · 3 breached · 4 human-built | Dam state |
| `burned` | 0 / epoch number when it burned (latched) | Fire history |
| `ground` | 0 intact · 1 burrowed · 2 eroded · 3 silted · 4 built-over · 5 excavated | Surface condition |
| `mine` | 0 none · 1 dug · 2 flooded · 3 collapsed | Mine tunnels |
| `infra` | bitset: `bridge`, `rail`, `road`, `buildings` | Infrastructure present |
| `protected` | 0/1 | Reserve status (no logging, replanting after fire) |

### 2.3 Objects (artefacts)

Hideable, recoverable objects (the Bronze Heron, the strongbox, the notebook)
are tracked individually, because "preserved *and* accessible" is a puzzle goal.

| Field | Values |
| --- | --- |
| `zone` | where it is |
| `condition` | `intact` · `damaged` · `destroyed`🔒 · `lost`🔒 (sold/melted away; 🔒 = latched, see §5) |
| `cover` | `none` · `buried` · `submerged` · `built-over` · `locked` · `sealed` |
| `custodian` | `nobody` · `town` · `museum` · `estate` · `army` |
| `known` | 0/1: does society know it exists (visible objects are known; hidden ones are not) |

**Derived:** `accessible(obj)` = `condition ∈ {intact, damaged}` AND the
future player can remove its `cover` with a tool they have (§3 of ITEM_LIBRARY)
AND its zone is reachable. This is computed at the end, not simulated.

### 2.4 Derived quantities (computed, never stored)

| Derived | Formula | Used by |
| --- | --- | --- |
| `fuel(z)` | `forest(z)` + 1 if wooden `buildings` in z | fire |
| `dryness(z)` | `warmth` + `level.drought` − (1 if `water(z)` ≥ 2) | fire |
| `fireRisk(z)` | `fuel(z) + dryness(z)` | fire threshold (≥ 4) |
| `ignited(z)` | any `ignition.*` source applies to z (pipes: settlement ≥ 1 in z or adjacent; sparks: `infra.rail` in z; tinder/bonfire: placed in z) | fire |
| `crossing(z)` | first matching zone state that is walkable | level report, soft-lock checker |

## 3. Causal dependency graph

Arrows: `→` increases / causes, `⊣` decreases / prevents. Labels name the rule
in INTERACTION_MATRIX.md.

```mermaid
flowchart LR
  subgraph PAST["Past player (physical causes)"]
    BEAV[Beavers]; WOLF[Wolves]; RAB[Rabbits]; SEED[Oak seed]
    PICK[Prospector's pick]; TIND[Tinderbox]; TOB[Tobacco]
    HERON[Bronze Heron]; NOTE[Notebook]; BOX[Strongbox]
  end
  subgraph CHRON["Future player (society's reactions)"]
    ENERGY[Energy policy]; FORPOL[Forest status]; FUR[Fur trade]
    RAIL[Railway route]; CUSTOM[Smoking custom]; SCI[Learned society]
    OWN[Ownership]; WAR[War policy]; HER[Heritage policy]; RIVER[River policy]
  end

  WOLF -- R01 ⊣ --> BEAV
  WOLF -- R04 ⊣ --> GRAZ[grazers]
  RAB --> GRAZ
  BEAV -- R02 --> DAM[dam]
  FUR -- R03 ⊣ --> BEAV
  DAM -- R05 --> WUP[water upstream ↑]
  DAM -- R06 --> CROSS[gorge crossing]
  WUP -- R07 --> MINEF[mine flooded]
  GRAZ -- R08 ⊣ --> FOR[forest]
  SEED --> FOR
  FORPOL -- R09/R10 --> FOR
  FOR -- R11 --> FUEL[fuel]
  PICK -- R12 --> COAL[coal seam] & GOLD[gold find]
  COAL --> IND[industry]
  ENERGY -- R13 --> IND
  ENERGY -- R14 --> DAM
  GOLD -- R15 --> SET[settlement]
  IND -- R16 --> SET
  SET & IND -- R17 --> RAILX[railway]
  RAIL --> RAILX
  IND -- R18 --> WARM[warmth]
  WARM -- R19 --> DRY[dryness]
  WARM -- R20 --> MELT[ice melts / creek dries]
  RAILX -- R21 --> IGN[ignition]
  TOB & CUSTOM -- R22 --> IGN
  TIND --> IGN
  FUEL & DRY & IGN -- R23 threshold --> FIRE((fire))
  FIRE -- R24 --> FOR
  FIRE -- R25 --> INFRA[wooden infrastructure ⊣]
  FIRE -- R26 --> RUINS[exposed ruins]
  FIRE & GRAZ -- R27 --> EROS[erosion: scree + silt]
  FORPOL -- R28 ⊣ --> EROS
  SCI -- R29 --> TECH[technology]
  NOTE -- R30 --> TECH
  TECH --> TOOLS[future tools]
  HERON --> OBJ[artefact fate]
  WAR -- R31 --> OBJ
  HER -- R32 --> OBJ
  OWN -- R33 --> OBJ
  FIRE -- R34 --> OBJ
  RIVER -- R35 --> WUP
  WUP -- R36 --> OBJ
  EROS -- R37 --> OBJ
  BOX --> OBJ
  OBJ & TOOLS --> ACCESS{{accessible?}}
```

Five highly interconnected systems (each touches at least three others):

| System | Core variables | Connects to |
| --- | --- | --- |
| **Water** | `water`, `dam`, `mine` | Fauna (beavers), Energy (hydro), Heritage (submerged objects), Fire (wet zones resist) |
| **Forest & Fire** | `forest`, `burned`, `ground`, `ignition.*` | Fauna (grazing, beaver timber), Climate (dryness), Society (customs, reserves), Heritage (rubble, exposed ruins) |
| **Fauna** | `beavers`, `wolves`, `grazers` | Water (dams), Forest (grazing), Society (fur trade, hunting ground) |
| **Industry & Climate** | `industry`, `warmth`, `tech.*`, `settlement`, `infra` | Water (hydro dam, melt), Fire (sparks, dryness), Heritage (built-over, prosperity → museum), Tools |
| **Heritage & Access** | artefact fields, `preservation`, `custodian` | War, Fire, Water, Erosion, Settlement, Tools |

## 4. The resolution algorithm (one function, no Phaser)

```
resolve(level, interventions, chosenPhrases, futureToolUses):
  1. HISTORY BASELINE   apply deep-history records (the only records that change the past screen, §6)
  2. PAST WORLD          baseline entities + item.create(iv) for each intervention, in iv.order
                         (unchanged from today's resolveWorlds)
  3. SEED STATE          vars = level.env + zone defaults
                         for iv in interventions by order:  item.onArrive(vars, iv)   // epoch 0, arrival order matters
                         log "epoch 0" events (e.g. "Beavers were released into the creek.")
  4. POLICIES            for each century record: chosen phrase → policy {startsEpoch, effects}
  5. EPOCH LOOP          for e in 1..4:
                           a. activate policies whose startsEpoch == e; fire scripted level events dated in e
                           b. run PROCESSES in this fixed order, each reading the state after the previous one:
                              1 fauna     (predation, fur trade, dam building, grazing)
                              2 flora     (growth, grazing pressure, logging, replanting)
                              3 hydrology (dams → water; melt; drought; mines flood)
                              4 economy   (settlement, industry, prosperity, rail, tech)
                              5 climate   (warmth from industry)
                              6 hazards   (fire threshold + spread; floods)
                              7 heritage  (artefact fates: war, museum intake, burial, sale)
                              8 decay     (abandoned dams breach, wood rots, mines collapse)
                           c. every change of a var writes an Event {epoch, year, ruleId, zone, text}
  6. ZONE STATES         for each zone: pick the first authored state whose predicate matches → entities
                         (+ today's item age() and TimelineRules still run for item-specific looks)
  7. FUTURE TOOLS        apply futureToolUses in order; drop any whose target no longer exists
  8. OUTPUT              { past, future, log, vars }
```

Why fixed process order? It makes "same inputs → same outputs" trivially true,
it is how every rule in INTERACTION_MATRIX can be unit-tested in isolation, and
it resolves simultaneous effects without negotiation (e.g. wolves eat beavers
*before* beavers build in the same epoch).

Why no fixed-point iteration? Feedback loops (fire → bare → erosion → silt →
water) are spread across epochs instead. A loop can advance at most one step
per epoch, so it always terminates.

Cost: ~10 zones × 15 vars × 4 epochs ≈ nothing. Re-running on every action
(today's approach) stays fine.

## 5. The six kinds of dependency

| Kind | Definition | How the model expresses it | Examples |
| --- | --- | --- | --- |
| **Order-independent** | Result is the same whatever order the inputs came in | Effects that only *add* to a var or are combined with `max` | Two seeds in different zones; coal + tobacco; any combination of chronicle phrases |
| **Order-dependent** (arrival) | Which past item arrived first changes the outcome | `onArrive` checks current vars in epoch 0 | Wolves before beavers → beavers never establish. Beavers before wolves → dam built, then abandoned, then breached |
| **Order-dependent** (dates) | Which policy/event comes first in history | Policy `startsEpoch` vs event epoch | Museum founded 1888 (before the 1916 war) protects the Heron; founded 1924 is too late |
| **Reversible** | A later cause can undo an earlier effect within the century | Var can go back down | Forest regrows after an early fire; water returns when a dam breaches; fur trade ends a beaver colony |
| **Irreversible within a timeline** 🔒 | Once set, no later rule can unset it in this resolution | **Latched** fields: `burned` epoch, artefact `destroyed`/`lost`, species extinct (pop 0 with no source), `mine` dug | Melted bronze stays melted. A burned wooden bridge is gone unless a policy rebuilds it as a *new* entity |
| **Delayed** | Effect appears epochs after the cause | Processes that need a var to persist for N epochs (counters like `"creek.damAge"`) | Abandoned dam breaches one epoch after the beavers vanish; erosion needs one bare epoch after a fire |
| **Threshold** | Nothing happens until a sum crosses a line | Comparison in a process | Fire when `fireRisk ≥ 4` and ignited; ice melts at `warmth ≥ 2`; creek dries at `warmth = 3`; rail needs `settlement ≥ 2 or industry ≥ 2` |

"Irreversible" is always *within one resolution*. Changing an input (resetting
the level, choosing another phrase) recomputes everything from scratch, so
players can always undo by changing a cause, never by editing an outcome.

## 6. History rewrites without paradoxes

Two classes of chronicle record:

| Class | Dated | Changes | Example | Rule |
| --- | --- | --- | --- | --- |
| **Deep history** | Before year P ("long before anyone remembers") | Past *baseline* (both screens) | L1 Raven Cliff steps | Rare. Max one per level. Only ever **adds** reachable geometry, never removes ground under an item. |
| **Century chronicle** | Between P and F | Only epochs 1–4 → only the **future** screen | Energy, forest status, war, heritage | Default. The past screen never changes when the future player writes. |

Rules that keep rewrites consistent:

1. **Phrases are dispositions, not outcomes.** "The woods were declared a
   protected reserve" — yes. "The Heron survived" — never. The simulation
   decides what follows from the disposition.
2. **A policy with an unmet precondition still resolves, honestly.** "The mills
   turned to coal" with no coal found → industry stays low and the chronicle
   says "Coal had to be hauled from far away, and the mills struggled." That
   sentence is itself a clue (and a deliberate *mismatch* between intent and
   world).
3. **Policies never mention player items.** They talk about the town, not the
   past player's crate of beavers.
4. **Books are outside the simulation.** Lecterns/archives always exist and are
   reachable in every zone state (level-report check, see MVP_SCOPE). A fire may
   burn the town; the archive is stone.
5. **Past interventions are re-validated** only after a deep-history rewrite. If
   `canPlace` now fails, the intervention is inert and its item is refunded
   with a toast ("The crate washed away. It is back in your pack.").
6. **Future tool uses are re-validated** after any change: a felled-tree bridge
   whose tree no longer exists is dropped and the tool stays available.
7. **Players standing in newly solid geometry** are nudged to the nearest free
   spot, or to the era spawn if none within 64 px (engine).

## 7. Zone states: how variables become levels without combinatorial explosion

Each zone has an ordered list of authored states. The first predicate that
matches wins. Example for the L2 gorge:

| Priority | State | Predicate | Looks / plays like |
| --- | --- | --- | --- |
| 1 | `trestle-burned` | `infra.rail` && `burned ≥ railEpoch` | charred pylons, impassable |
| 2 | `trestle` | `infra.rail` && route = creek | wooden rail bridge (walkable) |
| 3 | `dam` | `dam = active` | stick mound fills the gorge, crest walkable |
| 4 | `dam-breached` | `dam = breached` | three stick piles, jumpable gaps |
| 5 | `silted` | `ground = silted` | gravel floor, low water, climbable banks |
| 6 | `dry` | `water = 0` | dry bed, climbable banks |
| 7 | `torrent` | always | deep fast water (hazard) |

The combinatorics are bounded by *zones × states* (≈ 5 × 5 = 25 authored looks
per level), not by *items × phrases*. Different causes converge on the same look
(silt from fire+rain *or* from grazing+rain), which is cheap to build and makes
causality learnable.

## 8. The event log → chronicle

Every var change writes an `Event`. Each rule has a sentence template:

```
R02 dam-built      "{year}: Beavers dammed the {zoneName}."
R07 mine-flooded   "{year}: The rising water crept into the {mineName}. It was abandoned."
R31 bronze-melted  "1916: {objName} was melted down for the war effort."
```

* After each action, the UI shows the **headline**: the 1–2 events with the
  highest `salience` that changed because of this action.
* At level end, the **full chronicle** lists every event in date order, grouped
  by epoch. That is the "full chronicle reveal" DS asked for.
* The **discovery journal** stores `(ruleId)` the first time an event of that
  rule is shown; see INTERACTION_MATRIX.md §6 (discovery and feedback).

## 9. Mapping onto the current code (for the implementer)

| Today | Proposed (all additive, optional fields only in `shared/types.ts`) |
| --- | --- |
| `resolveWorlds()` steps 0–4 | Keep. Insert steps 3–5 (seed, policies, epoch loop) before aging; step 6 adds zone-state entities |
| `LevelDef.env` | Same object, plus zone keys like `"creek.water": 3` |
| `HistoryRecord.variants[].add/remove/env` | Add optional `policy` (var effects + `startsEpoch`) and `kind: 'deep' \| 'century'` (default `deep` so L1 is unchanged) |
| `TimelineRule` | Keep for item-specific looks. New `Process` modules in `src/timeline/processes/*.ts`, auto-registered like rules |
| `ItemDef` | Add optional `onArrive(vars, iv, zone)` |
| — | `LevelDef.zones?`, `LevelDef.pastYear?`, `LevelDef.gap?`, `LevelDef.events?` (scripted war etc.) |
| `WorldState.env` | Also returns `log: Event[]` on `Worlds` |
| `CampaignState` | Optional `futureToolUses?`, `journal?: string[]` |
