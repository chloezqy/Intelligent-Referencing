# UI consistency audit

**Status: decisions agreed on 2026-12-09.** Fixes follow the batches in section 6.

**Scope:** app UI only. The example screens and the Studio Blue board on the canvas are design content and are excluded.

**Method:**
- Measured the computed styles of every visible element in each surface at 1440 × 900.
- Tallied the declarations in `src/index.css`.
- Checked the UI strings against [UI_WORDING.md](UI_WORDING.md).

**Surfaces checked:**
- the selection toolbar and the Adjust interpretation panel
- the inspector (AI actions, Match library, Pick source, the property sections)
- Compare and match
- the Share reference panel
- the references sidebar
- the help dialog, the perspective menu and the bottom toolbar

---

## 1. Summary

The Phase 2 and 3 tokens exist, but most of the UI built since then doesn't use them. There are now **three visual systems side by side**:

| System | Where | Text | Greys |
| --- | --- | --- | --- |
| Slate (newest) | AI actions, Match library, Pick source, interpretation panel, share panel, perspective menu | 12–13px | blue-grey `#2b3740` `#5b6772` `#83909a` |
| Purple-grey (oldest) | inspector property sections, selection preview, share header, toolbar labels | 9–11px | `#57535f` `#807789` `#8c8593` `#a198aa` |
| Neutral (the tokens) | help dialog, references sidebar, some buttons | 11–12px | `#222` `#555` `#777` `#999` |

The clearest case is the inspector. The AI actions panel (13px slate) sits directly above Position and Layout (10–11px purple-grey).

---

## 2. CSS measurements (`src/index.css`, app rules only)

| What | Count | Target |
| --- | --- | --- |
| Token references (`var(--sr-…)`) | 212 | — |
| Hard-coded hex colours | 1,002 | mostly tokens |
| Distinct text colours | ~40 | 4–5 |
| Distinct border radii | 31 | 3–4 |
| Distinct box shadows | ~40 | 3 |
| Font sizes in use | 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18px | 10–14px for UI |
| Text below the 10px floor | 9px ×35, 8px ×3, 7px ×2 | none |
| Font weights | 400, 500, 600, 650, 700 | 400, 500, 600 |
| Accent-like blues | 8 (`#0d99ff` `#0788e5` `#176da8` `#5e87a5` `#3f7fae` `#3f78a8` `#0879c9` `#4c9bd2`) | 3 (accent, hover, strong) |
| Selectors redefined 3+ times | 63 (e.g. `.right-sidebar` ×7, `.ai-command` ×7) | 1 each |
| `!important` | 21 | as few as possible |

The repeated selectors are override layers that have built up over time. They're why a style change sometimes doesn't take effect.

---

## 3. Findings by area

Severity:
- **High:** visible to every participant and clearly inconsistent.
- **Medium:** noticeable side by side.
- **Low:** polish or maintainability.

### High

1. **Two text systems in the inspector.**
   - AI actions uses 13px with slate greys.
   - The property sections use 10–11px with purple-greys: section titles are 11px/600 `#36313d`, field labels 10px `#7f768a`, helper text 10px `#a198aa`.
   - The selection preview's type label is 9px.

2. **Compare and match uses its own scale.**
   - Text ranges from 7.2px (Layer A/B thumbnails) and 9px (Current/Proposed, screen names, "Rule-based") up to 13px/600 headings.
   - It has uppercase labels ("REFERENCE", "TARGET").
   - It uses 700 weights ("Property", "Size", table headers).
   - Its secondary buttons are 11px with 6px corners and borders. AI actions uses 12px with 8px corners and no border.

3. **Four primary button styles.**

   | Button | Size / weight | Radius | Height |
   | --- | --- | --- | --- |
   | Apply 38 styles (AI actions) | 13px / 500 | 9px | 38px |
   | Use source (Pick source) | 12px / 500 | 9px | 30px |
   | Send reference (share) | 12px / 600 | 8px | 34px |
   | Apply changes (compare) | 12px / 600 | 8px | 34px |

4. **About 40 text greys across three families** (see section 1). The tokens define one neutral family that's barely used (`var(--sr-text)` appears 5 times).

### Medium

5. **Panel headers differ.**
   - Adjust interpretation: 11px/500 slate.
   - Share reference: 12px/500 purple-grey `#57535f`.
   - AI actions: 13px/500 blue.
   - Compare and match: 13px/600.
   - Help: 12px/600.

6. **Three text boxes, three styles.**

   | Box | Text | Box radius | Height | Send button |
   | --- | --- | --- | --- | --- |
   | Ask AI to change… (inspector) | 13px | 10px | 44px | 8px |
   | Refine reference with AI (interpretation) | 11px | 12px | 52px | 5px |
   | Message (optional) (share) | 12px | 10px | ~58px | none |

7. **Three segmented controls.**
   - Match library / Pick source: 13px, 7px corners, 34px tall.
   - Drawn area / This screen / All screens: 11px, square, 29px.
   - Before / After: 12px, 5px corners, 26px.

8. **Secondary and quiet buttons vary.**
   - Dismiss: 12px, 8px corners, no border.
   - Cancel, Undo, Redo (compare): 11px, 6px corners, bordered.
   - More options (share): 11px, 5px corners.
   - Continue sharing (sidebar): 12px, 8px corners, bordered.

