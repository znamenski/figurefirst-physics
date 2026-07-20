# FigureFirst Physics

FigureFirst Physics is an instructor-facing prototype that turns a learning objective into a **verified, diagram-led mechanics assessment package**. Version 0.2.0 generates up to 25 questions and exports synchronized materials for classroom use:

1. a student Figure Sheet;
2. multiple-choice question records for Brightspace import;
3. a worked Instructor Key;
4. a transparent verification report;
5. one downloadable ZIP containing the coordinated outputs and import notes.

The app runs immediately in deterministic demo mode. With an `OPENAI_API_KEY`, it can use the OpenAI Responses API with GPT-5.6 and Structured Outputs to create constrained problem specifications. Deterministic server code then recalculates every answer, checks uniqueness and units, enforces template constraints, and **blocks export when any item fails verification**.

## Requirements

- Node.js 20 or newer
- No npm dependencies and no build step
- An OpenAI API key only for GPT-5.6 mode

## Run locally

```bash
git clone https://github.com/znamenski/figurefirst-physics.git
cd figurefirst-physics
npm start
```

Open <http://localhost:4173>.

To run from a downloaded source ZIP, extract it, open a terminal in the extracted `figurefirst-physics` folder, and run `npm start`.

## Optional GPT-5.6 mode

```bash
cp .env.example .env
# Add OPENAI_API_KEY to .env
npm start
```

The default API model is `gpt-5.6`, which routes to GPT-5.6 Sol. Change `OPENAI_MODEL` in `.env` when another compatible model is preferred.

## Demo flow

1. Keep **Demo mode** selected.
2. Choose a mechanics topic and edit the learning objective.
3. Select **Generate 25-question exam**.
4. Review the Figure Sheet, LMS item, Instructor Key, and Verification tabs.
5. Select **Seed a defect** to demonstrate that the audit catches a diagram-answer inconsistency.
6. Select **Download Brightspace bundle (.zip)**.
7. Extract the ZIP and review `Brightspace_Questions.csv`, `Student_Figure_Sheet.html`, `Instructor_Key.html`, and `README_IMPORT.txt`.

## Verification and tests

```bash
npm test
```

The release tests cover 100 deterministic question variants, wrong-answer-key rejection, unsupported-template-parameter rejection, synchronized figure counts, Brightspace CSV construction, and ZIP signatures. The server also reruns verification before every export.

## Current scope

The vertical slice supports four mechanics templates:

- constant velocity from a position-time graph;
- Newton's second law with negligible friction;
- horizontal launch;
- perfectly inelastic collision.

Diagrams are schematic and are generated from the same approved parameter object used for questions and keys. The prototype has not yet been validated against every institutional Brightspace configuration, so instructors should import into a test Question Library and review the result before student use.

## How Codex and GPT-5.6 are used

- Codex assisted with the architecture, interface, renderer, verifier, tests, and documentation.
- GPT-5.6 can generate a constrained physics-problem specification through the Responses API.
- Model output is never treated as final authority: deterministic code independently checks it before release.

## Privacy and security

The API key remains server-side. Never commit `.env`. The application sends the instructor-entered assessment constraints to OpenAI only when API mode is selected. See [SECURITY.md](SECURITY.md).

## Citation

Citation metadata is provided in [`CITATION.cff`](CITATION.cff).

## License

MIT. See [LICENSE](LICENSE).
