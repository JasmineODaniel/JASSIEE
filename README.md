# AI Page Summarizer Chrome Extension (Manifest V3)

A local, installable Chrome Extension that extracts readable text from the active tab, sends it to an AI backend, and returns a structured summary in the popup.

## Features
- Manifest V3 extension architecture
- Popup UI with:
  - Page title
  - `Summarize Page` button
  - Loading state with spinner
  - Summary output area
  - Clear/reset button
  - Copy summary button
- Content extraction from current page (`article`, `main`, and fallback to page body)
- Optional in-page highlighting of key summary phrases
- Summary caching per URL via `chrome.storage.local`
- Background service worker for secure message handling and backend calls
- Local backend proxy to AI provider (no API key in extension code)

## Project Structure
```txt
ai-summarizer/
  extension/
    manifest.json
    popup/
      popup.html
      popup.css
      popup.js
    scripts/
      background.js
      content.js
  backend/
    index.js
    package.json
```

## Setup Instructions

### 1) Backend setup
1. Open terminal in `ai-summarizer/backend`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` file in `ai-summarizer/backend`:
   ```env
   ANTHROPIC_API_KEY=your_real_api_key_here
   PORT=5000
   ```
4. Start backend:
   ```bash
   node index.js
   ```
5. Confirm it logs:
   `Backend running on http://localhost:5000`

### 2) Chrome extension setup (local install)
1. Open Chrome and go to `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select folder: `ai-summarizer/extension`
5. Pin the extension (optional) and open any article page
6. Click extension icon, then click `Summarize Page`

## Architecture Explanation

### Request/response flow
1. User clicks `Summarize Page` in popup.
2. Popup (`popup.js`) asks content script for cleaned page text.
3. Popup sends `summarize` message to background service worker.
4. Background (`background.js`):
   - validates message and payload
   - applies basic rate limiting
   - POSTs to local backend `http://localhost:5000/summarize`
5. Backend (`backend/index.js`) calls Anthropic API with server-side key.
6. Backend returns `{ summary }`.
7. Popup renders formatted result and caches by URL in `chrome.storage.local`.

### Why this architecture
- Keeps API secrets out of browser extension code.
- Centralizes AI request control and error handling.
- Uses MV3-compliant background worker for secure orchestration.

## AI Integration Explanation
- AI provider: Anthropic Messages API (`/v1/messages`)
- Model: `claude-haiku-4-5-20251001`
- Prompt format enforces:
  - `SUMMARY` bullets
  - `KEY INSIGHTS`
  - `READING TIME`
- Input constraints:
  - minimum content threshold
  - max character bound to reduce token/cost risks

## Security Decisions
- No API key in popup/content/background scripts.
- API key stored only in backend environment variable (`ANTHROPIC_API_KEY`).
- Extension only has minimal required permissions:
  - `activeTab`
  - `storage`
  - host permission for local backend only (`http://localhost:5000/*`)
- Background validates message shape and sender.
- Popup sanitizes rendered output before inserting into DOM.
- Backend validates input length and type before AI calls.
- Backend returns controlled error messages and avoids exposing secrets.

## Trade-offs
- Local backend requirement adds one setup step, but is safer than direct extension-to-AI calls.
- Heuristic extraction is fast and simple, but can miss ideal article sections on some sites.
- Caching improves speed/cost, but may show stale summaries until cleared.
- Basic rate limiting prevents hammering but is coarse-grained.
- Highlighting uses string matching and may not always align perfectly with semantic sections.

## Notes for Submission
- This is a local extension and not intended for Chrome Web Store upload.
- Include a short demo video (2–5 min) showing:
  1. Backend running
  2. Extension loading
  3. Summarization on real article pages
  4. Cache reuse and clear/reset behavior

## Optional Improvements
- Integrate Mozilla Readability for stronger main-content extraction
- Add user settings (summary length, bullet count)
- Add per-domain throttling and better retry logic
- Add tests for backend request validation

