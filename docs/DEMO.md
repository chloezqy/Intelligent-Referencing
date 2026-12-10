# Demo guide

## Prepare

Run `npm run dev` with Node 24. Configure the server-only AI settings from the root README if demonstrating model interpretation or natural-language edits. No model call is needed for library/source matching.

Use References → Reset demo before rehearsing. It restores the latest authored dataset and fresh A/B demo state. Keep a clean baseline for each take; old local patches can hide the visual refresh.

The six screens use grayscale commerce styling with local product photography. Studio Blue, below the screens, uses blue actions, Inter typography, cooler surfaces, 16px insets, and shadows. The contrast is intentional. Product names, artwork, screen layouts, and IDs should survive edits.

## 1. Select by meaning

Choose Smart Gesture (G) and draw through two Home product examples. In Adjust interpretation, switch Find matches in to This screen or All screens, inspect the candidate highlights, and confirm the intended group. A useful example is selecting primary shopping actions without including favorites or color swatches.

Local candidates use authored roles and hierarchy. Type and send a clarification for optional model interpretations; inspect actual results rather than promising a specific AI group. Local candidates and Keep my drawn selection remain available on failure.

## 2. Make a visible library transformation

Studio Blue shows two Product Card variants. A filled red heart marks saved products, and an outline heart marks unsaved products. Both belong to the same card family.

1. Choose Smart Gesture (G) and click the Angle Task Lamp card on Home.
2. Choose All screens. The Product cards interpretation includes both saved and unsaved cards.
3. Click cards to exclude them with the minus cursor. For example, exclude some red-heart cards. Click the Product cards option to confirm the remaining targets.

With the negotiated cards selected:

1. In AI Actions, choose Match library.
2. Select Colors, Text, Corners, Shadow, and Spacing when offered.
3. Expand See all updates and toggle Preview on canvas to compare.
4. Apply. Charcoal actions become blue; titles use library typography; card surfaces, borders, corner shapes, shadows, and insets change together.
5. Undo and redo to demonstrate control.

The matching step is deterministic and reads the actual library nodes. AI helps interpret intent and natural-language commands; do not call deterministic token copying a model-generated design.

## 3. Copy only one aspect

After restoring the baseline, select a Home card, choose Pick source, and pick a Search card. Choose Corners only, then Copy. Explain that a grid card and a list card can share a style property without becoming the same layout or copying product content.

Alternatively compare `hc1` and `sc1`, resolve only Corner radius in the intended direction, preview, and apply. Commerce cards start at 0px; Studio Blue cards use 20px. To create a meaningful canvas-source difference, edit or library-style the source first.

## 4. Ask AI to act

Select a card and submit “Make the buttons pill-shaped.” The command is interpreted relative to the selected card and its descendants. Review the unapplied plan, choose mappings, preview, then Apply reviewed changes or Discard plan. Undo restores applied changes. Selection/document changes invalidate obsolete requests and plans.

For a whole-file example, first confirm the intended primary-CTA selection, then ask for a color change. Keep favorites, secondary controls, and library samples out of the target set.

## 5. Hand off a reference

Share from the canvas context menu, optionally add a note or mention, and send to User B. Switch perspective with the right-sidebar profile control. Open the saved request in References and reply or Mark reviewed.

Active also displays the current local selection. That entry is temporary and is not a sent request. A/B demo roles are controlled by one person; real two-person collaboration requires the Node room backend and independent browser identities.

## What to watch

- Layer selection follows hierarchy; double-click or Cmd/Ctrl-click reaches nested content.
- Preview is temporary; Apply/Copy commits changes. Natural-language and layout actions apply directly with Undo.
- Source and target stay independent during picking.
- Distinct grid/list layouts remain intentional comparison context.
- Product illustrations scale with their image layers and are reused in review previews.
- Saved requests and applied document changes are separate kinds of state.

## Membership negotiation

1. Draw across product cards. Scope segments, interpretation alternatives with counts and the AI input appear immediately; the wavy-dot reading ink fills the enclosed gesture region while local alternatives are already usable. It remains until you hover, keyboard-focus, or click a pill, or add/remove an object, then fades into resolved object outlines. Before that interaction, show only the gesture/fill, without selecting object outlines.
2. Choose All screens with one click. Remove an accidentally touched example directly on the canvas. It loses its outline and stops seeding local inference; original provenance is retained internally.
3. Remove an included match, switch scope, and verify exclusions remain. Hover any included object for the blue minus cursor, or any other editable object for the same blue plus cursor. Click once to add, remove or restore; no Shift is required.
4. Click an interpretation row to continue directly to the existing editing inspector. No separate Use/Review confirmation is required. Contextual membership controls remain available; use Select (V) for ordinary selection/movement.
5. Correct membership directly on the canvas. There is no separate object list or bottom count.
6. Choose Match library, inspect the preview, apply, and Undo. Only the active negotiated targets and eligible descendants should change. Changing membership invalidates pending previews/plans.
7. Reopen Adjust interpretation, make a draft correction, and dismiss using X or Escape on the canvas. The previous confirmed reference must remain intact.
8. Remove every positive example: automatic candidates disappear, transformation is unavailable, and objects remain recoverable by clicking the excluded objects. Restore an example or explicitly add an object to continue.

Typing into the always-visible AI input does not send a request. Sending starts the on-canvas wavy-dot animation again and adds the request to the same user/assistant chat style as AI Actions. The chat count must match the displayed deduplicated AI-plus-local pills. Check Thinking, an actual reply (or an honest provider error), and Stop. Only Send invokes AI; scope and membership edits are local. Excluding a nested layer also keeps enclosing candidates out, protecting that layer from component-wide edits. In that case restore the explicit exclusion before selecting its enclosing component.
