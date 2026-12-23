const formEl = document.getElementById("unlock-form");
const passwordEl = document.getElementById("password");
const cardEl = document.getElementById("card");
const quoteEl = document.getElementById("quote-text");
const authorEl = document.getElementById("quote-author");
const buttonEl = document.getElementById("another-button");
const statusEl = document.getElementById("status");

let quotes = [];
let lastIndex = -1;

function pickNextIndex() {
  if (quotes.length <= 1) return 0;
  let index;
  do {
    index = Math.floor(Math.random() * quotes.length);
  } while (index === lastIndex);
  return index;
}

function showQuote() {
  const index = pickNextIndex();
  lastIndex = index;
  const { text, author } = quotes[index];

  quoteEl.textContent = text;
  authorEl.textContent = author;

  cardEl.classList.remove("bounce");
  // Force reflow so the animation restarts on every click.
  void cardEl.offsetWidth;
  cardEl.classList.add("bounce");
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

async function loadQuotes(password) {
  const response = await fetch("quotes.enc.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch quotes.enc.json (${response.status})`);
  }
  const { iterations, salt, iv, data } = await response.json();

  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: fromBase64(salt), iterations },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  // Throws OperationError when the password is wrong.
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    key,
    fromBase64(data)
  );

  const parsed = jsyaml.load(new TextDecoder().decode(plaintext));
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Decrypted quotes must be a non-empty list");
  }
  return parsed;
}

formEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusEl.textContent = "Odemykám…";
  try {
    quotes = await loadQuotes(passwordEl.value);
  } catch (error) {
    console.error(error);
    statusEl.textContent =
      error.name === "OperationError"
        ? "Špatné heslo, zkus to znovu."
        : "Teď se nepodařilo načíst žádné komplimenty.";
    passwordEl.select();
    return;
  }
  statusEl.textContent = "";
  formEl.hidden = true;
  cardEl.hidden = false;
  buttonEl.hidden = false;
  showQuote();
});

buttonEl.addEventListener("click", showQuote);
