# Technical guide

Current implementation: December 3, 2026. Start with the [README](../README.md) for setup and the [demo guide](DEMO.md) for a walkthrough.

## Document and rendering

`src/data.ts` builds six commerce screens with stable IDs, semantic roles, components, parent relationships, and world-coordinate bounds. `src/designSystem.ts` builds the separate Studio Blue library, including the actual source styles consumed by matching. Library samples are read-only.

The commerce baseline uses grayscale surfaces, Arial typography and rectangular components; Studio Blue supplies cobalt colors, Inter type and rounded components. `ProductIllustration.tsx` renders local product photography as SVG image elements in canvas and review previews. Grid/list geometry and product content remain different after matching.

`Canvas.tsx` renders the document and selection overlays; `workspace.ts` handles camera transforms. Fit shows the commerce screens, with the library below them. CanvasFrameLabels renders fixed-size editor labels for all frames, independent of artwork zoom. Clicking a label or empty frame background selects the frame and shows bounds/fill/contents in FrameInspector; Enter enters its child layers. Frame inspection remains local, with frame IDs excluded from the collaboration presence contract. Frames keep their authored bounds rather than offering unsupported resize handles. Nested selection uses hierarchy-aware click, deep-select, box, and keyboard operations in `selectionInteraction.ts` and `toolInteraction.ts`.

## Selection and AI Actions

The right sidebar is persistent and initially 320px wide. Its order is selection heading/preview → AI Actions → native properties → history. Container queries adapt the AI card to the panel's actual width.

`SelectionAIActions.tsx` owns the selection action flow:

- **Match library:** deterministically derives recorded style differences from the in-file library. Colors, Text, Corners, Shadow, and Spacing chips select what to apply. Counts represent changed properties. Review values and optionally preview before Apply.
- **Pick source:** keeps target IDs fixed while choosing a compatible source on the canvas, in Layers, or from the dropdown. Copy changes only selected categories.
- **Layout:** sibling-root alignment and distribution apply directly. Uneven collinear gaps can produce an inline measured-spacing suggestion. Parent overflow checks and descendant movement are handled by the editing engine.
- **Ask AI:** submits an explicit instruction and compiles the validated result into an unapplied `EditPlanReview`. Users enable mappings, inspect exact differences, preview, then explicitly apply or discard. `editReview.ts` rejects stale snapshots and conflicting enabled mappings; commit retains one-batch Undo and checks the expected patch result. This verifies object-state consistency, not rendered appearance or design quality. Corner-radius commands include pill-shaped buttons.

`selectionAIActions.ts` computes category-scoped changes, checks stale before-values, and measures uneven gaps. Matching copies values; it does not bind instances to a live library. Single-selection layout buttons are omitted. Detailed change lists expand on demand.

## Fast gesture handling

`gestureSamples.ts` retains raw/coalesced samples for both fresh gestures and presses that start over existing members. At release, a member press can still become a gesture even if React received no pointermove. Tiny loops use travel plus enclosed area, while ordinary Select keeps its existing drag threshold. Starting a reference gesture freezes any hover-camera transition so the sampled world coordinates remain stable. Smart Gesture uses 28 screen pixels of hit tolerance and always opens Adjust interpretation on a completed primary press/stroke, including empty or undersampled regions. Empty references remain non-actionable and can be corrected by adding objects; no distant object is fabricated as a fallback. True membership taps still toggle objects. If a browser supplies no motion samples at all, the lost geometry cannot be reconstructed.

## Reference membership

`InferredReference.membership` stores original gesture-root `touchedIds`, retained `excludedIds`, and explicit `includedIds`. Original touched IDs are provenance, not immutable membership. `activeExampleIds()` derives positive examples by removing excluded objects and evidence inside an excluded layer. `referenceMembership.ts` remains the shared resolver for canvas outlines, counts and final targets.

`ReferenceInterpretationPanel.tsx` restores visible scope segments, interpretation alternatives with resolved counts and the AI composer. `ReferenceAIChat.tsx` shares AI Actions message-bubble styles and shows request/reply history, actual loading state and Stop; the old Previous request label is removed. Responses report the refined object count and applied conditions, or a focused scope, ambiguity, or provider message. A refinement appears alongside the existing local options and becomes the active draft for follow-ups. Scope, document, and membership changes invalidate obsolete requests. Clicking an interpretation commits the negotiated IDs directly to the existing editing workflow; there is no separate Use step. Counts appear on interpretation options; membership corrections happen directly on the canvas. `membershipCursor.ts` supplies the same blue minus/plus cursors for all included/non-included editable objects, including original examples, without floating buttons or explanatory popovers. Cursor hints are enabled only when membership clicks are active; ordinary Select, pan and source-picking behavior remain available. Focused canvas members support Enter/Delete; ordinary Select mode retains selection/movement, while Smart Gesture supports membership clicks and new strokes. During negotiation, suggested and unsuggested objects both toggle with a single click; Shift is not required. Cursor and click targeting share the hierarchy-aware membership resolver. Membership clicks match the active interpretation by layer type, so titles, ratings, and prices can all be toggled in a text selection. Clicking a container redirects to a matching child only when there is exactly one. Excluding a child still blocks edits to an enclosing selection. Reasons appear contextually and derive from authored metadata or a neutral current-interpretation explanation.

