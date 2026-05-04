chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getText") {
    const text = extractReadableContent();
    sendResponse({ text });
  }

  if (request.action === "highlight") {
    highlightText(request.text);
  }

  return true;
});

function extractReadableContent() {
  const readabilityText = extractWithReadability();
  if (readabilityText.length > 200) {
    return cleanText(readabilityText).slice(0, 6000);
  }

  const selectors = [
    "article",
    "main",
    "[role='main']",
    ".post-content",
    ".article-content"
  ];

  let content = null;

  for (const selector of selectors) {
    const el = document.querySelector(selector);
    const text = el?.innerText || "";
    if (text.length > 200) {
      content = text;
      break;
    }
  }

  if (!content) {
    content = document.body?.innerText || "";
  }

  return cleanText(content).slice(0, 6000);
}

function extractWithReadability() {
  try {
    if (typeof Readability === "undefined") return "";
    const clonedDoc = document.cloneNode(true);
    const parsed = new Readability(clonedDoc).parse();
    return parsed?.textContent || "";
  } catch {
    return "";
  }
}

function cleanText(text) {
  return text
    .replace(/\s+/g, " ")
    .replace(/\n/g, " ")
    .trim();
}

function highlightText(summary) {
  if (!summary) return;

  const sentences = summary
    .split("-")
    .filter(s => s.trim().length > 5)
    .slice(0, 3);

  const bodyText = document.body.innerText;

  sentences.forEach(sentence => {
    const words = sentence.trim().split(" ").slice(0, 6).join(" ");

    if (!words) return;

    highlightInPage(words);
  });
}

function highlightInPage(text) {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );

  let node;

  while ((node = walker.nextNode())) {
    const value = node.nodeValue;

    if (value.toLowerCase().includes(text.toLowerCase())) {
      const span = document.createElement("mark");
      span.style.background = "yellow";
      span.style.color = "black";

      const matchIndex = value.toLowerCase().indexOf(text.toLowerCase());

      if (matchIndex === -1) continue;

      const before = document.createTextNode(value.slice(0, matchIndex));
      const match = document.createTextNode(value.slice(matchIndex, matchIndex + text.length));
      const after = document.createTextNode(value.slice(matchIndex + text.length));

      const parent = node.parentNode;

      span.appendChild(match);

      parent.replaceChild(after, node);
      parent.insertBefore(span, after);
      parent.insertBefore(before, span);
    }
  }
}
