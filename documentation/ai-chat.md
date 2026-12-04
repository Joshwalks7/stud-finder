# LEGO AI Chat

## Last updated

December 4, 2026

## Feature goal

Provide an authenticated LEGO-focused chat interface that can answer general
LEGO questions and, when supported by the Gemini API plan, use web search for
current topics such as rumors.

## Current architecture

```text
React ChatPage
    -> src/services/chatApi.ts
    -> POST /api/chat
    -> Cognito requireAuth middleware
    -> server/gemini.ts
    -> Gemini API
```

The Gemini API key is server-only. It is stored locally in `.env` as
`GEMINI_API_KEY` and must be added separately as an Elastic Beanstalk
environment property for deployment. It must never use a `VITE_` prefix or be
committed to the repository.

## Work completed

- Installed the official `@google/genai` package.
- Added `server/gemini.ts` with the reusable `askGemini` function.
- Added optional Google Search grounding through `useWebSearch`.
- Added authenticated `POST /api/chat` in `server/index.ts`.
- Added request validation and a 4,000-character message limit.
- Added `src/services/chatApi.ts` for authenticated frontend requests.
- Added `src/pages/ChatPage.tsx` and `ChatPage.css`.
- Added the `/chat` route and `LEGO Chat` navigation link.
- Added Markdown rendering with `react-markdown`.
- Added a unified chat panel with Enter-to-send and Shift+Enter for new lines.
- Added concise response instructions and a 400-token output limit.
- Changed the default model to `gemini-3.5-flash-lite` because it is intended
  for lower-latency, cost-sensitive tasks.
- Added a friendly message when web search is unavailable because of current
  API access or quota limitations.

## Current limitations

- Normal Gemini chat works with the current API setup.
- Google Search grounding currently produces quota/access errors for this
  project, so test normal chat with web search disabled.
- The chat does not yet include the user's collection or wishlist as context.
- Conversation history currently exists only in React state and is lost when
  the page is refreshed.
- Search citations are not yet extracted and displayed in the UI.
- The 400-token limit may occasionally cut off a response; increase it if
  responses are truncated too often.

## Next steps

1. Test concise normal chat responses with the server restarted after code or
   environment changes.
2. Decide whether to keep web search visible, disable it, or use an API plan
   that supports it.
3. Add collection and wishlist context only after the basic chat is stable.
4. Add citation handling if web search becomes available.
5. Improve the backend response for Gemini rate-limit errors and retry timing.
6. Add `GEMINI_API_KEY` to Elastic Beanstalk environment properties before
   deploying the chat feature.
7. Rebuild, deploy, and test the chat on the Beanstalk URL.

## Agent handoff notes

- Frontend Agent owns the chat page layout and interaction experience.
- Backend Agent owns the Gemini service and `/api/chat` route.
- Security Analyst should review prompt injection, user-data boundaries, API
  key handling, and rate limiting before public access.
- AWS Agent should review the Elastic Beanstalk environment variable and
  deployment configuration.