Scope changes and membership corrections never request a model. Only explicit AI submission invokes the existing request hook. Evidence corrections use `rebaseMembershipInterpretation()` and the same local candidate generator: retain the local interpretation kind when possible, otherwise use its first available local alternative. An obsolete model result is not retained after evidence changes. Removing every positive example clears automatic candidates; manual additions can still form an explicit reference, and excluded examples remain recoverable. Reset clears overrides and restores original evidence. Draft dismissal preserves the previously confirmed selection.

Interpretation confirmation freezes exactly the resolved nonempty target IDs. Corrections to an already active reference synchronously update those IDs through `App.tsx`'s selection update path, which clears previews and invalidates edit plans. Empty membership is retained for restoration but never exposed as a transformation target. Existing edit proposals snapshot their targets and document state; preview, validated commit, stale-plan protection and undo are unchanged. Deletion/unavailable IDs are omitted safely. Drafts are not persisted across reload; sharing exports frozen IDs rather than an editable cross-user query.

`ReferenceMembershipOutlines.tsx` retains hand-drawn object outlines during interpretation: the same solid blue treatment for every included object, with no persistent outline for exclusions. The original wavy-dot reading ink fills the resolved gesture region, closing unfinished circles for the fill without modifying the original pointer samples. It starts after a gesture and on explicit AI submission, including cached replies, and stays visible until a scope/interpretation pill is hovered, focused, or clicked or a canvas membership correction is made (or refinement is stopped/dismissed). Local candidates remain immediately interactive; there is no timeout, artificial inference delay, or automatic model call. During the initial reading view, only the gesture/fill is shown: object selection outlines and hover rings are withheld until pill interaction or a canvas membership correction. Original ink is reused only when its gesture evidence matches; selection-based references animate their actual example bounds. Reduced motion disables the sweep. The original freehand boundary/fill fades on pill interaction or a canvas membership correction, while the original gesture paths remain in memory. Committed membership uses still outlines; reduced motion and panning pauses remain supported. Membership editing stays undimmed. Hovering or keyboard-focusing an interpretation restores the original spotlight dimming and camera preview, using negotiated targets so excluded objects are not lit. Membership corrections update outlines and counts immediately without textual confirmation notes.

## Level 3 intent refinement

`requestReferenceIntent.ts` parses complete supported instructions locally. Requests with unparsed clauses use the existing semantic endpoint with its `reference-intent` task and shared transport cache, rate limits, and cancellation. `server/referenceIntent.ts` builds a scoped metadata snapshot, validates the structured response, and rejects invented or out-of-scope IDs. The model sees the original and active examples, negotiated targets, manual overrides, and the previous successful instruction and candidate pool. It receives authored hierarchy, text, geometry, and recorded appearance properties. There is no model call for gestures, scope changes, or membership corrections.

`referenceIntent.ts` evaluates a small plan against the document. Counts and ordering happen after scope, measurable conditions, and exclusions are checked. Follow-ups narrow the active selection, change its granularity, or revise a count using the earlier candidate pool. If manual inclusions conflict with a constraint, the user can resolve them on the canvas. Explicit exclusions stay in place; restore them through the existing membership interaction. The AI option uses exact resolved IDs with the existing provisional preview, single-click acceptance, and transformation handoff.

Deterministic coverage includes counts, reading order, alternating matches, a nearby object below the example, prices, fills, corner radius, font weight, and comparisons to recorded example sizes or styles. Semantic matching is limited by the supplied metadata and can be incomplete. Interaction states, animations, and external information are unavailable. Mixed or unclear requests can return a clarification instead of a partial match.

Run the repeatable offline benchmark with `node --import tsx --test src/referenceIntent.test.ts`. To sample the configured provider, run `node --env-file=.env --import tsx scripts/benchmark-reference-intent.ts`. Both use the authored ecommerce fixture; the live run reports exact IDs, expected behavior, endpoint calls, upstream calls, and latency.

## Editing contracts and persistence

`editing.ts` defines allowlisted patches, canonical selection roots, semantic descendants, library/source mapping, and geometry operations. Content, labels, IDs, roles, hierarchy, screens, and library objects are protected from editing commands.

`useDocument.ts` keeps committed nodes separate from temporary preview patches. Apply creates one undo entry per batch; completed drags also create one entry. Undo/redo history is session-local. Edited properties persist under `sr-document-v2` in local storage. Existing saved patches can override a newly authored baseline; Reset demo deliberately restores the latest dataset.

