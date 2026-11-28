# MVP_SCOPE — what to build in the remaining ~20 hours

> Status: proposal for review. Two developers, roughly 20 hours left of a
> 24-hour hackathon, so about 2 × 13 productive hours after sleep, food and the
> demo. Lanes follow docs/CONTRIBUTING.md: **A = engine & feel (DS)**,
> **B = rules & content (Jan)**.

## 1. The one-sentence MVP

**Level 1 polished, Level 2 fully systemic, Level 3 reduced to the Heron
puzzle**, on a small simulation (4 epochs, ~15 variables, ~25 rules), with
headlines, a camera pan and an end-of-level chronicle.

If time runs out, the cut order is in §6. Level 2 is the showcase. It must be
great before Level 3 starts.

## 2. Ruthless selection

### In (⭐ in the other docs)

| Area | MVP | Why it earns its place |
| --- | --- | --- |
| Simulation | Variables of CAUSAL_MODEL §2, epoch loop, fixed process order, event log, zone states | Everything else depends on it. ~250 lines of pure TS + tests |
| Past items | Existing 3 + **beavers, wolves, prospector's pick, tinderbox** (L2) + **Bronze Heron, notebook, tobacco** (L3) | Each one is in ≥ 2 solution paths |
| Chronicle | **H01** (exists), L2: **H02 energy, H03 woods, H05 railway**; L3: **H09 war, H10 relics (2 phrases), H11 river** | 3 books per level keeps reading low |
| Future tools | **Rope** (L2), **spade, electric pump** (L3) | Rope gives the future player platforming agency in L2; pump makes the "hidden" path work |
| Feedback | Title card with years · dated headline toast · camera pan to the most salient changed zone · end-of-level chronicle | DS's "result shown clearly, possibilities hidden" + "full chronicle reveal" |
| Engine | **Passage** entity (mine adit / rail tunnel: press ↑ to go through) · future tool use key · nudge-out-of-solid | The only new engine mechanics. Everything else is entities with existing collision types |
| Levels | L1 (text tweaks) · L2 paths A, B, C, D (+E if the chainsaw is in) · L3 paths A, A′, B, C | ≥ 3 different paths per level |
| QA | Level report extended: run every `solutions[]` entry, print each zone's final state, check every book is reachable in every listed solution | Cheap insurance against soft-locks |

### Out (for now)

