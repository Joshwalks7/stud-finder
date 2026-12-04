---
name: backend-api
description: Build or modify this project's Express and TypeScript backend, including Cognito authorization, Rebrickable proxy routes, DynamoDB access, Gemini integration, and deployment-safe configuration.
---

# Backend API Skill

Use this skill for backend changes in Stud Finder. This includes Express
routes, authentication middleware, Rebrickable requests, DynamoDB operations,
Gemini requests, API validation, and backend deployment configuration.

## Before changing code

Read the relevant project context first:

1. Root `Agents.md` for mentoring and safety requirements.
2. `documentation/README.md` and any documentation related to the feature.
3. The current route and service files involved in the request.
4. The relevant agent instructions in `agents/backend.md`.

Do not ask for or print secret values. Never commit API keys, AWS credentials,
Cognito tokens, or session tokens.

## Project backend boundaries

- The backend is Express and TypeScript in `server/`.
- The frontend must call the backend rather than calling Rebrickable,
  DynamoDB, or Gemini directly.
- Rebrickable requests use the server-side `REBRICKABLE_API_KEY`.
- Gemini requests use the server-side `GEMINI_API_KEY`.
- Cognito access tokens are verified by `server/auth.ts`.
- The authenticated user ID comes from the verified Cognito `sub`, never from a
  request body or query parameter.
- Collection, wishlist, and buildability-cache data must remain isolated by
  authenticated user ID.
- DynamoDB access belongs in `server/dynamoDb.ts` or a focused backend service,
  not directly inside frontend code.

## Route requirements

For a new or modified route:

- Validate path parameters, query values, and request bodies at the boundary.
- Use `requireAuth` for user-owned data or actions.
- Get the user ID with `getAuthenticatedUserId(response)` after authentication.
- Return an appropriate HTTP status and a small JSON error message.
- Do not expose provider credentials or raw secret configuration in responses.
- Catch expected external-service failures and log only useful, non-secret
  diagnostic information.
- Preserve the existing route behavior unless the user approves a breaking
  change.

## External service guidance

- Treat Rebrickable and Gemini as asynchronous external dependencies.
- Use `await` for network requests and explain the Promise flow when teaching.
- Keep pagination and response-shape assumptions explicit.
- Do not assume an API response is trustworthy enough to skip validation.
- For Gemini, distinguish ordinary model failures, quota errors, and optional
  web-search failures so the frontend can show a useful message.
- Do not enable expensive or quota-consuming tools unless the request needs
  them.

## DynamoDB guidance

- Reuse the existing `DynamoDBDocumentClient` and command patterns.
- Keep table names configurable through environment variables where the project
  already uses that pattern.
- Use stable, documented key shapes.
- Preserve user ownership in every read, write, update, and delete operation.
- Update relevant documentation when a table, key, or data contract changes.

## Implementation and teaching workflow

- Make one focused backend change at a time.
- Before editing, explain the purpose of the change.
- Prefer a small function or route change over a large rewrite.
- After editing, explain how the request travels through the backend.
- Identify every changed file.
- Run `npm run lint` and `npx tsc -b --pretty false` after backend changes.
- Use `npm run build` when the change affects deployment or the complete app.
- Record meaningful architecture decisions, debugging findings, and handoff
  steps in `documentation/`.
- Ask a short optional teaching question after the change.