The model's allowlisted plans in `actionIntent.ts` support layout, library, source styles, typography, color, and corner-radius appearance edits. Server and client validate plans independently. Source/target checks prevent unrelated objects from being changed. Numeric limits and parent-bound checks remain authoritative.

## AI endpoint and triggers

The selection panel uses `localReference.ts` for immediate deterministic alternatives and existing selection outlines for candidate previews. Source candidates are ranked locally. All model tasks use same-origin `POST /api/semantic/interpret`. `server/semantic.ts` dispatches interpretation, editing, design-system relevance, comparison analysis, design-change suggestions, and review-focus tasks. `server/documentContext.ts` reconstructs current editable properties while retaining authoritative IDs, content, and hierarchy.

| Surface | Request behavior |
| --- | --- |
| Smart Gesture / Adjust interpretation | Gesture completion, scope changes and membership corrections use local candidates. Unsent text is preserved. Only Send can request a model. Clicking an interpretation applies its negotiated selection directly |
| Selection Match library / Pick source | Deterministic; no model request |
| Selection Ask AI | Explicit command submission; review/select compiled mappings, preview, then apply with Undo |
| Comparison recommendations | Analysis requests when comparison context is opened; labeled rule-based fallback on failure |
| Comparison library/design-change assistance | Explicitly opened/requested assistance can initiate a model request; property decisions remain explicit |
| Recipient review focus | Explicit request to interpret the reference note |

`aiClient.ts` handles browser caching, coalescing, context validation, cancellation, and safe errors. Obsolete requests cannot apply to a changed selection/document. `server/openaiTransport.ts` provides structured-output requests, bounded retries/queue, rate limits, caching, and safe diagnostics. See [AI reliability](AI_RELIABILITY.md) for operational details.

Local AI requires `AI_ENABLED=true` and `OPENAI_API_KEY`; `.env.example` documents configuration. Vite-only serving has no private endpoint. The Vercel adapter reuses the same task dispatcher; its access/origin policy differs from the loopback Node development route.

## References, comparison, and collaboration

References → Active shows the current local selection as a transient entry alongside saved open references. Clicking that entry locates its layers; changing or clearing the selection updates/removes it. It creates no shared record, notification, or archive entry. Sharing stays in the canvas composer.

Saved references freeze target IDs, scope, intent, note, and optional comparison data. Compare supports local Object A/B or collaborator-owned selections, recorded differences, direction/swap, selective transfer, and temporary preview before Apply. Proposed-change Accept/Dismiss decisions are discussion metadata; they do not apply canvas edits.

- `useDemoCollaboration.ts`: manual A/B adapter, browser-local references and per-perspective cameras/selections; no simulated automatic replies.
- `useCollaboration.ts`, `server/app.ts`: authenticated HTTP commands and SSE snapshots, selection/cursor presence, reference activity, and notifications.
- `server/store.ts`: atomic JSON room snapshots under `ROOM_DATA_DIR` (default `.data`). Exactly two participant slots; tokens are hashed on the server. Use one Node process for this file-backed store.
- `referenceAttention.ts`, `mentions.ts`: targeted unread notifications, View/Later, invitations, and dismissal state.
- `comparisonSides.ts`, `comparisonResolution.ts`, `designChanges.ts`: frozen ownership, editable differences, category transfers, and grounded proposals.

Viewport and applied document edits remain local. Real-time sharing synchronizes reference conversations, not the editable document. Reviewed/manual-archived references retain history; pins and Active status follow existing review/archive rules.

## Research code

`study.ts`, `useStudy.ts`, and `StudyPanel.tsx` retain guided-study definitions, completion detection, timing, interaction records, reset, and export. `research.ts` retains older editing tasks; `legacyResearch.ts` retains earlier collaboration contracts. These modules and tests remain useful, but the current simplified workspace does not render their study/task launcher. Do not direct demo viewers to a nonexistent top-bar toggle.

The retained [study protocol](research/USER_STUDY_PROTOCOL.md) is facilitator material, not a claim that the study UI is currently exposed. Stable layer IDs/roles keep target sets compatible. Changes to visual baselines should be recorded when collecting new research data.

## Verification and limits

Run TypeScript, unit/integration tests, the frontend build, and the appropriate deployment smoke test from the README. AI tests inject provider fixtures and do not spend live-model credits. Historical real-call evidence is separate from current verification.

This is a research prototype: no full Figma import, live component binding, synchronized document editing, production account/recovery system, or measured AI-quality claim. Deployment details are in [Vercel](VERCEL.md) and [Node hosting](DEPLOYMENT.md).

Chat Send buttons share blue enabled and gray disabled states; empty or whitespace-only requests cannot be sent. Stop controls remain separate.
