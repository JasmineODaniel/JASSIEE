# JASSIE AI Summarizer Chrome Extension (Manifest V3)

Local Chrome extension that extracts article text, summarizes it with AI, and shows a structured result in a popup.

## Features
- Extracts readable content from the active webpage (Mozilla Readability + fallback selectors)
- Sends page content to an AI model through a secure local backend
- Displays structured summary output with key insights and reading-time format
- Shows loading and error states in the popup 
- Caches summaries per URL using `chrome.storage.local`
- Supports clearing cached summary and copying summary text
- Optionally highlights key phrases on the page after summarization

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
1. Open a terminal on your machine.
2. Change directory to the backend folder:
```bash
cd c:\Users\HP\Desktop\JASSIE\ai-summarizer\backend
```
3. Install backend dependencies:
```bash
npm install
```
4. Create a file named `.env` inside:
`c:\Users\HP\Desktop\JASSIE\ai-summarizer\backend`
with this content:
```env
GROQ_API_KEY=your_real_api_key_here
PORT=5000
```
5. Start the backend server:
```bash
node index.js
```
6. Confirm backend is running:
- Terminal should print: `Backend running on http://localhost:5000`
- Optional check in browser: `http://localhost:5000/health` should return `{"ok":true}`
7. Open Chrome and go to:
`chrome://extensions`
8. Enable **Developer mode** (top-right).
9. Click **Load unpacked**.
10. Select this exact folder:
`c:\Users\HP\Desktop\JASSIE\ai-summarizer\extension`
11. Open any article page, click the extension icon, then click **Summarize Page**.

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
