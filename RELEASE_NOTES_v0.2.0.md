# FigureFirst Physics v0.2.0

First public prototype release.

## What it demonstrates

FigureFirst Physics produces a coordinated assessment package from one approved problem specification: a diagram, LMS question, answer choices, instructor solution, verification report, and downloadable classroom bundle.

## Release highlights

- Up to 25 questions per generated exam
- Four introductory mechanics templates
- Deterministic demo mode with no API key
- Optional GPT-5.6 generation through the OpenAI Responses API
- Structured Outputs plus independent deterministic recomputation
- Export blocked if any question fails verification
- Brightspace-oriented CSV and synchronized HTML figure/key files
- Dependency-free Node.js 20+ runtime
- Automated release tests and GitHub Actions

## Verification completed

- 100 deterministic variants checked
- Wrong answer keys rejected
- Unsupported friction parameters rejected for the current diagram template
- Missing synchronized figures rejected
- 25-question CSV and ZIP construction checked
- HTTP server, demo generation, batch generation, and export exercised locally

## Known limitations

This is a functional vertical slice, not a production assessment platform. It supports four mechanics templates, uses schematic diagrams, and requires instructor review. Brightspace import behavior can vary by institutional configuration and should be tested before student use.
