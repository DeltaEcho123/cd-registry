const catalogue = document.getElementById("catalogue");
const status = document.getElementById("status");
const search = document.getElementById("search");
const addForm = document.getElementById("add-form");

let debounceTimer;

document.addEventListener("DOMContentLoaded", loadCatalogue);
search.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => loadCatalogue(search.value), 250);
});

addForm.addEventListener("submit", async event => {
  event.preventDefault();
  const artist = document.getElementById("artist").value;
  const album = document.getElementById("album").value;
  const artistType = document.querySelector("input[name='artistType']:checked").value;
  const artistSortKey = document.getElementById("artistSortKey").value;

  await request("/api/albums", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ artist, album, artistType, artistSortKey })
  });

  addForm.reset();
  await loadCatalogue(search.value);
});

async function loadCatalogue(query = "") {
  const params = query ? `?q=${encodeURIComponent(query)}` : "";
  const response = await fetch(`/api/catalogue${params}`);
  const data = await response.json();
  render(data.catalogue ?? []);
}

function render(entries) {
  catalogue.replaceChildren();

  if (!entries.length) {
    catalogue.textContent = "No matching albums.";
    return;
  }

  for (const entry of entries) {
    const row = document.createElement("div");
    row.className = "entry";

    const number = document.createElement("span");
    number.className = "number";
    number.textContent = entry.entryNumber;

    const details = document.createElement("div");
    const title = document.createElement("div");
    title.className = "title";
    title.textContent = entry.albumTitle;

    const artist = document.createElement("div");
    artist.className = "artist";
    artist.textContent = entry.artistName;

    details.append(title, artist);

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => removeAlbum(entry.albumId, entry.albumTitle));

    row.append(number, details, remove);
    catalogue.append(row);
  }
}

async function removeAlbum(id, title) {
  if (!confirm(`Remove "${title}" from the catalogue?`)) return;
  await request(`/api/albums/${id}`, { method: "DELETE" });
  await loadCatalogue(search.value);
}

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  showStatus(
    response.ok
      ? data.message ?? "Done."
      : data.error ?? "Something went wrong.",
    response.ok
  );

  return data;
}

function showStatus(message, success = true) {
  status.textContent = message;
  status.classList.toggle("error", !success);
  status.hidden = false;
  clearTimeout(showStatus.timer);
  showStatus.timer = setTimeout(() => { status.hidden = true; }, 4000);
}
