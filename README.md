# Smart Reference

**HCI research prototype exploring AI smart referencing.**

**Team:** [Chloe Zhu](https://www.linkedin.com/in/chloezhuqy/), [Hilary Chan](https://www.linkedin.com/in/hiu-lam-hilary-chan-2b9369205), [Jenny Lee](https://www.linkedin.com/in/yunjeongjennylee/)

Smart Reference explores how designers can point to objects, clarify what they mean, and act on that reference. It combines rough gestures, AI selection interpretations, selective style matching, and object-linked design conversations in a Figma-style workspace.

## Current prototype

The canvas contains six editable mobile shopping mockups and a separate **Studio Blue** design-system board. The screens use a minimal grayscale style with rectangular components and local product photography. Studio Blue uses a coordinated blue palette, Inter typography, rounded components, and more generous spacing. This makes style changes easy to inspect during a demo.

- **Select or gesture:** click objects or draw a rough circle with Smart Gesture. Local interpretations appear immediately. Change scope, hover an option to preview it, then click to start editing. The circle and wavy dots stay visible until you interact with an option. Quick or incomplete strokes still open the panel. Type and send a request for AI refinement; scope changes stay local.
- **Adjust the selection:** click objects to add or remove them using the blue +/− cursor, including objects accidentally caught by your gesture. Selected objects have playful blue outlines. Your changes survive scope changes. Click the object count for a simple checkbox list, search, and Reset. Dismissing a draft keeps your previous selection; transformations use exactly the objects you selected.
- **Take action:** the right sidebar puts AI Actions below the selection preview. Selecting an object leaves both action modes unselected. Choose Match library to enable all categories and the canvas preview. Review updates, choose categories, and apply. Pick source offers a compatible screen card or lets you choose one on the canvas; hover a suggestion to locate it.
- **Ask for a change:** submit a command such as “Make the buttons pill-shaped.” Validated edits become an unapplied plan. Keep the mappings you want, inspect exact changes, preview on the canvas, then Apply reviewed changes. Discard leaves the document unchanged; applied edits support Undo.
- **Compare:** select two layers, compare recorded properties, and resolve specific differences while keeping intentional layout differences.
- **Reference and discuss:** References → Active includes the current selection and saved open requests. Share through the canvas context menu, switch A/B perspectives, reply, or mark a request reviewed.

This is a working interaction prototype. The shopping screens are editable demo content. Applied edits stay in the current browser; collaboration shares references and conversations rather than co-editing the document. Library matching copies style values rather than creating live component bindings.

## Run locally

Use **Node.js 24.x**.

```sh
npm ci
cp .env.example .env
npm run dev
```

Open [localhost:3000](http://localhost:3000). This runs both the frontend and backend. The default demo uses manually controlled User A and User B in one browser.

To enable AI, configure `.env`:

```dotenv
AI_ENABLED=true
OPENAI_API_KEY=your-private-key
OPENAI_MODEL=gpt-4.1-mini
```

Restart after changing `.env`. Keep the API key server-side. Manual selection, style matching, property editing, and local sharing also work without AI.

Use `npm run dev` for the complete app. `npm run dev:standalone` runs only the frontend.

## A short demo

1. Use **Smart Gesture (G)** across two Home examples. Change scope, hover local interpretations to preview their targets, and confirm the intended selection. Typing and sending a clarification requests AI interpretation.
2. Select the four Home card roots. Choose **Match library**, select the categories, review before/after values, toggle Preview changes, and Apply. Undo to show the original rectangular, grayscale styling. Hover Studio Blue to visit the library temporarily.
3. Choose **Pick source** and a compatible card from Search. Review its styles using the same categories, preview, and change list, then copy the properties you want.
4. Select a card and ask **“Make the buttons pill-shaped.”** Inspect the proposed plan, toggle Preview on canvas, and Apply reviewed changes. Undo restores the original in one batch.
5. Share a reference from the canvas menu. Switch to User B using the right-sidebar profile control, open the saved request in References, and reply or mark it reviewed.

Use **References → Reset demo** to restore the authored screens and clear local demo references and edits. Research records are retained.

See the [demo guide](docs/DEMO.md) for suggested examples and the expected visual changes.

## Controls

| Action | Control |
| --- | --- |
| Select / add to selection | V, click / Shift-click |
| Reach nested layers | Double-click, Cmd/Ctrl-click, or expand Layers |
| Select child / parent layers | Enter / Shift-Enter |
| Smart Gesture | G; Shift adds another region |
| Pan | H, Space-drag, or middle drag |
| Zoom / fit | Cmd/Ctrl-scroll / right-sidebar zoom control |
| Undo / redo | Cmd/Ctrl-Z / Cmd/Ctrl-Shift-Z |
| Clear selection | Escape |

## Collaboration and deployment

- **Demo:** default mode (`?mode=demo`). One person switches between A/B; data is stored in that browser.
- **Real-time:** `?mode=realtime` on the Node server. Create a room in References and open its invitation in another browser/profile. HTTP commands and SSE synchronize references, replies, presence, and review status.
- **Vercel:** frontend plus the serverless AI endpoint; supports the local A/B demo. See [Vercel setup](docs/VERCEL.md).
- **Persistent Node hosting:** supports real-time rooms and durable room storage. See [deployment](docs/DEPLOYMENT.md).

## Development

```sh
npm run lint                 # TypeScript
npm test                     # Unit and integration tests; AI responses are mocked
npm run build                # Production frontend
npm run verify:vercel        # Serverless adapter smoke test
npm run verify:production    # Full Node deployment smoke test
```

The app uses React, TypeScript, Vite, Tailwind/CSS, Lucide icons, Express, and server-side OpenAI Responses. The mock document lives in `src/data.ts`; authoritative style sources live in `src/designSystem.ts`.

## Reference and AI architecture

Gesture geometry and authored role/component metadata produce immediate local candidates (`localReference.ts`). All included objects use solid blue outlines; excluded objects look unselected. The inspector and canvas derive these states from the same reference membership model. Local alternatives and deterministic source ranking require no model call.

Explicit interpretation and editing requests use the existing server-side Responses endpoint, validation, caching and coalescing. AI command plans are frozen against a document snapshot (`editReview.ts`); stale plans and conflicting enabled mappings are rejected. Users can accept individual compiled mappings and inspect exact original/proposed values. Applying uses the existing validated batch commit and one-step history; an internal postcondition check compares the resulting object state with the expected patch result.

The model still receives authored metadata, with full document context for editing. This is bounded planning, not an autonomous observe/replan agent or visual verification. Roles are authored, and only the supplied commerce document is supported. Undo history is session-local. Browser visual verification and fresh live-model quality evaluation remain necessary before exhibition.

## Documentation

- [Documentation index](docs/README.md) — current guides, retained research material, and cleanup decisions.
- [Canvas design](docs/demo-visual-design.md) — visual direction, assets, and the library-matching demo.
- [Technical guide](docs/TECHNICAL.md) — architecture, AI triggers, editing contracts, and persistence.
- [AI reliability](docs/AI_RELIABILITY.md) — limits, caching, errors, and deployment checks.
- [Research protocol](docs/research/USER_STUDY_PROTOCOL.md) — retained facilitator material; its guided-study launcher is not exposed in the current simplified UI.

Automated tests verify behavior and validation, not AI recommendation quality or research outcomes. Historical live-call evidence is kept separately in the documentation index.