9. **Text below 10px outside Compare.**
   - Share panel: "● Online" and "Offline" at 9px.
   - Interpretation panel: "1 object" counts and placeholder at 10px.
   - Sidebar: the unsent-share note at 10px.

10. **Panel frames vary.**
    - Floating panels (share, perspective menu): 11px corners, border, shadow.
    - Help dialog: 10px corners, no border or shadow.
    - AI actions card and bottom toolbar: 14px corners.
    - Shadows: two different floating shadows are in use (`0 6px 22px #00000014` and `--sr-shadow-popover`).

### Low

11. **Three link blues.** "Studio Blue" `#237cb9`, "Change" `#3f78a8` and "Locate" `#0d99ff` look like the same kind of link.

12. **Status text colours.** "Online" green `#26875c` is fine. "Offline" uses `#929ba3`, which doesn't belong to any family.

13. **Maintainability.**
    - 63 selectors defined 3+ times and 21 `!important`.
    - 20 z-index levels (1–100) with no scale.
    - This doesn't show in the UI, but it makes fixes fragile.

---

## 4. Wording (against UI_WORDING.md)

| Rule | Off-list strings | Should be |
| --- | --- | --- |
| §2 layer, not object | "1 object" (interpretation suggestion counts), "Selected objects", "These are different kinds of objects…", "No active examples. Click an object to add it." | layer / layers |
| §4 sentence case | "REFERENCE", "TARGET" (compare side labels, uppercase) | Reference, Target |
| §6 one loading message | "Understanding your selection…", "Reading N layers…", "Looking for similar layers…", "Analyzing design relationships…", "Analyzing differences…", "Thinking…" | Decide: keep the stepped "Reading… / Looking for…" pair (added for the gesture animation) and use one plain message elsewhere |
| Text-box placeholders | "Ask AI to change…", "Describe what you want" (interpretation, was "Describe what to select…"), "Message (optional)" | One pattern, e.g. a verb + "…" |

Already consistent:
- library vs design system: the visible strings comply. "Design System" in `EditingToolbar.tsx` is only an internal panel id.
- source vs reference, including the Design reference exception.
- the names Hilary and Chloe.

---

## 5. Decisions

**Agreed on 2026-12-09: all five as recommended, plus the wording fixes in section 4.**

1. **Which grey family becomes the standard?**
   - **Recommended: slate (blue-grey).** The newest and most-used panels are built on it, and it pairs with the blue accent. I'd update the `--sr-text*` tokens to slate values and retire the purple-greys.
   - Alternative: the current neutral tokens, which means restyling every slate panel.
2. **Body text size for panels.**
   - **Recommended: 12px body, 11px secondary, 13px panel titles,** with 10px as the floor and nothing smaller.
   - This brings the AI panels down slightly (13 → 12) and Compare and the property sections up (9–11 → 11–12).
3. **One primary button:** **recommended 12px/600, 8px corners, 34px tall** (the share and compare version), with a compact 30px variant for in-row actions like "Use source".
4. **Panel frame:** **recommended 12px corners (`--sr-radius-lg`), 1px `#d4dde3` border and one floating shadow** for every popover, the help dialog included. Keep 14px for the bottom toolbar only if you want it to read as a separate tool.
5. **Loading wording:** keep the stepped gesture messages and use "Understanding your selection…" for every other wait?

---

## 6. Suggested fix batches (after the decisions)

Each batch is one commit, checked in the preview.

1. **Tokens.** Update `--sr-text*`, add slate border and surface tokens, one floating shadow, the link blue and a z-index scale. No visual change beyond the colour family.
2. **Inspector.** Property sections and the selection preview move to the shared scale, so they match AI actions.
3. **Buttons and controls.** One primary button, one secondary button, one segmented control, one text box.
4. **Canvas panels.** Interpretation panel, share panel, perspective menu, help dialog: headers, frames, 9–10px text.
5. **Compare and match.** Type scale, no uppercase, no 700 weights, buttons.
6. **Wording.** The strings in section 4.
7. **Cleanup.** Merge the repeated selectors and remove `!important` where it's no longer needed. No visual change.

---

## 7. Progress (2026-12-09)

| Batch | Commit | Status |
| --- | --- | --- |
| 1. Tokens: slate greys, borders, surfaces, link, one shadow | 0106703 | Done |
| 2. Inspector property sections | 0106703 | Done |
| 3. Buttons, segmented controls, text boxes | f0587a5 | Done |
| 4. Floating panels: frame, titles, body text | f0587a5 | Done |
| 5. Compare and match | 63336db | Done |
| 6. Wording | 63336db | Done |
| 7. Cleanup | see below | Partly done |

**Cleanup notes:**
- **Removed:** 346 declarations that could never apply (an earlier declaration overridden by a later rule with the identical selector, in the same media context, with the same `!important` status), and 36 rules left empty.
- **Verified:** each element's full computed style was compared before and after in five states (idle, card selected, Match library, interpretation panel, share panel), 6,697 elements in total. There were 0 differences.
- **Not done:** merging selectors that are still defined in several places (69 now) and removing the 21 `!important` declarations. Neither is provably free of visual change by automated checks, because moving a rule changes which rule wins. Each would need a manual review area by area.
- **Ongoing:** new styles should use the `--sr-*` tokens and go in the existing rule for that selector, not a new block at the end of the file.
