# Devpost submission draft

## Project name

FigureFirst Physics

## Tagline

A verified AI workflow for creating visual, concept-centered physics assessments.

## Category

Education

## Inspiration

Physics instructors need assessments that test reasoning rather than prompt imitation. Producing a coherent visual exam is unusually labor-intensive because every diagram, numerical value, answer choice, unit, solution, and LMS record must agree. General-purpose AI can draft these pieces, but the instructor still has to catch misleading geometry, impossible parameters, and inconsistent keys.

## What it does

FigureFirst Physics turns an instructor’s learning objective into a synchronized assessment package: a student Figure Sheet, an LMS-ready multiple-choice item, a worked Instructor Key, and a transparent verification report. The app independently recalculates the physics and blocks release when the key, diagram, units, or distractors do not agree. A “seed defect” control makes this quality-assurance loop visible during the demo.

## How we built it

The prototype is a dependency-free Node.js web application. GPT-5.6 is called through the OpenAI Responses API with Structured Outputs, limiting generation to a schema that the visual renderer and deterministic verifier understand. Codex was used for the end-to-end product build: architecture, interface, SVG renderers, physics checks, server integration, tests, and documentation. The application also includes a deterministic demo mode so judges can explore the complete product experience without an API key.

## Challenges

The central challenge was separating creative generation from scientific authority. The model proposes a constrained problem specification, but code—not the language model—recomputes the numerical result, checks answer uniqueness, confirms units, and ensures that every output is rendered from the same approved data object.

## Accomplishments

- One-click generation of a coordinated four-part assessment package.
- Four working mechanics templates.
- SVG figures generated from the same parameters used by the solver.
- Six visible release checks and a seeded-defect demonstration.
- GPT-5.6 Structured Outputs integration plus a no-key demo mode.
- Automated release tests across 100 deterministic variants and negative verification cases.

## What we learned

AI-assisted assessment becomes more trustworthy when the generated artifact is treated as a specification to be tested, not as a finished answer to be accepted. Constraining the generative space also makes high-quality diagram-led assessment practical for instructors with limited production time.

## What’s next

Add optics, circuits, fluids, and rotational motion; export Brightspace QTI packages and polished PDF Figure Sheets; add accessibility descriptions; support instructor-authored templates; and collect structured evidence about time savings and error detection in real course development.

## Required links before submission

- Demo video: `[PUBLIC YOUTUBE URL]`
- Repository: https://github.com/znamenski/figurefirst-physics
- Live demo: `[OPTIONAL DEPLOYMENT URL]`
- Codex `/feedback` Session ID: `[SESSION ID]`
