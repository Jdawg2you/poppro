# Ameristead base plan — handoff to the MyPopPro thread

Built 10 Dec 2026 by the Health ZONE thread, on Jesse's instruction, then handed over
because this repo belongs to the MyPopPro thread. Branch: `ameristead-base`, off `778c51f`.
**Nothing pushed. Not shipped.**

## What Jesse asked for

1. A **hidden link** at the bottom-right of the Decision tree (step 3), plain muted text
   reading "Ameristead", under the "Agent check before quoting" footer. He sent a screenshot
   circling the exact spot.
2. Clicking it works **like the Amerus pill**: turns Ameristead on and jumps to the Quote.
3. Ameristead is a **base plan**, like Bright Life or Triad-Cigna — not an add-on.
4. The three columns read **"Ameristead + ManhattanLife Essential / Complete / Comprehensive
   add-ons"**, same shape as Amerus VL 500.
5. Any of the **seven plans** pickable from the base row, with the **(i) bump-out** showing
   that plan's benefits, **clickable brochures**, and the **billing dates** carried through to
   Enroll. Explicitly **not** customer-service phone numbers.

## What is in the diff (149 insertions, 13 deletions, `tool/index.html` only)

- `AMST_PLANS`, `AMST` (rates/ded/oop/vis/rx/states/net/cutoff/src), `amstName`, `amstPlan`,
  `amstSold`, `amstOn`, `amstRx`, `pAMST`, `amstQuote` — inserted after `amerusDocsHTML()`.
- `AMST_BEN_SRC` — 22 benefit rows per plan for all seven, **extracted from the carrier's own
  2027 SBCs**, not retyped. `amstBen(k)` builds the drawer view from it.
- `AMST_DOCS`/`amstDocs()`/`amstDocsHTML()` — the carrier's real public brochure URLs on
  `enrollment123.com/media/1579/Brochures/`, verified present on all seven product pages.
- `AMST_ENROLL` — **deliberately empty.** Jesse's own 1Enrollment link goes here. The link we
  were sent is keyed to another agent (Ginger Lichlyter) and enrolling through it may credit
  her, so nothing is hardcoded; `NONMH.amst.url()` falls back to `/manage`.
- Registered in `BASE_NAME`, `LINEUP_NAMES`, `LINEUP_BASES`, `pbTierDefaults`, `pbResetTier`
  (via LINEUP_BASES), `pbControls` (plan picker), `pbWhyNot`, `planName`, `netOf`, `NONMH`,
  `benFileFor`, `benOpen`, `benCol`, the base dispatcher, the quote lines, `sname`, the spoken
  line and the builder slot name.
- `csRouteQuote` now pins Ameristead the way it already pinned Amerus.

## Verified working

Rates: all 28 (7 plans x 4 households) correct against the carrier rate card. State gating
correct (NC/FL yes, MA/WA no). `amstBen` returns 8 key rows, 6 sections, 10 notes per plan.
Brochure URLs resolve per plan. `tools-check.sh` prints `syntax OK (4 script block(s))`.

**Seen rendering correctly**: three columns headed Ameristead Essential / Complete /
Comprehensive, "Ameristead + ManhattanLife ... add-ons", base row $544, decision-tree banner
reading "picked Ameristead Bronze".

## 🔴 The open bug — this is the thing to fix

Driving the flow from the console, the lineup applies and `pbResetTier` assigns
`S.cfg[t].base='amst'` correctly, but the base is **gone immediately after `compute()`**
inside `pbReprice()`. Traced precisely:

```
ASSIGNED better base=amst now=amst sameObj=true
pbReprice:in              base=amst
pbReprice:autoPriceTiers  base=amst
pbReprice:fill            base=amst
pbReprice:compute         base=undefined   <-- here
```

After that, `effCfg` rebuilds the tier from `TIERCFG` (which has no `base`), so the columns
fall back to the ManhattanLife ladder and `benCol` reports the Triad-Cigna fall-through.

Suspect: the `S.cfgVersion!=='B-core4-v2'` migration at ~line 11874 wipes `S.cfg` wholesale.
**Not confirmed** — `cfgVersion` already read as stamped on a later attempt and the base was
still lost, so there is at least one more writer. It reproduced on a clean load every time
except one, where the full flow rendered correctly — so it may be an artifact of poking
`S.client` from the console instead of creating a client through New client, or it may be
real. **That is the question to settle first.** Exercise it through the real UI (New client →
Intake → Decision tree → the Ameristead link) before concluding anything.

## Also outstanding

- The Good/Better/Best add-on sizing is mirrored from Amerus with Hospital Indemnity sized to
  the Ameristead deductible. Jesse settled Amerus's ladder himself on 6 Dec; **this one is his
  call too** and should not ship on my defaults.
- `tools-check.sh` parity fails on `MEDS`/`MED_FOR` vs `~/script-navigator/index.html`. This
  diff touches neither (0 matching lines) — it is pre-existing drift, and per CLAUDE.md the
  fix belongs in the navigator, never here.
- Diamond 4.1's 2027 out-of-network status is genuinely unresolved (three sources disagree);
  the drawer notes say to confirm with the carrier.
- The posted formulary is the 2026 list and is image-only, so no drug can be confirmed from it.

## Carrier facts the build encodes

Composite-rated (same price at every age — verified at 25/45/64/67 on Bronze). Cigna PPO
network. **Not guaranteed issue**: 11 medical questions, 3 attestations, client must be
self-employed with an EIN or a W-2 employee. Blood pressure is not asked about. E-signature by
the **20th, 11:59 p.m. Eastern** or the effective date rolls a month; annual changes 1 Nov–5
Dec; bank-payment changes need 15 days' notice. Sold in 46 states, not HI/MA/OR/VT/WA.
