import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./style.css";
import {
  cafes,
  categories,
  areaLabels,
  neighborhoods,
  directionsUrl,
} from "./cafes.js";

const CATEGORY_LABEL = Object.fromEntries(categories.map((c) => [c.id, c.label]));

const ICONS = {
  pin: '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3Z" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M7 7h10v10"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  navigation: '<path d="m21 3-8.5 18-2.1-7.4L3 11.5 21 3Z"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z"/><path d="M9 4v14M15 6v14"/>',
  phone:
    '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  sparkle:
    '<path d="M12 3c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7Z" fill="currentColor" stroke="none"/>',
  maximize: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
};

function icon(name, extra = "") {
  return `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function brandMark() {
  return `<svg viewBox="88 56 336 424" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="bm-pin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#33c9d1"/>
        <stop offset="1" stop-color="#07808d"/>
      </linearGradient>
    </defs>
    <path d="M256 452 C256 452 116 332 116 220 a140 140 0 1 1 280 0 C396 332 256 452 256 452 Z" fill="url(#bm-pin)"/>
    <circle cx="256" cy="220" r="98" fill="#0b2230"/>
    <path d="M206 200 h100 v28 a50 50 0 0 1 -100 0 Z" fill="#ffffff"/>
    <path d="M306 210 h12 a20 20 0 0 1 0 40 h-12" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>
    <path d="M196 296 h120" fill="none" stroke="#ffffff" stroke-width="13" stroke-linecap="round"/>
    <path d="M238 184 c0 -7 5 -8 5 -15" fill="none" stroke="#6bdfe5" stroke-width="11" stroke-linecap="round"/>
    <path d="M274 184 c0 -7 5 -8 5 -15" fill="none" stroke="#6bdfe5" stroke-width="11" stroke-linecap="round"/>
  </svg>`;
}

const ratedCafes = cafes.filter((c) => c.rating !== null);
const averageRating = (
  ratedCafes.reduce((sum, c) => sum + c.rating, 0) / ratedCafes.length
).toFixed(1);
const areaCount = Object.keys(areaLabels).length;
const lateCount = cafes.filter((c) => c.hoursShort.includes("24:00")).length;
const neighborhoodKeys = new Set(neighborhoods.map((n) => n.key));
const otherAreas = Object.entries(areaLabels).filter(([key]) => !neighborhoodKeys.has(key));

const state = {
  category: "all",
  area: "all",
  query: "",
  sort: "pick",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function ratingBadge(cafe, extraClass = "") {
  if (cafe.rating === null) {
    return `<span class="rating-badge is-new ${extraClass}">Unrated</span>`;
  }
  return `<span class="rating-badge ${extraClass}">${icon("star")} ${cafe.rating.toFixed(1)}</span>`;
}

function photoAlt(cafe) {
  return cafe.realPhoto ? `Photo of ${cafe.name}` : `Illustrative photo for ${cafe.name}`;
}

function photoNote(cafe) {
  return cafe.realPhoto ? "" : `<span class="photo-note">Illustrative</span>`;
}

function buildApp() {
  const realPhotoCafes = cafes.filter((c) => c.realPhoto);
  const photoDisclosure =
    realPhotoCafes.length === cafes.length
      ? "All photos are real photos of the named cafes."
      : realPhotoCafes.length === 0
      ? "Photos are illustrative, not photos of the named cafes."
      : `Most photos are illustrative, not photos of the named cafes. The photos of ${new Intl.ListFormat(
          "en",
          { style: "long", type: "conjunction" }
        ).format(realPhotoCafes.map((c) => c.name))} are real.`;

  const neighborhoodCards = neighborhoods
    .map((n) => {
      const count = cafes.filter((c) => c.areaKey === n.key).length;
      return `
        <button class="neighborhood-card reveal" type="button" data-neighborhood="${n.key}" style="--delay: 60ms" aria-pressed="false">
          <img src="${n.image}" alt="Illustrative image of ${n.name}" loading="lazy" />
          <span class="neighborhood-shade"></span>
          <span class="neighborhood-count">${count} ${count === 1 ? "cafe" : "cafes"}</span>
          <span class="neighborhood-arrow">${icon("arrowUpRight")}</span>
          <span class="neighborhood-body">
            <strong>${n.name}</strong>
            <span>${n.blurb}</span>
          </span>
        </button>`;
    })
    .join("");

  const otherAreaLinks = otherAreas
    .map(
      ([key, label]) =>
        `<button type="button" class="area-link" data-area-link="${key}">${label}</button>`
    )
    .join("");

  const areaOptions = Object.entries(areaLabels)
    .map(([key, label]) => `<option value="${key}">${label}</option>`)
    .join("");

  document.getElementById("app").innerHTML = `
    <header class="site-header" id="top">
      <div class="container header-inner">
        <a class="brand" href="#top" aria-label="Kerman Cafe Guide home">
          <span class="brand-mark">${brandMark()}</span>
          <span class="brand-text"><strong>Kerman</strong><span>Cafe Guide</span></span>
        </a>
        <nav class="main-nav" aria-label="Primary">
          <a href="#discover">Discover</a>
          <a href="#neighbourhoods">Neighbourhoods</a>
          <a href="#map">Map</a>
        </nav>
        <a class="header-cta" href="#map">${icon("pin")}<span>Map</span></a>
      </div>
    </header>

    <main>
      <section class="hero">
        <div class="hero-orbit" aria-hidden="true"></div>
        <div class="container hero-grid">
          <div class="hero-copy">
            <p class="eyebrow"><span class="eyebrow-line"></span>Kerman, Iran · ${cafes.length} hand-picked cafes</p>
            <h1>Find your <em>seat</em> in Kerman.</h1>
            <p class="hero-lede">From specialty filter brews on Hezar-o Yek Shab to garden courtyards and midnight dessert on Hamzeh — the city's cafe scene, mapped in one place.</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="#discover">Explore the cafes ${icon("arrowDown")}</a>
              <a class="btn btn-ghost" href="#map">${icon("pin")} See them on the map</a>
            </div>
            <dl class="hero-stats">
              <div><dt>${cafes.length}</dt><dd>cafes to try</dd></div>
              <div><dt>${areaCount}</dt><dd>areas covered</dd></div>
              <div><dt>${averageRating}</dt><dd>average rating</dd></div>
            </dl>
          </div>

          <div class="hero-visual">
            <div class="hero-photo-wrap">
              <img class="hero-photo" src="./photos/hero.jpg" alt="Illustrative photo of a warm cafe interior" fetchpriority="high" />
              <span class="photo-note">Illustrative photo</span>
              <div class="hero-stamp" aria-hidden="true">
                <svg viewBox="0 0 120 120">
                  <defs><path id="stamp-circle" d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0"/></defs>
                  <text><textPath href="#stamp-circle" startOffset="0">KERMAN CAFE GUIDE · 2026 · </textPath></text>
                  <circle class="stamp-ring" cx="60" cy="60" r="23" />
                  <path class="stamp-pin" d="M60 74 C60 74 49.5 65 49.5 56.6 a10.5 10.5 0 1 1 21 0 C70.5 65 60 74 60 74 Z" />
                  <circle class="stamp-disc" cx="60" cy="56.55" r="7.35" />
                  <path class="stamp-cup" d="M56.25 55.05 h7.5 v2.1 a3.75 3.75 0 0 1 -7.5 0 Z" />
                  <path class="stamp-handle" d="M63.75 55.8 h0.9 a1.5 1.5 0 0 1 0 3 h-0.9" />
                  <path class="stamp-saucer" d="M55.5 62.25 h9" />
                </svg>
              </div>
            </div>
            <article class="hero-pick">
              <img src="./photos/ritoon.jpg" alt="Photo of Ritoon Cafe" />
              <div class="hero-pick-text">
                <span class="mini-label">Editor's pick</span>
                <strong>Ritoon Cafe</strong>
                <span class="hero-pick-meta">${icon("star")} 4.1 <i>·</i> Bohoniyar</span>
              </div>
              <button class="round-btn" type="button" data-open="ritoon" aria-label="Open Ritoon Cafe details">${icon("arrowUpRight")}</button>
            </article>
            <div class="hero-chip">${icon("clock")}<span><strong>${lateCount} late spots</strong> stay open until midnight</span></div>
          </div>
        </div>
      </section>

      <section class="section discover" id="discover">
        <div class="container">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">The short list</p>
              <h2>Browse every cafe.</h2>
            </div>
            <p class="section-lede">Filter by mood, area or name. Every listing has an exact map point, opening hours and a direct Google Maps link.</p>
          </div>

          <div class="toolbar">
            <div class="chips" id="category-chips" role="tablist" aria-label="Filter by cafe type"></div>
            <div class="toolbar-row">
              <label class="search-box">
                ${icon("search")}
                <input id="search-input" type="search" placeholder="Search cafes, areas or dishes…" autocomplete="off" aria-label="Search cafes" />
                <kbd>/</kbd>
              </label>
              <label class="select-wrap">
                <span class="sr-only">Filter by area</span>
                <select id="area-select">
                  <option value="all">All areas</option>
                  ${areaOptions}
                </select>
                ${icon("chevron")}
              </label>
              <label class="select-wrap">
                <span class="sr-only">Sort cafes</span>
                <select id="sort-select">
                  <option value="pick">Our pick</option>
                  <option value="rating">Highest rated</option>
                  <option value="reviews">Most reviewed</option>
                  <option value="az">A – Z</option>
                </select>
                ${icon("chevron")}
              </label>
            </div>
          </div>

          <div class="results-bar">
            <p id="results-count" aria-live="polite"></p>
            <button class="text-btn" type="button" data-clear-filters hidden>Clear filters ${icon("close")}</button>
          </div>

          <div id="cafe-grid" class="cafe-grid"></div>

          <div id="empty-state" class="empty-state" hidden>
            <span class="empty-icon">${brandMark()}</span>
            <h3>No cafes match that search.</h3>
            <p>Try a different area or clear the filters to see all ${cafes.length} cafes.</p>
            <button class="btn btn-dark" type="button" data-clear-filters>Clear filters</button>
          </div>
        </div>
      </section>

      <section class="section neighbourhoods" id="neighbourhoods">
        <div class="container">
          <div class="neighborhoods-panel">
            <div class="neighborhood-glow" aria-hidden="true"></div>
            <div class="section-head reveal">
              <div>
                <p class="eyebrow">By neighbourhood</p>
                <h2>Pick a corner of the city.</h2>
              </div>
              <p class="section-lede">Kerman's cafe scene is spread across the city. Choose an area to jump straight to its cafes.</p>
            </div>
            <div class="neighborhood-grid">
              ${neighborhoodCards}
            </div>
            <div class="neighborhood-more">
              <span>Also worth a wander</span>
              <div class="area-links">${otherAreaLinks}</div>
            </div>
          </div>
        </div>
      </section>

      <section class="section map-section" id="map">
        <div class="container">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">Get your bearings</p>
              <h2>Every cafe, one map.</h2>
            </div>
            <p class="section-lede">Tap a marker or a name in the list. Each pin opens a quick card with a link to full details and directions.</p>
          </div>

          <div class="map-shell reveal">
            <aside class="map-sidebar">
              <div class="map-sidebar-head">
                <span>All stops</span>
                <span class="map-hint">Click to locate</span>
              </div>
              <div class="map-list" id="map-list"></div>
            </aside>
            <div class="map-wrap">
              <div id="cafe-map" aria-label="Interactive map of cafes in Kerman"></div>
              <div class="map-controls">
                <button class="map-btn" id="fit-map" type="button">${icon("maximize")} Fit all</button>
              </div>
              <div class="map-legend"><span class="legend-dot"></span> ${cafes.length} cafes across Kerman</div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-brand">
          <a class="brand brand-light" href="#top" aria-label="Kerman Cafe Guide home">
            <span class="brand-mark">${brandMark()}</span>
            <span class="brand-text"><strong>Kerman</strong><span>Cafe Guide</span></span>
          </a>
          <p>A small, independent guide to the cafes of Kerman. Built for slow mornings, long conversations and one more cup.</p>
        </div>
        <div class="footer-col">
          <h3>Explore</h3>
          <div class="footer-links">
            <a href="#discover">All cafes</a>
            <a href="#neighbourhoods">Neighbourhoods</a>
            <a href="#map">City map</a>
          </div>
        </div>
        <div class="footer-col">
          <h3>Good to know</h3>
          <p>Place details, coordinates and ratings were checked in December 2026. Opening hours can change — call ahead before a special trip. ${photoDisclosure}</p>
        </div>
      </div>
      <div class="container footer-bottom">
        <span>Made with care for Kerman's coffee people.</span>
        <span>Map data © OpenStreetMap contributors</span>
      </div>
    </footer>

    <div id="cafe-modal" class="modal" hidden></div>
  `;
}

buildApp();

const grid = document.getElementById("cafe-grid");
const emptyState = document.getElementById("empty-state");
const resultsCount = document.getElementById("results-count");
const searchInput = document.getElementById("search-input");
const areaSelect = document.getElementById("area-select");
const sortSelect = document.getElementById("sort-select");
const chips = document.getElementById("category-chips");
const mapList = document.getElementById("map-list");
const modal = document.getElementById("cafe-modal");

chips.innerHTML = categories
  .map((cat) => {
    const count =
      cat.id === "all"
        ? cafes.length
        : cafes.filter((c) => c.category === cat.id).length;
    return `<button class="chip" type="button" role="tab" aria-selected="false" data-category="${cat.id}">${cat.label}<span>${count}</span></button>`;
  })
  .join("");

mapList.innerHTML = cafes
  .map(
    (c, index) => `
      <button class="map-item" type="button" data-cafe="${c.id}">
        <span class="map-num">${String(index + 1).padStart(2, "0")}</span>
        <span class="map-item-text">
          <strong>${c.name}</strong>
          <span>${c.area}</span>
        </span>
        <span class="map-rating">${c.rating !== null ? `${icon("star")} ${c.rating.toFixed(1)}` : "New"}</span>
      </button>`
  )
  .join("");

function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function hasActiveFilters() {
  return (
    state.category !== "all" ||
    state.area !== "all" ||
    state.query.trim() !== "" ||
    state.sort !== "pick"
  );
}

function getFilteredCafes() {
  const query = normalize(state.query.trim());
  const terms = query.split(/\s+/).filter(Boolean);

  let list = cafes.filter((cafe) => {
    if (state.category !== "all" && cafe.category !== state.category) return false;
    if (state.area !== "all" && cafe.areaKey !== state.area) return false;
    if (terms.length) {
      const haystack = normalize(
        [
          cafe.name,
          cafe.persian,
          cafe.area,
          cafe.address,
          cafe.description,
          cafe.tags.join(" "),
          CATEGORY_LABEL[cafe.category],
        ].join(" ")
      );
      if (!terms.every((term) => haystack.includes(term))) return false;
    }
    return true;
  });

  if (state.sort === "rating") {
    list = [...list].sort(
      (a, b) =>
        (b.rating ?? -1) - (a.rating ?? -1) || b.reviews - a.reviews
    );
  } else if (state.sort === "reviews") {
    list = [...list].sort((a, b) => b.reviews - a.reviews);
  } else if (state.sort === "az") {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  }

  return list;
}

function cardTemplate(cafe, index) {
  return `
    <article class="cafe-card reveal" data-id="${cafe.id}" style="--delay: ${Math.min(index, 8) * 45}ms">
      <div class="card-media">
        <img src="${cafe.image}" alt="${photoAlt(cafe)}" loading="lazy" />
        <button class="media-hit" type="button" data-open="${cafe.id}" aria-label="View details for ${cafe.name}"></button>
        ${photoNote(cafe)}
        <span class="category-badge">${CATEGORY_LABEL[cafe.category]}</span>
        ${ratingBadge(cafe)}
      </div>
      <div class="card-body">
        <div class="card-topline">
          <span class="card-area">${icon("pin")} ${cafe.area}</span>
          ${cafe.editorPick ? `<span class="pick-flag">${icon("sparkle")} Editor's pick</span>` : ""}
        </div>
        <div class="card-title">
          <h3>${cafe.name}</h3>
          <span class="persian" lang="fa" dir="rtl">${cafe.persian}</span>
        </div>
        <p class="card-desc">${cafe.description}</p>
        <div class="card-tags">
          ${cafe.tags.map((tag) => `<span>${tag}</span>`).join("")}
        </div>
        <div class="card-footer">
          <span class="card-hours">${icon("clock")} ${cafe.hoursShort}</span>
          <div class="card-actions">
            <button class="btn btn-small btn-dark" type="button" data-open="${cafe.id}">Details</button>
            <a class="icon-btn" href="${directionsUrl(cafe)}" target="_blank" rel="noopener" aria-label="Directions to ${cafe.name}" title="Directions in Google Maps">${icon("navigation")}</a>
          </div>
        </div>
      </div>
    </article>`;
}

let revealObserver = null;
if ("IntersectionObserver" in window && !reduceMotion) {
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
  );
}

function observeReveals() {
  document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
    if (revealObserver) {
      revealObserver.observe(el);
    } else {
      el.classList.add("is-visible");
    }
  });
}

function updateClearButtons() {
  document.querySelectorAll("[data-clear-filters]").forEach((btn) => {
    if (btn.classList.contains("text-btn")) btn.hidden = !hasActiveFilters();
  });
}

function renderCafes() {
  const list = getFilteredCafes();
  grid.innerHTML = list.map(cardTemplate).join("");
  emptyState.hidden = list.length !== 0;
  grid.hidden = list.length === 0;

  if (!hasActiveFilters()) {
    resultsCount.textContent = `Showing all ${cafes.length} cafes across Kerman`;
  } else if (list.length === 1) {
    resultsCount.textContent = `1 cafe found`;
  } else {
    resultsCount.textContent = `${list.length} of ${cafes.length} cafes found`;
  }

  updateClearButtons();
  observeReveals();
}

function syncControls() {
  chips.querySelectorAll("[data-category]").forEach((btn) => {
    const active = btn.dataset.category === state.category;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  if (searchInput.value !== state.query) searchInput.value = state.query;
  areaSelect.value = state.area;
  sortSelect.value = state.sort;
}

function updateNeighborhoodState() {
  document.querySelectorAll("[data-neighborhood]").forEach((card) => {
    const active = state.area === card.dataset.neighborhood;
    card.classList.toggle("is-active", active);
    card.setAttribute("aria-pressed", String(active));
  });
  document.querySelectorAll("[data-area-link]").forEach((link) => {
    link.classList.toggle("is-active", state.area === link.dataset.areaLink);
  });
}

function clearAllFilters() {
  Object.assign(state, {
    category: "all",
    area: "all",
    query: "",
    sort: "pick",
  });
  syncControls();
  updateNeighborhoodState();
  renderCafes();
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 78;
  window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
}

function applyAreaFilter(key, { scroll = true } = {}) {
  Object.assign(state, {
    category: "all",
    area: key,
    query: "",
  });
  syncControls();
  updateNeighborhoodState();
  renderCafes();
  if (scroll) scrollToId("discover");
}

// Modal
let lastFocused = null;

function openModal(id) {
  const cafe = cafes.find((c) => c.id === id);
  if (!cafe) return;

  lastFocused = document.activeElement;
  modal.innerHTML = `
    <div class="modal-backdrop" data-close-modal></div>
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button class="modal-close" type="button" data-close-modal aria-label="Close details">${icon("close")}</button>
      <div class="modal-media">
        <img src="${cafe.image}" alt="${photoAlt(cafe)}" />
        <span class="category-badge">${CATEGORY_LABEL[cafe.category]}</span>
        ${cafe.realPhoto ? "" : `<span class="photo-note">Illustrative photo</span>`}
      </div>
      <div class="modal-content">
        <div class="modal-topline">
          <span class="card-area">${icon("pin")} ${cafe.area}</span>
          ${ratingBadge(cafe)}
        </div>
        <h2 id="modal-title">${cafe.name}</h2>
        <p class="modal-persian" lang="fa" dir="rtl">${cafe.persian}</p>
        <p class="modal-desc">${cafe.description}</p>
        <div class="modal-tags">
          ${cafe.tags.map((tag) => `<span>${tag}</span>`).join("")}
        </div>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">${icon("pin")} Address</span>
            <strong>${cafe.address}</strong>
          </div>
          <div class="info-item">
            <span class="info-label">${icon("clock")} Hours</span>
            <strong>${cafe.hoursShort}</strong>
            <span class="info-note">${cafe.hoursFull}</span>
          </div>
          ${
            cafe.phone
              ? `<div class="info-item">
                  <span class="info-label">${icon("phone")} Phone</span>
                  <a href="tel:${cafe.phone.replace(/\s/g, "")}">${cafe.phone}</a>
                </div>`
              : ""
          }
          <div class="info-item">
            <span class="info-label">${icon("star")} Rating</span>
            <strong>${
              cafe.rating !== null
                ? `${cafe.rating.toFixed(1)} / 5 from ${cafe.reviews} Google review${cafe.reviews === 1 ? "" : "s"}`
                : "Not yet rated"
            }</strong>
          </div>
        </div>
        <div class="modal-actions">
          <a class="btn btn-primary" href="${directionsUrl(cafe)}" target="_blank" rel="noopener">${icon("navigation")} Get directions</a>
          <button class="btn btn-ghost-dark" type="button" data-show-map="${cafe.id}">${icon("map")} Show on map</button>
          <button class="btn btn-ghost-dark btn-copy" type="button" data-copy="${cafe.address}">${icon("copy")} Copy address</button>
        </div>
        <p class="modal-disclaimer">Map data and opening hours were checked in December 2026. Call ahead before a special trip. ${
          cafe.realPhoto
            ? "The photo is a real photo of this cafe."
            : "The photo is illustrative, not a photo of this cafe."
        }</p>
      </div>
    </div>`;

  modal.hidden = false;
  document.body.classList.add("modal-open");
  requestAnimationFrame(() => modal.classList.add("is-open"));
  const closeBtn = modal.querySelector(".modal-close");
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  modal.classList.remove("is-open");
  modal.innerHTML = "";
  document.body.classList.remove("modal-open");
  if (lastFocused instanceof HTMLElement && lastFocused.isConnected) {
    lastFocused.focus({ preventScroll: true });
  }
}

async function copyAddress(text, button) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
  }

  if (!copied || !button.isConnected) return;
  const original = button.innerHTML;
  button.innerHTML = `${icon("check")} Copied`;
  button.classList.add("is-copied");
  window.setTimeout(() => {
    if (button.isConnected) {
      button.innerHTML = original;
      button.classList.remove("is-copied");
    }
  }, 1700);
}

// Map
let map = null;
const markers = new Map();
let activeCafeId = null;

function makeMarkerIcon(index, active = false) {
  return L.divIcon({
    className: `cafe-marker-wrap${active ? " is-active" : ""}`,
    html: `<div class="cafe-marker"><span>${String(index + 1).padStart(2, "0")}</span></div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 40],
    popupAnchor: [0, -38],
  });
}

