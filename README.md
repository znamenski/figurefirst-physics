# FigureFirst Physics

FigureFirst Physics is an instructor-facing prototype that turns a learning objective into a verified, diagram-led mechanics assessment package. Version 0.2 can generate up to 25 questions and export a Brightspace-ready bundle:

1. a student Figure Sheet;
2. an LMS-ready multiple-choice item;
3. a worked Instructor Key;
4. a transparent verification report;
5. a Brightspace CSV, Student Figure Sheet, Instructor Key, and import instructions in one ZIP.

The app runs immediately in deterministic demo mode. If `OPENAI_API_KEY` is set, it uses the OpenAI Responses API with GPT-5.6 and Structured Outputs to create the problem specification. The browser then renders the diagram and independently verifies the physics, units, distractors, and cross-output agreement.

## Run

```bash
npm start
```

Open <http://localhost:4173>.

For GPT-5.6 mode:

```bash
cp .env.example .env
# Add OPENAI_API_KEY to .env, then:
npm start
```

No dependencies or build step are required. Node.js 20+ is sufficient.

## Demo flow

1. Keep **Demo mode** selected.
2. Choose a mechanics topic and edit the learning objective.
3. Select **Generate 25-question exam**.
4. Review the Figure Sheet, LMS item, Instructor Key, and Verification tabs.
5. Select **Seed a defect** to demonstrate that the audit catches a diagram–answer inconsistency.
6. Select **Download Brightspace bundle (.zip)**.
7. Extract the ZIP and import `Brightspace_Questions.csv` through **Quizzes → Question Library → Import → Upload a File**.

## How Codex and GPT-5.6 are used

- Codex was used to design and implement the end-to-end prototype, including the renderer, verifier, server, tests, and documentation.
- GPT-5.6 generates a constrained physics-problem specification through the Responses API.
- The model is not trusted as the final authority: deterministic code recalculates the solution and checks the specification before release.

## Current scope

The vertical slice supports four mechanics templates: constant velocity, Newton's second law, horizontal launch, and perfectly inelastic collision. The schema is deliberately constrained so that every generated item can be rendered and independently verified.

## Privacy and security

The API key remains server-side. Do not commit `.env`. The app sends only the instructor-entered assessment constraints to OpenAI.

## License

MIT
