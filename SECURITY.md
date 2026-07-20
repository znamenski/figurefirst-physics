# Security Policy

## API keys

Store `OPENAI_API_KEY` only in a local `.env` file or a protected environment variable. The `.env` file is excluded by `.gitignore`. Never place an API key in browser code, screenshots, issues, or commits.

## Reporting a vulnerability

Do not post secrets or exploit details in a public issue. Contact the repository owner privately and include the affected version, reproduction steps, and potential impact.

## Data handling

Deterministic demo mode sends no data to OpenAI. API mode sends the instructor-entered assessment constraints to the OpenAI Responses API. Review OpenAI platform data controls and your institution's policy before using sensitive information. Do not enter student personal data.