function popupHtml(cafe) {
  const rating =
    cafe.rating !== null
      ? `${icon("star")} ${cafe.rating.toFixed(1)} <span>·</span> ${CATEGORY_LABEL[cafe.category]}`
      : CATEGORY_LABEL[cafe.category];
  return `
    <div class="map-popup">
      <img src="${cafe.image}" alt="${photoAlt(cafe)}" loading="lazy" />
      <div class="map-popup-body">
        <span class="popup-area">${cafe.area}</span>
        <strong>${cafe.name}</strong>
        <span class="popup-meta">${rating}</span>
        <button class="popup-btn" type="button" data-open="${cafe.id}">View cafe ${icon("arrowRight")}</button>
      </div>
    </div>`;
}

function isMobileMap() {
  return window.matchMedia("(max-width: 680px)").matches;
}

function updateMapButton() {
  const btn = document.getElementById("fit-map");
  if (!btn) return;
  btn.innerHTML = `${icon("maximize")} ${isMobileMap() ? "Reset view" : "Fit all"}`;
}

function fitAllMap() {
  if (!map) return;
  map.closePopup();
  if (isMobileMap()) {
    map.setView([30.288, 57.041], 13, { animate: false });
    return;
  }
  const bounds = L.latLngBounds(cafes.map((c) => [c.lat, c.lng]));
  map.fitBounds(bounds, { padding: [42, 42], maxZoom: 13, animate: false });
}

