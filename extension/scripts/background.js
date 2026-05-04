const BACKEND_URL = "http://localhost:5000/summarize";
const CACHE_LIMIT_MS = 60 * 1000;
const requestTimestamps = new Map();

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!isValidSummarizeMessage(request, sender)) {
    sendResponse({ success: false, error: "Invalid message payload." });
    return false;
  }

  handleSummarize(request.text)
    .then((summary) => sendResponse({ success: true, data: summary }))
    .catch((err) => {
      const message = err?.message === "Failed to fetch"
        ? "Cannot reach backend server. Start backend on http://localhost:5000 and try again."
        : err.message;
      sendResponse({ success: false, error: message });
    });

  return true;
});

function isValidSummarizeMessage(request, sender) {
  if (!request || request.action !== "summarize") return false;
  if (!sender || sender.id !== chrome.runtime.id) return false;
  if (typeof request.text !== "string") return false;
  return true;
}

async function handleSummarize(text) {
  const trimmed = text.trim();
  if (trimmed.length < 50) {
    throw new Error("Not enough content to summarize.");
  }

  const now = Date.now();
  const lastCall = requestTimestamps.get("local_backend");
  if (lastCall && now - lastCall < CACHE_LIMIT_MS) {
    throw new Error("Please wait before making another request.");
  }
  requestTimestamps.set("local_backend", now);

  const response = await fetch(BACKEND_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: trimmed })
  });

  const data = await safeJson(response);

  if (!response.ok) {
    throw new Error(data.error || "Failed to summarize page.");
  }
  if (!data.summary || typeof data.summary !== "string") {
    throw new Error("Invalid response from backend.");
  }

  return data.summary;
}

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}
