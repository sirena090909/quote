// Free API for random quotes:
// Example response:
// { id: 24, quote: "...", author: "..." }
const API_URL = "https://dummyjson.com/quotes/random";

const FAV_KEY = "quote:favorites";
const THEME_KEY = "quote:theme";

const quoteTextEl = document.getElementById("quote-text");
const quoteAuthorEl = document.getElementById("quote-author");
const button = document.getElementById("btn");
const errorEl = document.getElementById("error");
const copyBtn = document.getElementById("copy-btn");
const favBtn = document.getElementById("fav-btn");
const shareBtn = document.getElementById("share-btn");
const speakBtn = document.getElementById("speak-btn");
const themeBtn = document.getElementById("theme-btn");
const favListEl = document.getElementById("fav-list");
const favEmptyEl = document.getElementById("fav-empty");
const favCountEl = document.getElementById("fav-count");
const toastEl = document.getElementById("toast");

let currentQuote = null; // { id, quote, author }
let favorites = readFavorites();
let toastTimer = null;

// ---------- helpers ----------

function readFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function writeFavorites() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  } catch (e) {
    console.error(e);
  }
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
}

function quoteAsText(q) {
  return "\u201C" + q.quote + "\u201D \u2014 " + q.author;
}

function isFavorite(q) {
  return !!q && favorites.some((f) => f.id === q.id);
}

function updateActionButtons() {
  const has = !!currentQuote;
  [copyBtn, favBtn, shareBtn, speakBtn].forEach((b) => (b.disabled = !has));
  const saved = isFavorite(currentQuote);
  favBtn.setAttribute("aria-pressed", String(saved));
  favBtn.textContent = saved ? "Saved" : "Save";
}

// ---------- load quote (original) ----------

async function loadQuote() {
  errorEl.textContent = "";
  quoteTextEl.textContent = "Loading...";
  quoteAuthorEl.textContent = "—";
  button.disabled = true;
  stopSpeaking();

  try {
    const res = await fetch(API_URL);

    if (!res.ok) {
      throw new Error("Network error: " + res.status);
    }

    const data = await res.json();

    // API gives { id, quote: "...", author: "..." }
    currentQuote = { id: data.id, quote: data.quote, author: data.author };
    quoteTextEl.textContent = data.quote;
    quoteAuthorEl.textContent = "— " + data.author;
  } catch (err) {
    currentQuote = null;
    errorEl.textContent = "Failed to load the quote. Check your connection and press New quote.";
    quoteTextEl.textContent = "Error.";
    quoteAuthorEl.textContent = "—";
    console.error(err);
  } finally {
    button.disabled = false;
    updateActionButtons();
  }
}

// ---------- new function 1: copy to clipboard ----------

async function copyQuote() {
  if (!currentQuote) return;
  const text = quoteAsText(currentQuote);
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    // fallback for older browsers / file:// pages
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  showToast("Quote copied");
}

// ---------- new function 2: save / remove favorite ----------

function toggleFavorite() {
  if (!currentQuote) return;
  if (isFavorite(currentQuote)) {
    removeFavorite(currentQuote.id);
    showToast("Removed from saved quotes");
  } else {
    favorites.unshift({ ...currentQuote });
    writeFavorites();
    renderFavorites();
    updateActionButtons();
    showToast("Quote saved");
  }
}

function removeFavorite(id) {
  favorites = favorites.filter((f) => f.id !== id);
  writeFavorites();
  renderFavorites();
  updateActionButtons();
}

function renderFavorites() {
  favListEl.innerHTML = "";
  favCountEl.textContent = favorites.length ? "(" + favorites.length + ")" : "";
  favEmptyEl.hidden = favorites.length > 0;

  favorites.forEach((q) => {
    const li = document.createElement("li");

    const block = document.createElement("blockquote");
    block.textContent = q.quote;
    const cite = document.createElement("cite");
    cite.textContent = "— " + q.author;
    block.appendChild(cite);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn btn-danger";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => removeFavorite(q.id));

    li.appendChild(block);
    li.appendChild(remove);
    favListEl.appendChild(li);
  });
}

// ---------- new function 3: share ----------

async function shareQuote() {
  if (!currentQuote) return;
  const text = quoteAsText(currentQuote);

  if (navigator.share) {
    try {
      await navigator.share({ title: "Random quote", text });
    } catch (e) {
      // user closed the share sheet: nothing to do
    }
    return;
  }

  const url = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text);
  window.open(url, "_blank", "noopener");
}

// ---------- new function 4: read aloud ----------

function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  speakBtn.textContent = "Listen";
}

function speakQuote() {
  if (!currentQuote) return;
  if (!("speechSynthesis" in window)) {
    showToast("Your browser can't read text aloud");
    return;
  }
  if (window.speechSynthesis.speaking) {
    stopSpeaking();
    return;
  }
  const utter = new SpeechSynthesisUtterance(currentQuote.quote + ". By " + currentQuote.author);
  utter.lang = "en-US";
  utter.onend = () => (speakBtn.textContent = "Listen");
  utter.onerror = () => (speakBtn.textContent = "Listen");
  speakBtn.textContent = "Stop";
  window.speechSynthesis.speak(utter);
}

// ---------- new function 5: light / dark theme ----------

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (e) {}
  themeBtn.textContent = next === "dark" ? "Light mode" : "Dark mode";
}

// ---------- events ----------

button.addEventListener("click", loadQuote);
copyBtn.addEventListener("click", copyQuote);
favBtn.addEventListener("click", toggleFavorite);
shareBtn.addEventListener("click", shareQuote);
speakBtn.addEventListener("click", speakQuote);
themeBtn.addEventListener("click", toggleTheme);

// ---------- start ----------

themeBtn.textContent = document.documentElement.dataset.theme === "dark" ? "Light mode" : "Dark mode";
renderFavorites();
updateActionButtons();
// Load the first quote on page load
loadQuote();