function setActiveCafe(id, { fly = false, openPopup = false, scrollList = false } = {}) {
  if (!map) return;
  if (activeCafeId && markers.has(activeCafeId)) {
    const previous = markers.get(activeCafeId);
    previous.marker.setIcon(makeMarkerIcon(previous.index, false));
  }
  activeCafeId = id;
  const entry = markers.get(id);
  if (!entry) return;

  entry.marker.setIcon(makeMarkerIcon(entry.index, true));

  if (fly) {
    map.setView([entry.cafe.lat, entry.cafe.lng], 15.5, {
      animate: false,
    });
  }
  if (openPopup) {
    entry.marker.openPopup();
  }

  document.querySelectorAll(".map-item").forEach((btn) => {
    const isActive = btn.dataset.cafe === id;
    btn.classList.toggle("is-active", isActive);
    if (isActive && scrollList) {
      btn.scrollIntoView({
        block: "nearest",
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  });
}

function initMap() {
  const mapEl = document.getElementById("cafe-map");
  if (!mapEl || map) return;

  map = L.map(mapEl, {
    zoomControl: false,
    scrollWheelZoom: false,
    attributionControl: true,
  });

  L.control.zoom({ position: "bottomright" }).addTo(map);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  }).addTo(map);

  cafes.forEach((cafe, index) => {
    const marker = L.marker([cafe.lat, cafe.lng], {
      icon: makeMarkerIcon(index),
      title: `${cafe.name} — ${cafe.area}`,
      riseOnHover: true,
      keyboard: true,
    }).addTo(map);

    marker.bindPopup(popupHtml(cafe), {
      maxWidth: 270,
      minWidth: 256,
      closeButton: true,
      autoPan: false,
      offset: [0, -6],
    });

    marker.on("click", () => {
      setActiveCafe(cafe.id, { openPopup: false, scrollList: true });
    });

    markers.set(cafe.id, { marker, index, cafe });
  });

  fitAllMap();
  updateMapButton();

  const fitBtn = document.getElementById("fit-map");
  if (fitBtn) fitBtn.addEventListener("click", fitAllMap);

  if ("IntersectionObserver" in window) {
    const sizeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && map) {
            map.invalidateSize();
            sizeObserver.disconnect();
          }
        });
      },
      { threshold: 0.05 }
    );
    sizeObserver.observe(mapEl);
  }

  window.addEventListener(
    "resize",
    () => {
      if (map) map.invalidateSize();
      updateMapButton();
    },
    { passive: true }
  );
}

