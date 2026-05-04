# JASSIE AI Summarizer Chrome Extension (Manifest V3)

Local Chrome extension that extracts article text, summarizes it with AI, and shows a structured result in a popup.

## Project Structure
```txt
ai-summarizer/
  backend/
    index.js
    package.json
    package-lock.json
  extension/
    icons/
    popup/
      popup.css
      popup.html
      popup.js
    scripts/
      vendor/
        Readability.js
      background.js
      content.js
    manifest.json
  .gitignore
  LICENSE
  README.md
```

## Setup Instructions
1. Go to `ai-summarizer/backend`.
2. Run `npm install`.
3. Create `backend/.env`:
```env
GROQ_API_KEY=your_real_api_key_here
PORT=5000
```
4. Start backend: `node index.js`
5. In Chrome, open `chrome://extensions`, enable Developer mode, click Load unpacked, and select `ai-summarizer/extension`.

## Architecture Explanation
- Popup (`popup/popup.js`) gets current tab text.
- Content script (`scripts/content.js`) extracts readable content using Mozilla Readability first, then selector fallback.
- Background service worker (`scripts/background.js`) validates message and calls local backend.
- Backend (`backend/index.js`) calls Groq and returns summary.
- Popup renders output and caches by URL with `chrome.storage.local`.

## AI Integration Explanation
- Provider: Groq Chat Completions API (`/openai/v1/chat/completions`)
- Model: `llama-3.1-8b-instant`
- Prompt uses a fixed structured format for consistent outputs.

## Security Decisions
- API key is only in backend `.env` (`GROQ_API_KEY`).
- No secrets in extension popup/content/background code.
- Minimal extension permissions: `activeTab`, `storage`, `scripting`, localhost host permission.
- Message payload validation in background.
- Input size/type validation in backend.
- Output rendering is sanitized in popup.

## Trade-offs
- Local backend adds setup but keeps keys secure.
- Readability improves extraction quality, but dynamic pages can still vary.
- Caching lowers repeated API cost but can return stale summary until cleared.
