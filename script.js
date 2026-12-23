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

async function loadQuotes() {
  const response = await fetch("quotes.yaml", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch quotes.yaml (${response.status})`);
  }
  const yamlText = await response.text();
  const parsed = jsyaml.load(yamlText);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("quotes.yaml must contain a non-empty list of quotes");
  }
  return parsed;
}

buttonEl.addEventListener("click", showQuote);

loadQuotes()
  .then((loaded) => {
    quotes = loaded;
    showQuote();
  })
  .catch((error) => {
    console.error(error);
    quoteEl.textContent = "Teď se nepodařilo načíst žádné komplimenty.";
    authorEl.textContent = "";
    statusEl.textContent = "Zkontroluj, že soubor quotes.yaml existuje a je platný.";
    buttonEl.disabled = true;
  });
