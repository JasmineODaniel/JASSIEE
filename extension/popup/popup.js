const summarizeBtn = document.getElementById('summarizeBtn');
const resetBtn = document.getElementById('resetBtn');
const copyBtn = document.getElementById('copyBtn');
const loading = document.getElementById('loading');
const output = document.getElementById('output');
const errorBox = document.getElementById('error');
const pageTitle = document.getElementById('page-title');

const CACHE_PREFIX = "summary_";
const WEEK = 7 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 30000;

function sanitize(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function show(state) {
  loading.classList.add('hidden');
  output.classList.add('hidden');
  errorBox.classList.add('hidden');

  if (state === "loading") loading.classList.remove('hidden');
  if (state === "output") output.classList.remove('hidden');
  if (state === "error") errorBox.classList.remove('hidden');
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  pageTitle.textContent = tab.title || "Unknown page";

  const key = CACHE_PREFIX + btoa(tab.url || '').slice(0, 50);
  const cache = await chrome.storage.local.get(key);

  const cachedData = cache[key];

  cleanupCache();

  if (cachedData && (Date.now() - cachedData.timestamp < WEEK)) {
    output.innerHTML = sanitize(cachedData.summary);
    show("output");

    summarizeBtn.classList.add('hidden');
    resetBtn.classList.remove('hidden');
    copyBtn.classList.remove('hidden');
  }
}

async function cleanupCache() {
  const all = await chrome.storage.local.get(null);
  const now = Date.now();

  for (const key in all) {
    if (key.startsWith(CACHE_PREFIX)) {
      if (now - all[key].timestamp > WEEK) {
        chrome.storage.local.remove(key);
      }
    }
  }
}

summarizeBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    errorBox.innerHTML = sanitize("Could not access active tab.");
    show("error");
    return;
  }

  show("loading");
  summarizeBtn.disabled = true;
  summarizeBtn.classList.add("is-busy");

  try {
    const extractResponse = await sendTabMessage(tab.id, { action: "getText" });
    const extractedText = extractResponse?.text?.trim();

    if (!extractedText || extractedText.length < 50) {
      throw new Error("Could not extract enough page content.");
    }

    const aiResponse = await withTimeout(
      sendRuntimeMessage({ action: "summarize", text: extractedText }),
      REQUEST_TIMEOUT_MS,
      "Summarization timed out. Check backend and try again."
    );

    if (!aiResponse?.success || !aiResponse?.data) {
      throw new Error(aiResponse?.error || "AI error occurred");
    }

    const summary = aiResponse.data;
    const key = CACHE_PREFIX + btoa(tab.url || '').slice(0, 50);

    await chrome.storage.local.set({
      [key]: { summary, timestamp: Date.now() }
    });

    output.innerHTML = sanitize(summary);
    show("output");
    summarizeBtn.classList.add('hidden');
    resetBtn.classList.remove('hidden');
    copyBtn.classList.remove('hidden');

    sendTabMessage(tab.id, { action: "highlight", text: summary }).catch(() => {});
  } catch (err) {
    errorBox.innerHTML = sanitize(err?.message || "Failed to summarize page.");
    show("error");
  } finally {
    summarizeBtn.disabled = false;
    summarizeBtn.classList.remove("is-busy");
  }
});

resetBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  const key = CACHE_PREFIX + btoa(tab.url || '').slice(0, 50);
  await chrome.storage.local.remove(key);

  location.reload();
});

copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(output.innerText);
  copyBtn.textContent = "copied";

  setTimeout(() => {
    copyBtn.textContent = "copy";
  }, 2000);
});

init();

function sendTabMessage(tabId, payload) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, payload, (response) => {
      if (chrome.runtime.lastError) {
        const message = chrome.runtime.lastError.message || "Tab messaging failed.";
        if (message.includes("Receiving end does not exist")) {
          injectAndRetry(tabId, payload).then(resolve).catch(reject);
          return;
        }
        reject(new Error(message));
        return;
      }
      resolve(response);
    });
  });
}

function injectAndRetry(tabId, payload) {
  return new Promise((resolve, reject) => {
    chrome.scripting.executeScript(
      {
        target: { tabId },
        files: ["scripts/vendor/Readability.js", "scripts/content.js"]
      },
      () => {
        if (chrome.runtime.lastError) {
          reject(new Error("Could not initialize page reader. Reload the tab and try again."));
          return;
        }

        chrome.tabs.sendMessage(tabId, payload, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message || "Could not communicate with page."));
            return;
          }
          resolve(response);
        });
      }
    );
  });
}

function sendRuntimeMessage(payload) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(payload, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

function withTimeout(promise, timeoutMs, timeoutMessage) {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
    promise
      .then((result) => {
        clearTimeout(timeoutId);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
}