// Global click handling
document.addEventListener("click", (event) => {
  const target = event.target;

  const categoryBtn = target.closest("[data-category]");
  if (categoryBtn) {
    state.category = categoryBtn.dataset.category;
    syncControls();
    renderCafes();
    return;
  }

  const neighborhood = target.closest("[data-neighborhood]");
  if (neighborhood) {
    applyAreaFilter(neighborhood.dataset.neighborhood);
    return;
  }

  const areaLink = target.closest("[data-area-link]");
  if (areaLink) {
    applyAreaFilter(areaLink.dataset.areaLink);
    return;
  }

  if (target.closest("[data-clear-filters]")) {
    clearAllFilters();
    return;
  }

  const mapItem = target.closest(".map-item");
  if (mapItem) {
    const id = mapItem.dataset.cafe;
    if (window.matchMedia("(max-width: 860px)").matches) {
      document.querySelector(".map-wrap")?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    }
    setActiveCafe(id, { fly: true, openPopup: true, scrollList: false });
    return;
  }

  const openBtn = target.closest("[data-open]");
  if (openBtn) {
    openModal(openBtn.dataset.open);
    return;
  }

  const showMapBtn = target.closest("[data-show-map]");
  if (showMapBtn) {
    const id = showMapBtn.dataset.showMap;
    closeModal();
    scrollToId("map");
    window.setTimeout(
      () => setActiveCafe(id, { fly: true, openPopup: true, scrollList: true }),
      reduceMotion ? 60 : 650
    );
    return;
  }

  const copyBtn = target.closest("[data-copy]");
  if (copyBtn) {
    copyAddress(copyBtn.dataset.copy, copyBtn);
    return;
  }

  if (target.closest("[data-close-modal]")) {
    closeModal();
  }
});

searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderCafes();
});

areaSelect.addEventListener("change", (event) => {
  state.area = event.target.value;
  updateNeighborhoodState();
  renderCafes();
});

sortSelect.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderCafes();
});

document.addEventListener("keydown", (event) => {
  if (!modal.hidden) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key === "Tab") {
      const focusables = Array.from(
        modal.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    return;
  }

  const typing =
    event.target instanceof HTMLElement &&
    (event.target.tagName === "INPUT" ||
      event.target.tagName === "TEXTAREA" ||
      event.target.tagName === "SELECT" ||
      event.target.isContentEditable);

  if (event.key === "/" && !typing) {
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

// Header state on scroll
const header = document.querySelector(".site-header");
function onScroll() {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 12);
}

window.addEventListener("scroll", onScroll, { passive: true });

// Init
observeReveals();
onScroll();
syncControls();
renderCafes();
updateNeighborhoodState();
initMap();

// PWA: register service worker (not inside the Android app shell)
if ('serviceWorker' in navigator && location.hostname !== 'appassets.androidplatform.net') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  });
}