| Cut | Reason | Back in if… |
| --- | --- | --- |
| Discovery journal UI | The headline + end chronicle already teach; journal is polish | Time left after L3 (store `journal` ids from day one, it is 5 lines) |
| Rabbits, strongbox, deed, boat, charges, excavation kit, windmills | Each needs new art or a new movement mode; none is on a required path | Rabbits first (Low cost, adds C22 and the L2 past-only path C variant) |
| Chainsaw | Adds path E only | Lane A has spare time after the rope (it reuses the rope's "tool targets an entity" code) |
| Metal detector | Nice for the mismatch moment, not required | After the pump (shares tech flag) |
| H04 fur, H06 pipes, H07 society, H08 estate, H12 economy, H13 bell | More reading, more combinations to test | H08 brings path D (C18), the funniest L3 twist: first to return |
| NPCs | DS: out of scope | — |
| Continuous values, weather, fluid simulation, a generic rule engine/graph | "Simple over clever" | Never in this hackathon |

## 3. Build order and hours

Hours are from the moment both agree on this doc (H0).

| Block | Lane B (Jan): rules & content | Lane A (DS): engine & feel |
| --- | --- | --- |
| **H0–1** | Together: agree on variable names and the optional type fields (§4); one small PR to `src/shared/types.ts` | |
| **H1–5** | `src/timeline/sim/`: vars, epochs, process order, event log, policies on records. Tests: determinism, rewrite order-independence, C01, C02 | Title card (years + gap). Headline toast with dates (extends today's toast). Camera pan to the zone named in the top event |
| **H5–9** | L2 content: beavers, wolves, pick, tinderbox (`items/defs`), processes for fauna/flora/hydrology/economy/climate/hazards, zone states, `02-beaver-creek.ts`. Tests: C05/C06, C07, C09, C10 | Passage entity. Future tool slot + **rope**. Placeholder art for dam, breached dam, trestle (+burned), scree, stumps, mine head |
| **H9–10** | **Playtest L2 with two outsiders.** Watch, don't explain. Note where they get stuck | same |
| **H10–14** | Tune L2. L3 content: Heron, notebook, tobacco, heritage process, war event, `03-heron-of-ashford.ts`. Tests: C13, C14, C15, C16 | End-of-level chronicle screen. Spade + electric pump (reuse tool slot). L3 art: reservoir, spire, museum, pedestal |
| **H14–16** | Playtest L3. Fix. Level report + `npm run level:report` | Juice: sounds, the time-lapse fade, toast styling. Neutral item descriptions everywhere |
| **H16–18** | Buffer / one stretch item (H08 estate path, or rabbits, or the journal) | Deploy to Pages, demo script, record a 60 s video |
| **H18–20** | Freeze. Only fixes | Submission |

**Decision gates.**
* **H9**: L2 not fun yet → drop L3, spend H10–16 on L2 and polish.
* **H14**: L3 not working → ship L3 with path A only (plaza + museum 1888) as a teaser.

## 4. Code changes this implies (for the implementer, not done yet)

All additive; no breaking change to `src/shared/types.ts` (optional fields only):

| Type | New optional field | Purpose |
| --- | --- | --- |
| `LevelDef` | `pastYear`, `gap`, `zones`, `events`, `solutions[]` | Time, zone states, scripted war, multiple example solutions |
| `HistoryRecord` | `kind: 'deep' \| 'century'`, `date` | L1 stays `deep` by default |
| `HistoryVariant` | `policy: { startsYear, set: Record<string, number> }` | Century rewrites |
| `ItemDef` | `onArrive(vars, iv, zoneId)` | Epoch-0 arrival effects (order dependence) |
| `Worlds` | `log: Event[]`, `vars` | Headlines, end chronicle, tests |
| `CampaignState` | `futureToolUses?`, `journal?` | Future tools, discoveries |

New files only: `src/timeline/sim/*.ts`, `src/timeline/processes/*.ts`
(auto-registered like rules), new `items/defs`, new `levels/defs`. Core changes
(Lane A only): passage, tool slot, camera pan, title card, chronicle screen.

## 5. Tests that must exist (Vitest, Node, no Phaser)

1. Same inputs → same outputs (deep-equal worlds and log).
2. Rewrite order never matters (shuffle `revisions` insertion order).
3. One test per chain on a required path: C01, C02, C05/C06, C07, C09, C10,
   C13, C14, C15, C16.
4. Each `solutions[]` entry of L2 and L3 reaches both exits (via the level
   report's reachability helper, or at least "the crossing zone state is walkable").
5. Every book stays reachable in every listed solution (zone states never cover a lectern).

## 6. Cut order if behind schedule

1. Path E / chainsaw (already out by default).
2. L3 paths C and B (keep A and A′: plaza, museum, war, river).
3. Camera pan → replace with a one-line "Look: the gorge" toast.
4. Title card → years shown in the HUD corner.
5. L2 path D (gold) → the pick only finds coal.
6. L3 entirely (ship L1 + L2).

Never cut: determinism, the end-of-level chronicle (it is the payoff of hidden
consequences), neutral descriptions (free).

## 7. Weak spots and contradictions found (and what this plan does about them)

| Finding | Severity | Decision |
| --- | --- | --- |
| L1's chronicle changes the past screen, contradicting "future = society's reaction" | Medium | Keep it as the single **deep history** record; retitle it. No code change |
| Today's item descriptions and `story` reveal consequences | Medium | Neutral descriptions; headlines generated after use |
| `record:focus` shows the **next** phrase before choosing | Low | Open question for DS (§8). Hiding it is more "hidden"; showing it is friendlier for play-testers |
| Book cycling is free → brute force by the future player alone | Medium | Books spread across the map; no single record opens an obstacle; side effects land elsewhere |
| Split-screen: both players see both screens, so information asymmetry is weak | Low | Accept. Asymmetry comes from *attention* (each watches their own half) and from close-range future-only reading (plaques pop up only near the future player) |
| Stone Blocks are a dominant crossing item | Low | L2/L3 gaps are 500 px |
| Campaign-wide single-use items could make L3 unsolvable | High | Per-level crates; carry-overs are bonus options only |
| Fire as a universal solver | Medium | Fire kills anchors, burns trestles and notebooks; reserves replant |
| Full combinatorics of items × phrases | High | Zone states (≤ 7 per zone), converging causes |
| A single "big" generic simulation would eat the hackathon | High | 4 epochs, fixed processes, small ints, authored looks |

## 8. Open questions for DS (answer before H1)

1. **Next phrase at the book**: hide it (pure discovery) or keep showing it (faster play)? Recommendation: hide it; `Enter` reveals and applies in one step, which is still instant feedback.
2. **Camera pan**: only to the single most important change (recommended: side effects stay surprises) or to every changed zone?
3. **Per-level crates** instead of one ~10-item campaign inventory up front? Recommended (removes the worst soft-lock).
4. **L3 exit** = the future player touches the Heron? Recommended (makes "preserved and accessible" the goal).
5. **Level 2 order puzzle** (beavers then wolves): required for one path, or a bonus? Recommended: bonus (it is the best "aha", but it should not gate the level).
