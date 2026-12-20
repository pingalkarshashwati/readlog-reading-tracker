/* ==========================================================================
   ReadLog — Personal Reading & Discovery Platform
   Vanilla JavaScript with LocalStorage persistence (schema-compatible)
   ========================================================================== */

const STORAGE_KEY = "readlog_books_v1";
const CATALOG_CACHE_KEY = "readlog_openlibrary_cache_v1";
const CATALOG_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const OPEN_LIBRARY_SEARCH_URL = "https://openlibrary.org/search.json";
const OPEN_LIBRARY_COVER_BASE = "https://covers.openlibrary.org/b/id/";
const ONLINE_SEARCH_PAGE_SIZE = 12;
const ONLINE_SEARCH_TIMEOUT_MS = 12000;
const OPEN_LIBRARY_FIELDS = "key,title,author_name,first_publish_year,publisher,isbn,cover_i,subject";

/**
 * Homepage discovery shelves backed by Open Library Search API.
 * Honest labeling clearly distinguishes reader-log ranking from curated picks.
 * Zero ratings or fake popularity statistics are fabricated.
 */
const HOME_CATALOG_SHELVES = [
  {
    id: "trending",
    title: "Trending Books",
    badge: "Reader Activity",
    subtitle: "High reader-log fiction from Open Library (ranked by reading logs, not live sales).",
    query: "subject:fiction language:eng",
    sort: "readinglog",
    limit: 14
  },
  {
    id: "popular",
    title: "Popular This Week",
    badge: "Curated Popular",
    subtitle: "Curated non-fiction & contemporary picks ranked by Open Library reader logs.",
    query: "subject:nonfiction language:eng",
    sort: "readinglog",
    limit: 14
  },
  {
    id: "editors",
    title: "Editor's Picks",
    badge: "Curated Selection",
    subtitle: "Curated classic and literary catalogue picks from Open Library.",
    query: "subject:classic_literature language:eng",
    sort: "readinglog",
    limit: 14
  }
];

// Sample books seeded ONLY when no saved library exists in LocalStorage yet
const SAMPLE_BOOKS = [
  {
    id: "sample-1",
    title: "Atomic Habits",
    author: "James Clear",
    genre: "Self-Help",
    status: "Currently Reading",
    progress: 64,
    coverUrl: "",
    description: "An exploration of how small, consistent adjustments compound into lasting personal transformation through practical systems.",
    notes: "Key takeaway: focus on building systems and identity rather than chasing isolated goals.",
    quote: "You do not rise to the level of your goals. You fall to the level of your systems.",
    isFavourite: false,
    updatedAt: null,
    completedAt: null
  },
  {
    id: "sample-2",
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    genre: "Fantasy",
    status: "Completed",
    progress: 100,
    coverUrl: "",
    description: "A quiet homebody is swept into an unexpected journey across Middle-earth with a company of dwarves and a wandering wizard.",
    notes: "Warm, atmospheric pacing from start to finish. A classic worth revisiting.",
    quote: "In a hole in the ground there lived a hobbit.",
    isFavourite: true,
    updatedAt: null,
    completedAt: null
  },
  {
    id: "sample-3",
    title: "Sapiens",
    author: "Yuval Noah Harari",
    genre: "History",
    status: "Currently Reading",
    progress: 38,
    coverUrl: "",
    description: "A sweeping narrative examining how shared stories, agriculture, and science shaped the arc of human civilization.",
    notes: "The chapters on the Cognitive Revolution offer a sharp lens on cooperation.",
    quote: "",
    isFavourite: false,
    updatedAt: null,
    completedAt: null
  },
  {
    id: "sample-4",
    title: "The Alchemist",
    author: "Paulo Coelho",
    genre: "Fiction",
    status: "Completed",
    progress: 100,
    coverUrl: "",
    description: "A young Andalusian shepherd travels across the desert in search of a recurring dream and his own sense of purpose.",
    notes: "Short, reflective read suited for a quiet weekend.",
    quote: "When you want something, all the universe conspires in helping you to achieve it.",
    isFavourite: true,
    updatedAt: null,
    completedAt: null
  },
  {
    id: "sample-5",
    title: "Deep Work",
    author: "Cal Newport",
    genre: "Self-Help",
    status: "Want to Read",
    progress: 0,
    coverUrl: "",
    description: "A case for uninterrupted, focused concentration as an increasingly rare and valuable skill in modern work.",
    notes: "",
    quote: "",
    isFavourite: false,
    updatedAt: null,
    completedAt: null
  },
  {
    id: "sample-6",
    title: "The Secret History",
    author: "Donna Tartt",
    genre: "Mystery",
    status: "Want to Read",
    progress: 0,
    coverUrl: "",
    description: "At a secluded New England college, a close-knit circle of classics students unravels under the weight of an obsession.",
    notes: "",
    quote: "",
    isFavourite: false,
    updatedAt: null,
    completedAt: null
  }
];

// Sleek dark cinema hardcover palettes matching black, white & #E50914 red aesthetic
const JACKET_PALETTES = [
  "linear-gradient(155deg, #272727 0%, #111111 100%)", // Obsidian
  "linear-gradient(155deg, #321618 0%, #140c0d 100%)", // Deep crimson ink
  "linear-gradient(155deg, #2b2b2b 0%, #121212 100%)", // Matte charcoal
  "linear-gradient(155deg, #2d1e1b 0%, #14100f 100%)", // Smoked burgundy
  "linear-gradient(155deg, #1f1f1f 0%, #0d0d0d 100%)", // Jet slate
  "linear-gradient(155deg, #301a1c 0%, #130d0e 100%)"  // Velvet garnet
];

// High-resolution atmospheric dark photography from Unsplash for full-bleed hero backdrops
const DEFAULT_HERO_ARTWORK = "https://images.unsplash.com/photo-1570471921087-4157ef59cd5e?auto=format&fit=crop&w=1920&q=85";

const HERO_ARTWORK_BY_GENRE = {
  "self-help": "https://images.unsplash.com/photo-1570471921087-4157ef59cd5e?auto=format&fit=crop&w=1920&q=85",
  "non-fiction": "https://images.unsplash.com/photo-1570471921087-4157ef59cd5e?auto=format&fit=crop&w=1920&q=85",
  "history": "https://images.unsplash.com/photo-1505664063603-28e48ca204eb?auto=format&fit=crop&w=1920&q=85",
  "fantasy": "https://images.unsplash.com/photo-1718217213243-432ae99bfcdb?auto=format&fit=crop&w=1920&q=85",
  "fiction": "https://images.unsplash.com/photo-1495640388908-05fa85288e61?auto=format&fit=crop&w=1920&q=85",
  "mystery": "https://images.unsplash.com/photo-1591171884422-d19d7768645b?auto=format&fit=crop&w=1920&q=85"
};

function getHeroImageUrl(book) {
  if (book && isSafeImageUrl(book.coverUrl)) {
    return book.coverUrl.trim();
  }
  const genreKey = (book?.genre || "").toLowerCase();
  return HERO_ARTWORK_BY_GENRE[genreKey] || DEFAULT_HERO_ARTWORK;
}

// Short honest fallback copy for sample books if a legacy user record lacks descriptions
const KNOWN_DESCRIPTIONS = {
  "Atomic Habits": "An exploration of how small, consistent adjustments compound into lasting personal transformation through practical systems.",
  "The Hobbit": "A quiet homebody is swept into an unexpected journey across Middle-earth with a company of dwarves and a wandering wizard.",
  "Sapiens": "A sweeping narrative examining how shared stories, agriculture, and science shaped the arc of human civilization.",
  "The Alchemist": "A young Andalusian shepherd travels across the desert in search of a recurring dream and his own sense of purpose.",
  "Deep Work": "A case for uninterrupted, focused concentration as an increasingly rare and valuable skill in modern work.",
  "The Secret History": "At a secluded New England college, a close-knit circle of classics students unravels under the weight of an obsession."
};

// ==================== APPLICATION STATE ====================
let books = [];
let activePage = "home";
let discoverQuery = "";
let discoverGenre = "all";
let libraryQuery = "";
let libraryGenre = "all";
let libraryStatus = "all";
let activeDetailsId = null;
let pendingDeleteId = null;
let toastTimer = null;
let lastFocusedElement = null;

// Ephemeral online search state (never saved to LocalStorage automatically)
let activeModalTab = "search";
let onlineSearchQuery = "";
let onlineSearchPage = 1;
let onlineSearchTotal = 0;
let onlineSearchResults = [];
let onlineSearchController = null;
let onlineSearchLoading = false;
let onlineSearchError = "";
let hasSearchedOnline = false;

// Ephemeral / cached Open Library homepage shelves state (separate from personal library)
const catalogShelvesState = {
  trending: { items: [], loading: false, error: "", fetchedAt: 0 },
  popular: { items: [], loading: false, error: "", fetchedAt: 0 },
  editors: { items: [], loading: false, error: "", fetchedAt: 0 }
};

// ==================== DOM ELEMENTS ====================
const siteHeader = document.getElementById("siteHeader");
const navLinks = document.querySelectorAll(".nav-link");
const mobileNavLinks = document.querySelectorAll(".mobile-nav-link");
const mobileNavToggle = document.getElementById("mobileNavToggle");
const mobileNavDrawer = document.getElementById("mobileNavDrawer");
const brandLink = document.getElementById("brandLink");
const quickSearchBtn = document.getElementById("quickSearchBtn");
const headerAddBookBtn = document.getElementById("headerAddBookBtn");

const pageViews = document.querySelectorAll(".page-view");
const featuredHero = document.getElementById("featuredHero");
const homeShelves = document.getElementById("homeShelves");

// Discover page
const discoverSearchInput = document.getElementById("discoverSearchInput");
const discoverGenreChips = document.getElementById("discoverGenreChips");
const discoverContent = document.getElementById("discoverContent");

// My Books page
const librarySummaryText = document.getElementById("librarySummaryText");
const restoreSamplesBtn = document.getElementById("restoreSamplesBtn");
const libraryAddBookBtn = document.getElementById("libraryAddBookBtn");
const librarySearchInput = document.getElementById("librarySearchInput");
const libraryGenreSelect = document.getElementById("libraryGenreSelect");
const libraryStatusFilters = document.querySelectorAll("#libraryStatusFilters .chip");
const libraryGrid = document.getElementById("libraryGrid");
const libraryEmptyState = document.getElementById("libraryEmptyState");
const libraryEmptyTitle = document.getElementById("libraryEmptyTitle");
const libraryEmptyMessage = document.getElementById("libraryEmptyMessage");
const libraryEmptyActionBtn = document.getElementById("libraryEmptyActionBtn");

// Reading History page
const historyContent = document.getElementById("historyContent");

// Details Modal
const detailsModal = document.getElementById("detailsModal");
const closeDetailsBtn = document.getElementById("closeDetailsBtn");
const detailsBody = document.getElementById("detailsBody");

// Add / Edit Form Modal
const bookModal = document.getElementById("bookModal");
const bookModalTitle = document.getElementById("bookModalTitle");
const closeBookModalBtn = document.getElementById("closeBookModalBtn");
const cancelBookModalBtn = document.getElementById("cancelBookModalBtn");
const bookForm = document.getElementById("bookForm");
const saveBookBtn = document.getElementById("saveBookBtn");
const formCoverPreview = document.getElementById("formCoverPreview");

const bookIdInput = document.getElementById("bookId");
const bookIsbnInput = document.getElementById("bookIsbn");
const bookOpenLibraryKeyInput = document.getElementById("bookOpenLibraryKey");
const bookPublishYearInput = document.getElementById("bookPublishYear");
const bookPublisherInput = document.getElementById("bookPublisher");

// Add Book Modal Tabs & Online Search DOM
const addBookTabs = document.getElementById("addBookTabs");
const tabSearchOnline = document.getElementById("tabSearchOnline");
const tabEnterManual = document.getElementById("tabEnterManual");
const onlineSearchPanel = document.getElementById("onlineSearchPanel");
const onlineSearchForm = document.getElementById("onlineSearchForm");
const onlineSearchInput = document.getElementById("onlineSearchInput");
const onlineSearchSubmitBtn = document.getElementById("onlineSearchSubmitBtn");
const onlineSearchStatus = document.getElementById("onlineSearchStatus");
const onlineResultsList = document.getElementById("onlineResultsList");
const onlinePagination = document.getElementById("onlinePagination");
const onlinePrevPageBtn = document.getElementById("onlinePrevPageBtn");
const onlineNextPageBtn = document.getElementById("onlineNextPageBtn");
const onlinePageInfo = document.getElementById("onlinePageInfo");
const prefillBanner = document.getElementById("prefillBanner");
const prefillMetaText = document.getElementById("prefillMetaText");
const backToSearchBtn = document.getElementById("backToSearchBtn");
const duplicateBanner = document.getElementById("duplicateBanner");
const bookTitleInput = document.getElementById("bookTitle");
const bookAuthorInput = document.getElementById("bookAuthor");
const bookGenreInput = document.getElementById("bookGenre");
const bookStatusSelect = document.getElementById("bookStatus");
const bookCoverUrlInput = document.getElementById("bookCoverUrl");
const bookProgressSlider = document.getElementById("bookProgress");
const bookProgressNumber = document.getElementById("bookProgressNumber");
const progressValueDisplay = document.getElementById("progressValueDisplay");
const bookNotesInput = document.getElementById("bookNotes");
const bookQuoteInput = document.getElementById("bookQuote");
const bookFavouriteCheckbox = document.getElementById("bookFavourite");

const titleError = document.getElementById("titleError");
const authorError = document.getElementById("authorError");
const genreError = document.getElementById("genreError");

// Delete Modal
const deleteModal = document.getElementById("deleteModal");
const deleteBookTitle = document.getElementById("deleteBookTitle");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

// Toast
const toast = document.getElementById("toast");

// ==================== FOCUS MANAGEMENT ====================

function rememberFocus() {
  lastFocusedElement = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

function restoreFocus() {
  if (lastFocusedElement && document.contains(lastFocusedElement)) {
    lastFocusedElement.focus();
  }
  lastFocusedElement = null;
}

function trapFocus(event, modalEl) {
  if (event.key !== "Tab") return;
  const focusable = Array.from(
    modalEl.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);

  if (focusable.length === 0) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

// ==================== LOCAL STORAGE & MIGRATION ====================

/**
 * Safely normalize any book object loaded from LocalStorage so existing
 * v1 entries stay intact while gaining new optional fields seamlessly.
 */
function normalizeBook(raw) {
  const title = typeof raw.title === "string" ? raw.title.trim() : "Untitled";
  const status = ["Want to Read", "Currently Reading", "Completed"].includes(raw.status)
    ? raw.status
    : "Want to Read";
  const progress = status === "Completed" ? 100 : clampProgress(raw.progress);

  return {
    id: raw.id || generateId(),
    title,
    author: typeof raw.author === "string" ? raw.author.trim() : "Unknown Author",
    genre: typeof raw.genre === "string" && raw.genre.trim() ? raw.genre.trim() : "General",
    status,
    progress,
    coverUrl: isSafeImageUrl(raw.coverUrl) ? raw.coverUrl.trim() : "",
    description: typeof raw.description === "string" ? raw.description.trim() : (KNOWN_DESCRIPTIONS[title] || ""),
    notes: typeof raw.notes === "string" ? raw.notes : "",
    quote: typeof raw.quote === "string" ? raw.quote : "",
    isFavourite: Boolean(raw.isFavourite),
    isbn: normalizeIsbn(raw.isbn),
    openLibraryKey: typeof raw.openLibraryKey === "string" ? raw.openLibraryKey.trim() : "",
    publishYear: Number.isFinite(Number(raw.publishYear)) && Number(raw.publishYear) > 0
      ? Math.round(Number(raw.publishYear))
      : null,
    publisher: typeof raw.publisher === "string" ? raw.publisher.trim() : "",
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
    completedAt: typeof raw.completedAt === "string" ? raw.completedAt : null
  };
}

function loadBooks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      books = SAMPLE_BOOKS.map((book) => ({ ...book }));
      saveBooks();
      return;
    }

    const parsed = JSON.parse(saved);
    books = Array.isArray(parsed) ? parsed.map(normalizeBook) : [];
  } catch (error) {
    console.warn("Could not read LocalStorage. Using sample books.", error);
    books = SAMPLE_BOOKS.map((book) => ({ ...book }));
  }
}

function saveBooks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch (error) {
    console.warn("Could not save to LocalStorage.", error);
    showToast("Browser storage is unavailable. Changes may not persist.");
  }
}

// ==================== UTILITIES ====================

function generateId() {
  return "book-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
}

function clampProgress(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function isSafeImageUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed);
}

function normalizeIsbn(value) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value).replace(/[-\s]/g, "").toUpperCase();
}

function isLikelyIsbn(query) {
  const cleaned = normalizeIsbn(query);
  return /^\d{9}[\dX]$/.test(cleaned) || /^\d{13}$/.test(cleaned);
}

function pickBestIsbn(isbnList) {
  if (!Array.isArray(isbnList) || isbnList.length === 0) return "";
  const cleaned = isbnList.map(normalizeIsbn).filter((code) => /^\d{9}[\dX]$/.test(code) || /^\d{13}$/.test(code));
  const isbn13 = cleaned.find((code) => code.length === 13);
  return isbn13 || cleaned[0] || normalizeIsbn(isbnList[0]);
}

function buildOpenLibraryCoverUrl(coverId) {
  const num = Number(coverId);
  if (!Number.isInteger(num) || num <= 0) return "";
  return `${OPEN_LIBRARY_COVER_BASE}${num}-L.jpg`;
}

function suggestGenreFromSubjects(subjects) {
  if (!Array.isArray(subjects) || subjects.length === 0) return "";
  const joined = subjects.slice(0, 12).join(" | ").toLowerCase();
  const genreRules = [
    ["Self-Help", ["self-help", "self help", "habits", "productivity", "personal growth", "success"]],
    ["Fantasy", ["fantasy", "magic", "wizards", "dragons", "middle earth"]],
    ["Science Fiction", ["science fiction", "sci-fi", "dystopian", "space opera"]],
    ["Mystery", ["mystery", "detective", "thriller", "crime", "suspense"]],
    ["History", ["history", "historical", "world war", "civilization", "ancient"]],
    ["Biography", ["biography", "autobiography", "memoir"]],
    ["Psychology", ["psychology", "mental health", "behavioral", "cognitive"]],
    ["Philosophy", ["philosophy", "ethics", "stoicism"]],
    ["Science", ["science", "physics", "biology", "astronomy", "nature"]],
    ["Fiction", ["fiction", "novel", "literature"]],
    ["Non-Fiction", ["nonfiction", "non-fiction", "essays", "business"]]
  ];

  for (const [label, keywords] of genreRules) {
    if (keywords.some((word) => joined.includes(word))) {
      return label;
    }
  }
  return "";
}

/**
 * Check if a candidate book already exists in the user's personal library.
 * Priority: 1) ISBN, 2) Open Library work identifier, 3) Exact title + author.
 */
function findDuplicateBook(candidate, excludeId = "") {
  const candIsbn = normalizeIsbn(candidate.isbn);
  const candKey = (candidate.openLibraryKey || "").trim();
  const candTitle = (candidate.title || "").trim().toLowerCase();
  const candAuthor = (candidate.author || "").trim().toLowerCase();

  return books.find((existing) => {
    if (excludeId && existing.id === excludeId) return false;

    const existingIsbn = normalizeIsbn(existing.isbn);
    if (candIsbn && existingIsbn && candIsbn === existingIsbn) {
      return true;
    }

    const existingKey = (existing.openLibraryKey || "").trim();
    if (candKey && existingKey && candKey === existingKey) {
      return true;
    }

    if (
      candTitle &&
      candAuthor &&
      existing.title.trim().toLowerCase() === candTitle &&
      existing.author.trim().toLowerCase() === candAuthor
    ) {
      return true;
    }

    return false;
  }) || null;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getJacketPalette(seed) {
  let hash = 0;
  const str = String(seed || "");
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return JACKET_PALETTES[Math.abs(hash) % JACKET_PALETTES.length];
}

function getUniqueGenres() {
  const genres = new Set(books.map((book) => book.genre).filter(Boolean));
  return Array.from(genres).sort((a, b) => a.localeCompare(b));
}

function getBookSummaryText(book) {
  if (book.description) return book.description;
  if (book.notes && book.notes.trim()) {
    const trimmed = book.notes.trim();
    return trimmed.length > 180 ? trimmed.slice(0, 177) + "..." : trimmed;
  }
  if (book.status === "Completed") {
    return `${book.genre} volume by ${book.author}, completed in your reading log.`;
  }
  if (book.status === "Currently Reading") {
    return `${book.genre} volume by ${book.author}, currently at ${clampProgress(book.progress)}% progress.`;
  }
  return `${book.genre} volume by ${book.author}, saved in your Want to Read queue.`;
}

function formatRecordedDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function getBookmarkSvg(filled) {
  return filled
    ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"></path></svg>`
    : `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"></path></svg>`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

/**
 * Render either the user's cover image (with automatic fallback on error)
 * or a tailored editorial hardcover jacket.
 */
function renderCoverMarkup(book, sizeClass = "") {
  const safeTitle = escapeHtml(book.title || "Untitled");
  const safeAuthor = escapeHtml(book.author || "Author");
  const safeGenre = escapeHtml(book.genre || "Library");
  const palette = getJacketPalette((book.title || "") + (book.genre || ""));
  const jacketHtml = `
    <div class="cover-jacket ${sizeClass}" style="background: ${palette};">
      <span class="jacket-genre">${safeGenre}</span>
      <div class="jacket-center">
        <div class="jacket-rule"></div>
        <p class="jacket-title">${safeTitle}</p>
      </div>
      <p class="jacket-author">${safeAuthor}</p>
    </div>
  `;

  if (isSafeImageUrl(book.coverUrl)) {
    const safeUrl = escapeHtml(book.coverUrl.trim());
    return `
      <div class="book-cover-art">
        <img src="${safeUrl}" alt="Cover of ${safeTitle}" loading="lazy" data-fallback-cover="true" />
        <div class="cover-fallback hidden">${jacketHtml}</div>
      </div>
    `;
  }

  return `<div class="book-cover-art">${jacketHtml}</div>`;
}

/**
 * Attach error listeners so any unreachable external cover URL cleanly
 * falls back to its editorial hardcover jacket.
 */
function bindCoverFallbacks(container = document) {
  container.querySelectorAll('img[data-fallback-cover="true"]').forEach((img) => {
    if (img.dataset.bound === "true") return;
    img.dataset.bound = "true";
    img.addEventListener("error", () => {
      img.classList.add("hidden");
      const fallback = img.nextElementSibling;
      if (fallback) fallback.classList.remove("hidden");
    });
  });
}

// ==================== SHARED POSTER CARD ====================

function renderPosterCard(book) {
  const safeId = escapeHtml(book.id);
  const safeTitle = escapeHtml(book.title);
  const safeAuthor = escapeHtml(book.author);
  const progress = clampProgress(book.progress);
  const statusLabel = book.status === "Currently Reading"
    ? `${progress}% read`
    : book.status;

  const progressStrip = progress > 0 && book.status !== "Completed"
    ? `<div class="poster-progress-strip" aria-hidden="true"><span style="width: ${progress}%"></span></div>`
    : "";

  return `
    <article class="poster-card" data-id="${safeId}">
      <div class="poster-cover-wrap" data-action="details" data-id="${safeId}" tabindex="0" role="button" aria-label="View details for ${safeTitle}">
        ${renderCoverMarkup(book)}
        ${progressStrip}
        <div class="poster-overlay">
          <div class="poster-overlay-top">
            <button
              type="button"
              class="overlay-icon-btn ${book.isFavourite ? "active" : ""}"
              data-action="toggle-favourite"
              data-id="${safeId}"
              aria-label="${book.isFavourite ? "Remove from favourites" : "Add to favourites"}"
              title="${book.isFavourite ? "Remove from favourites" : "Add to favourites"}"
            >
              ${getBookmarkSvg(book.isFavourite)}
            </button>
          </div>
          <span class="poster-overlay-status">${escapeHtml(statusLabel)}</span>
          <h3 class="poster-overlay-title">${safeTitle}</h3>
          <p class="poster-overlay-author">${safeAuthor}</p>
          <div class="poster-overlay-actions">
            <button type="button" class="poster-action-btn primary" data-action="details" data-id="${safeId}">Details</button>
            <button type="button" class="poster-action-btn" data-action="edit" data-id="${safeId}">Edit</button>
          </div>
        </div>
      </div>
      <div class="poster-caption">
        <p class="poster-caption-title">${safeTitle}</p>
        <p class="poster-caption-meta">${safeAuthor}</p>
      </div>
    </article>
  `;
}

// ==================== HONEST LIBRARY-BASED COLLECTIONS ====================

function getFeaturedBook() {
  if (books.length === 0) return null;
  const reading = books
    .filter((b) => b.status === "Currently Reading")
    .sort((a, b) => b.progress - a.progress);
  if (reading.length > 0) return reading[0];

  const favourite = books.find((b) => b.isFavourite);
  if (favourite) return favourite;

  return books[0];
}

function getRecommendedFromLibrary() {
  // Strictly real books already inside the user's library — never fabricated
  const tasteGenres = new Set(
    books
      .filter((b) => b.isFavourite || b.status === "Completed")
      .map((b) => b.genre.toLowerCase())
  );

  if (tasteGenres.size === 0) return [];

  return books.filter(
    (b) => b.status !== "Completed" && tasteGenres.has(b.genre.toLowerCase())
  );
}

// ==================== PAGE 1: HOME (FEATURED + CAROUSELS) ====================

function renderHomePage() {
  renderFeaturedHero();
  renderHomeShelves();
  ensureCatalogShelvesLoaded();
}

function renderFeaturedHero() {
  const featured = getFeaturedBook();

  if (!featured) {
    featuredHero.innerHTML = `
      <div class="hero-bg-image"></div>
      <div class="hero-gradient-overlay"></div>
      <div class="hero-empty">
        <p class="hero-eyebrow">ReadLog Library</p>
        <h1>Every great read deserves a stage.</h1>
        <p>Add your first book to feature it here and begin building your personal collection.</p>
        <div class="hero-actions">
          <button type="button" class="btn btn-white" data-action="open-add">Add to My Books</button>
          <button type="button" class="btn btn-secondary-hero" data-action="restore-samples">Restore Sample Library</button>
        </div>
      </div>
    `;
    const emptyBgEl = featuredHero.querySelector(".hero-bg-image");
    if (emptyBgEl) emptyBgEl.style.backgroundImage = `url("${DEFAULT_HERO_ARTWORK}")`;
    return;
  }

  const safeId = escapeHtml(featured.id);
  const statusClass = featured.status === "Currently Reading"
    ? "is-reading"
    : featured.status === "Completed"
      ? "is-completed"
      : "";
  const description = getBookSummaryText(featured);
  const progress = clampProgress(featured.progress);
  const heroImageUrl = getHeroImageUrl(featured);
  const isSaved = Boolean(featured.isFavourite);

  featuredHero.innerHTML = `
    <div class="hero-bg-image" role="img" aria-label="Atmospheric artwork for ${escapeHtml(featured.title)}"></div>
    <div class="hero-gradient-overlay"></div>

    <div class="hero-content">
      <div class="hero-copy">
        <p class="hero-eyebrow">Featured Read</p>
        <h1 class="hero-title">${escapeHtml(featured.title)}</h1>

        <div class="hero-meta-row">
          <span class="hero-author">${escapeHtml(featured.author)}</span>
          <span class="hero-meta-dot" aria-hidden="true">/</span>
          <span class="hero-genre">${escapeHtml(featured.genre)}</span>
          <span class="hero-status ${statusClass}">${escapeHtml(featured.status)}</span>
        </div>

        <p class="hero-description">${escapeHtml(description)}</p>

        ${featured.status === "Currently Reading" ? `
          <div class="hero-progress">
            <div class="hero-progress-label">
              <span>Reading Progress</span>
              <strong>${progress}%</strong>
            </div>
            <div class="progress-bar-track" role="progressbar" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-bar-fill" style="width: ${progress}%"></div>
            </div>
          </div>
        ` : ""}

        <div class="hero-actions">
          <button type="button" class="btn btn-white" data-action="details" data-id="${safeId}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
            </svg>
            <span>Read More</span>
          </button>

          <button
            type="button"
            class="btn btn-secondary-hero ${isSaved ? "is-saved" : ""}"
            data-action="toggle-favourite"
            data-id="${safeId}"
          >
            ${isSaved
              ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg><span>In My Books</span>`
              : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg><span>Add to My Books</span>`}
          </button>
        </div>
      </div>
    </div>
  `;

  const bgEl = featuredHero.querySelector(".hero-bg-image");
  if (bgEl) bgEl.style.backgroundImage = `url("${heroImageUrl.replace(/"/g, '\\"')}")`;
}

function renderShelfSection(id, title, subtitle, list, emptyText, emptyActionLabel, emptyActionType) {
  const hasBooks = list.length > 0;

  return `
    <section class="shelf-section" aria-labelledby="shelf-${id}">
      <div class="shelf-header">
        <div class="shelf-title-wrap">
          <h2 class="shelf-title" id="shelf-${id}">${escapeHtml(title)}</h2>
          <p class="shelf-subtitle">${escapeHtml(subtitle)}</p>
        </div>
        ${hasBooks ? `
          <div class="shelf-controls">
            <button type="button" class="carousel-btn" data-scroll-target="track-${id}" data-direction="-1" aria-label="Scroll ${escapeHtml(title)} left">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
                <path d="m15 6-6 6 6 6"></path>
              </svg>
            </button>
            <button type="button" class="carousel-btn" data-scroll-target="track-${id}" data-direction="1" aria-label="Scroll ${escapeHtml(title)} right">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
                <path d="m9 6 6 6-6 6"></path>
              </svg>
            </button>
          </div>
        ` : ""}
      </div>

      ${hasBooks ? `
        <div class="carousel-viewport">
          <div class="carousel-track" id="track-${id}">
            ${list.map(renderPosterCard).join("")}
          </div>
        </div>
      ` : `
        <div class="shelf-empty">
          <p>${escapeHtml(emptyText)}</p>
          ${emptyActionLabel ? `<button type="button" class="btn btn-outline btn-sm" data-action="${emptyActionType}">${escapeHtml(emptyActionLabel)}</button>` : ""}
        </div>
      `}
    </section>
  `;
}

// ==================== OPEN LIBRARY CATALOG SHELVES (HOME) ====================

function readCatalogCache() {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    console.warn("Could not read Open Library shelf cache.", error);
    return {};
  }
}

function writeCatalogCache(shelfId, items) {
  try {
    const cache = readCatalogCache();
    cache[shelfId] = {
      items,
      fetchedAt: Date.now()
    };
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.warn("Could not save Open Library shelf cache.", error);
  }
}

function ensureCatalogShelvesLoaded() {
  const cache = readCatalogCache();
  const now = Date.now();
  let updatedFromCache = false;

  HOME_CATALOG_SHELVES.forEach((shelf) => {
    const state = catalogShelvesState[shelf.id];
    if (!state || state.loading) return;

    // Already populated fresh in memory
    if (state.items.length > 0 && now - state.fetchedAt < CATALOG_CACHE_TTL_MS) {
      return;
    }

    // Try reading valid entry from separate LocalStorage cache
    const cached = cache[shelf.id];
    if (
      cached &&
      Array.isArray(cached.items) &&
      cached.items.length > 0 &&
      typeof cached.fetchedAt === "number" &&
      now - cached.fetchedAt < CATALOG_CACHE_TTL_MS
    ) {
      state.items = cached.items;
      state.fetchedAt = cached.fetchedAt;
      state.error = "";
      updatedFromCache = true;
      return;
    }

    fetchCatalogShelf(shelf);
  });

  if (updatedFromCache && activePage === "home") {
    renderHomeShelves();
  }
}

async function fetchCatalogShelf(shelf, forceRefresh = false) {
  const state = catalogShelvesState[shelf.id];
  if (!state) return;

  if (!forceRefresh && state.loading) return;

  state.loading = true;
  state.error = "";
  if (activePage === "home") {
    renderHomeShelves();
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ONLINE_SEARCH_TIMEOUT_MS);

  try {
    const params = new URLSearchParams({
      q: shelf.query,
      sort: shelf.sort,
      limit: String(shelf.limit),
      fields: OPEN_LIBRARY_FIELDS
    });

    const response = await fetch(`${OPEN_LIBRARY_SEARCH_URL}?${params.toString()}`, {
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`Open Library responded with status ${response.status}.`);
    }

    const data = await response.json();
    const docs = Array.isArray(data.docs) ? data.docs : [];

    // Deduplicate within the same shelf by work key or title+author
    const seen = new Set();
    const mapped = [];
    for (const doc of docs) {
      const item = mapOpenLibraryDoc(doc);
      const dedupeKey = item.openLibraryKey || `${item.title.toLowerCase()}::${item.author.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      mapped.push(item);
    }

    state.items = mapped;
    state.fetchedAt = Date.now();
    state.error = "";
    if (mapped.length > 0) {
      writeCatalogCache(shelf.id, mapped);
    }
  } catch (error) {
    state.items = [];
    state.error = error.name === "AbortError"
      ? "Loading timed out. Please retry in a moment."
      : "Unable to load titles from Open Library right now.";
  } finally {
    clearTimeout(timeoutId);
    state.loading = false;
    if (activePage === "home") {
      renderHomeShelves();
    }
  }
}

function renderCatalogPosterCard(item, shelfId, index) {
  const safeTitle = escapeHtml(item.title);
  const safeAuthor = escapeHtml(item.author);
  const safeShelf = escapeHtml(shelfId);
  const duplicate = findDuplicateBook(item);
  const coverBook = {
    title: item.title,
    author: item.author,
    genre: item.suggestedGenre || "Open Library",
    coverUrl: item.coverUrl
  };

  return `
    <article class="poster-card">
      <div
        class="poster-cover-wrap"
        data-action="catalog-details"
        data-shelf-id="${safeShelf}"
        data-item-index="${index}"
        tabindex="0"
        role="button"
        aria-label="View details for ${safeTitle}"
      >
        ${renderCoverMarkup(coverBook)}
        <div class="poster-overlay">
          <span class="poster-overlay-status">${item.publishYear ? escapeHtml(String(item.publishYear)) : "Open Library"}</span>
          <h3 class="poster-overlay-title">${safeTitle}</h3>
          <p class="poster-overlay-author">${safeAuthor}</p>
          <div class="poster-overlay-actions">
            <button
              type="button"
              class="poster-action-btn primary"
              data-action="catalog-details"
              data-shelf-id="${safeShelf}"
              data-item-index="${index}"
            >Details</button>
            ${duplicate
              ? `<button type="button" class="poster-action-btn" disabled>In Library</button>`
              : `<button type="button" class="poster-action-btn" data-action="catalog-add" data-shelf-id="${safeShelf}" data-item-index="${index}">+ Add</button>`}
          </div>
        </div>
      </div>
      <div class="poster-caption">
        <p class="poster-caption-title">${safeTitle}</p>
        <p class="poster-caption-meta">${safeAuthor}</p>
      </div>
    </article>
  `;
}

function renderCatalogSkeletons(count = 7) {
  return Array.from({ length: count })
    .map(() => `
      <div class="poster-skeleton" aria-hidden="true">
        <div class="skeleton-cover"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    `)
    .join("");
}

function renderCatalogShelfSection(shelf) {
  const state = catalogShelvesState[shelf.id] || { items: [], loading: false, error: "" };
  const hasItems = state.items.length > 0;

  let bodyHtml = "";
  if (state.loading) {
    bodyHtml = `
      <div class="carousel-viewport" aria-busy="true" aria-label="Loading ${escapeHtml(shelf.title)}">
        <div class="carousel-track">
          ${renderCatalogSkeletons(7)}
        </div>
      </div>
    `;
  } else if (state.error) {
    bodyHtml = `
      <div class="shelf-empty shelf-error">
        <p>${escapeHtml(state.error)}</p>
        <button type="button" class="btn btn-outline btn-sm" data-action="retry-catalog-shelf" data-shelf-id="${escapeHtml(shelf.id)}">Retry</button>
      </div>
    `;
  } else if (hasItems) {
    bodyHtml = `
      <div class="carousel-viewport">
        <div class="carousel-track" id="track-${escapeHtml(shelf.id)}">
          ${state.items.map((item, idx) => renderCatalogPosterCard(item, shelf.id, idx)).join("")}
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="shelf-empty">
        <p>No catalogue titles available right now.</p>
        <button type="button" class="btn btn-outline btn-sm" data-action="retry-catalog-shelf" data-shelf-id="${escapeHtml(shelf.id)}">Refresh</button>
      </div>
    `;
  }

  return `
    <section class="shelf-section" aria-labelledby="shelf-${escapeHtml(shelf.id)}">
      <div class="shelf-header">
        <div class="shelf-title-wrap">
          <h2 class="shelf-title" id="shelf-${escapeHtml(shelf.id)}">${escapeHtml(shelf.title)}</h2>
          <span class="shelf-source-tag">${escapeHtml(shelf.badge)}</span>
          <p class="shelf-subtitle">${escapeHtml(shelf.subtitle)}</p>
        </div>
        ${hasItems && !state.loading ? `
          <div class="shelf-controls">
            <button type="button" class="carousel-btn" data-scroll-target="track-${escapeHtml(shelf.id)}" data-direction="-1" aria-label="Scroll ${escapeHtml(shelf.title)} left">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
                <path d="m15 6-6 6 6 6"></path>
              </svg>
            </button>
            <button type="button" class="carousel-btn" data-scroll-target="track-${escapeHtml(shelf.id)}" data-direction="1" aria-label="Scroll ${escapeHtml(shelf.title)} right">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
                <path d="m9 6 6 6-6 6"></path>
              </svg>
            </button>
          </div>
        ` : ""}
      </div>
      ${bodyHtml}
    </section>
  `;
}

function renderHomeShelves() {
  const continueReading = books
    .filter((b) => b.status === "Currently Reading")
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "") || b.progress - a.progress);

  const recommended = getRecommendedFromLibrary();
  const favourites = books.filter((b) => b.isFavourite);

  const recentlyCompleted = books
    .filter((b) => b.status === "Completed")
    .sort((a, b) => (b.completedAt || b.updatedAt || "").localeCompare(a.completedAt || a.updatedAt || ""));

  // Exact requested homepage order:
  // Hero -> Trending -> Popular This Week -> Editor's Picks ->
  // Continue Reading -> Recommended For You -> My Favourites -> Recently Completed
  homeShelves.innerHTML = [
    ...HOME_CATALOG_SHELVES.map(renderCatalogShelfSection),
    renderShelfSection(
      "continue",
      "Continue Reading",
      continueReading.length ? `${continueReading.length} active` : "From your library",
      continueReading,
      "No books are currently in progress. Set a book's status to Currently Reading in My Books.",
      "Open My Books",
      "go-library"
    ),
    renderShelfSection(
      "recommended",
      "Recommended For You",
      recommended.length ? "In-library matches based on genres you have finished or favourited" : "Genre matches from your own library",
      recommended,
      "Add unread books matching the genres of your Completed or Favourite books to see honest suggestions here.",
      "Browse Discover",
      "go-discover"
    ),
    renderShelfSection(
      "favourites",
      "My Favourites",
      favourites.length ? `${favourites.length} bookmarked` : "Your saved highlights",
      favourites,
      "Bookmark any book from its cover card or details view to feature it here.",
      "",
      ""
    ),
    renderShelfSection(
      "completed",
      "Recently Completed",
      recentlyCompleted.length ? `${recentlyCompleted.length} finished` : "Completed volumes",
      recentlyCompleted,
      "Books you mark as Completed will appear here automatically.",
      "",
      ""
    )
  ].join("");

  bindCoverFallbacks(homeShelves);
  updateAllCarouselButtons();
}

function updateCarouselButtonsForTrack(track) {
  if (!track) return;
  const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth - 2);
  const prevBtn = document.querySelector(`.carousel-btn[data-scroll-target="${track.id}"][data-direction="-1"]`);
  const nextBtn = document.querySelector(`.carousel-btn[data-scroll-target="${track.id}"][data-direction="1"]`);

  if (prevBtn) prevBtn.disabled = track.scrollLeft <= 2;
  if (nextBtn) nextBtn.disabled = track.scrollLeft >= maxScroll;
}

function updateAllCarouselButtons() {
  document.querySelectorAll(".carousel-track").forEach((track) => {
    updateCarouselButtonsForTrack(track);
    if (track.dataset.scrollBound !== "true") {
      track.dataset.scrollBound = "true";
      track.addEventListener("scroll", () => updateCarouselButtonsForTrack(track), { passive: true });
    }
  });
}

// ==================== PAGE 2: DISCOVER ====================

function renderDiscoverPage() {
  const genres = getUniqueGenres();

  if (discoverGenre !== "all" && !genres.includes(discoverGenre)) {
    discoverGenre = "all";
  }

  discoverGenreChips.innerHTML = [
    `<button type="button" class="chip ${discoverGenre === "all" ? "active" : ""}" data-discover-genre="all" role="tab" aria-selected="${discoverGenre === "all"}">All Genres</button>`,
    ...genres.map((genre) => {
      const safeGenre = escapeHtml(genre);
      const active = discoverGenre === genre;
      return `<button type="button" class="chip ${active ? "active" : ""}" data-discover-genre="${safeGenre}" role="tab" aria-selected="${active}">${safeGenre}</button>`;
    })
  ].join("");

  const query = discoverQuery.trim().toLowerCase();
  const filtered = books.filter((book) => {
    const matchesGenre = discoverGenre === "all" || book.genre === discoverGenre;
    const matchesQuery =
      query === "" ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.genre.toLowerCase().includes(query);
    return matchesGenre && matchesQuery;
  });

  if (filtered.length === 0) {
    discoverContent.innerHTML = `
      <div class="empty-panel">
        <h3>${books.length === 0 ? "Your library is empty" : "No books match your search"}</h3>
        <p>${books.length === 0 ? "Add books to your catalog to explore them visually by genre." : "Try clearing the search query or choosing another genre."}</p>
        <button type="button" class="btn btn-outline" data-action="${books.length === 0 ? "open-add" : "clear-discover"}">
          ${books.length === 0 ? "Add Book" : "Clear Filters"}
        </button>
      </div>
    `;
    return;
  }

  if (discoverGenre === "all" && query === "") {
    const grouped = {};
    filtered.forEach((book) => {
      if (!grouped[book.genre]) grouped[book.genre] = [];
      grouped[book.genre].push(book);
    });

    discoverContent.innerHTML = Object.keys(grouped)
      .sort((a, b) => a.localeCompare(b))
      .map((genre) => {
        const list = grouped[genre];
        return `
          <div class="discover-genre-group">
            <h2 class="discover-group-heading">
              ${escapeHtml(genre)}
              <span>${list.length} ${list.length === 1 ? "title" : "titles"}</span>
            </h2>
            <div class="discover-grid">
              ${list.map(renderPosterCard).join("")}
            </div>
          </div>
        `;
      })
      .join("");
  } else {
    discoverContent.innerHTML = `
      <div class="discover-grid">
        ${filtered.map(renderPosterCard).join("")}
      </div>
    `;
  }

  bindCoverFallbacks(discoverContent);
}

// ==================== PAGE 3: MY BOOKS (MANAGEMENT) ====================

function renderLibraryPage() {
  const genres = getUniqueGenres();

  if (libraryGenre !== "all" && !genres.includes(libraryGenre)) {
    libraryGenre = "all";
  }

  libraryGenreSelect.innerHTML = [
    `<option value="all">All Genres</option>`,
    ...genres.map((genre) => `<option value="${escapeHtml(genre)}" ${libraryGenre === genre ? "selected" : ""}>${escapeHtml(genre)}</option>`)
  ].join("");

  libraryStatusFilters.forEach((chip) => {
    const isActive = chip.dataset.statusFilter === libraryStatus;
    chip.classList.toggle("active", isActive);
    chip.setAttribute("aria-selected", String(isActive));
  });

  const query = libraryQuery.trim().toLowerCase();
  const filtered = books.filter((book) => {
    const matchesGenre = libraryGenre === "all" || book.genre === libraryGenre;
    const matchesStatus =
      libraryStatus === "all" ||
      (libraryStatus === "favourites" ? book.isFavourite : book.status === libraryStatus);
    const matchesQuery =
      query === "" ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.genre.toLowerCase().includes(query) ||
      (book.notes || "").toLowerCase().includes(query);

    return matchesGenre && matchesStatus && matchesQuery;
  });

  librarySummaryText.textContent =
    books.length === 1
      ? "1 volume in your personal reading catalog."
      : `${books.length} volumes in your personal reading catalog. Showing ${filtered.length}.`;

  if (filtered.length === 0) {
    libraryGrid.innerHTML = "";
    libraryEmptyState.classList.remove("hidden");

    if (books.length === 0) {
      libraryEmptyTitle.textContent = "Your catalog is empty";
      libraryEmptyMessage.textContent = "Add your first book to track progress, notes, and favourite quotes.";
      libraryEmptyActionBtn.textContent = "Add Your First Book";
      libraryEmptyActionBtn.dataset.action = "open-add";
    } else {
      libraryEmptyTitle.textContent = "No matching books";
      libraryEmptyMessage.textContent = "Try adjusting your search keywords, genre, or reading status filter.";
      libraryEmptyActionBtn.textContent = "Clear Filters";
      libraryEmptyActionBtn.dataset.action = "clear-library";
    }
    return;
  }

  libraryEmptyState.classList.add("hidden");

  libraryGrid.innerHTML = filtered
    .map((book) => {
      const safeId = escapeHtml(book.id);
      const safeTitle = escapeHtml(book.title);
      const progress = clampProgress(book.progress);

      return `
        <article class="manage-card" data-id="${safeId}">
          <div class="manage-cover" data-action="details" data-id="${safeId}" role="button" tabindex="0" aria-label="View details for ${safeTitle}">
            ${renderCoverMarkup(book, "compact")}
          </div>

          <div class="manage-body">
            <div class="manage-header">
              <div style="min-width: 0;">
                <button type="button" class="manage-title-btn" data-action="details" data-id="${safeId}">${safeTitle}</button>
                <p class="manage-author">by ${escapeHtml(book.author)}</p>
                <span class="manage-genre">${escapeHtml(book.genre)}</span>
              </div>

              <button
                type="button"
                class="fav-toggle-btn ${book.isFavourite ? "active" : ""}"
                data-action="toggle-favourite"
                data-id="${safeId}"
                aria-label="${book.isFavourite ? "Remove from favourites" : "Add to favourites"}"
                title="${book.isFavourite ? "Remove from favourites" : "Add to favourites"}"
              >
                ${getBookmarkSvg(book.isFavourite)}
              </button>
            </div>

            <div class="manage-controls">
              <div class="manage-status-row">
                <select class="inline-status-select" data-action="inline-status" data-id="${safeId}" aria-label="Reading status for ${safeTitle}">
                  <option value="Want to Read" ${book.status === "Want to Read" ? "selected" : ""}>Want to Read</option>
                  <option value="Currently Reading" ${book.status === "Currently Reading" ? "selected" : ""}>Currently Reading</option>
                  <option value="Completed" ${book.status === "Completed" ? "selected" : ""}>Completed</option>
                </select>
                <span class="inline-progress-label" id="progress-label-${safeId}">${progress}%</span>
              </div>

              <input
                type="range"
                class="inline-progress-range"
                min="0"
                max="100"
                step="1"
                value="${progress}"
                data-action="inline-progress"
                data-id="${safeId}"
                aria-label="Reading progress percentage for ${safeTitle}"
              />
            </div>

            <div class="manage-actions">
              <button type="button" class="manage-action-btn" data-action="details" data-id="${safeId}">Details</button>
              <button type="button" class="manage-action-btn" data-action="edit" data-id="${safeId}">Edit</button>
              <button type="button" class="manage-action-btn delete" data-action="delete" data-id="${safeId}">Delete</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  bindCoverFallbacks(libraryGrid);
}

// ==================== PAGE 4: READING HISTORY ====================

function renderHistoryPage() {
  const completed = books
    .filter((b) => b.status === "Completed")
    .sort((a, b) => (b.completedAt || b.updatedAt || "").localeCompare(a.completedAt || a.updatedAt || ""));

  const inProgress = books
    .filter((b) => b.status === "Currently Reading")
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "") || b.progress - a.progress);

  if (completed.length === 0 && inProgress.length === 0) {
    historyContent.innerHTML = `
      <div class="empty-panel">
        <h3>No reading history recorded yet</h3>
        <p>Start reading a book or mark a title as Completed in My Books to build your real reading record.</p>
        <button type="button" class="btn btn-outline" data-action="go-library">Go to My Books</button>
      </div>
    `;
    return;
  }

  const renderRow = (book, dateLabelPrefix) => {
    const safeId = escapeHtml(book.id);
    const formattedDate = formatRecordedDate(book.completedAt || book.updatedAt);
    const dateText = formattedDate ? `${dateLabelPrefix} ${formattedDate}` : "In your library";

    return `
      <article class="history-item" data-action="details" data-id="${safeId}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(book.title)}">
        <div class="history-cover">
          ${renderCoverMarkup(book, "compact")}
        </div>
        <div class="history-meta">
          <h3 class="history-title">${escapeHtml(book.title)}</h3>
          <p class="history-sub">${escapeHtml(book.author)} &middot; ${escapeHtml(book.genre)}</p>
        </div>
        <div class="history-right">
          <span class="history-progress">${book.status === "Completed" ? "Completed" : `${clampProgress(book.progress)}% read`}</span>
          <span class="history-date">${escapeHtml(dateText)}</span>
        </div>
      </article>
    `;
  };

  historyContent.innerHTML = `
    ${inProgress.length > 0 ? `
      <div class="history-group">
        <div class="history-group-header">
          <h2>Currently In Progress</h2>
          <span>${inProgress.length} ${inProgress.length === 1 ? "book" : "books"}</span>
        </div>
        <div class="history-list">
          ${inProgress.map((book) => renderRow(book, "Updated")).join("")}
        </div>
      </div>
    ` : ""}

    ${completed.length > 0 ? `
      <div class="history-group">
        <div class="history-group-header">
          <h2>Completed Books</h2>
          <span>${completed.length} ${completed.length === 1 ? "book" : "books"}</span>
        </div>
        <div class="history-list">
          ${completed.map((book) => renderRow(book, "Finished")).join("")}
        </div>
      </div>
    ` : ""}
  `;

  bindCoverFallbacks(historyContent);
}

// ==================== NAVIGATION & PAGE SWITCHING ====================

function updateHeaderStyle() {
  const isHome = activePage === "home";
  const isScrolled = window.scrollY > 40;
  document.body.classList.toggle("on-home", isHome);

  if (isHome && !isScrolled) {
    siteHeader.classList.add("transparent");
    siteHeader.classList.remove("scrolled");
  } else {
    siteHeader.classList.remove("transparent");
    siteHeader.classList.add("scrolled");
  }
}

function navigateTo(pageName) {
  if (!["home", "discover", "library", "history"].includes(pageName)) {
    pageName = "home";
  }
  activePage = pageName;

  pageViews.forEach((view) => {
    view.classList.toggle("hidden", view.dataset.pageView !== pageName);
  });

  navLinks.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageName);
  });

  mobileNavLinks.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageName);
  });

  // Close mobile nav drawer after selection
  mobileNavDrawer.classList.add("hidden");
  mobileNavToggle.setAttribute("aria-expanded", "false");

  renderActivePage();
  window.scrollTo({ top: 0, behavior: "smooth" });
  updateHeaderStyle();
}

function renderActivePage() {
  if (activePage === "home") {
    renderHomePage();
  } else if (activePage === "discover") {
    renderDiscoverPage();
  } else if (activePage === "library") {
    renderLibraryPage();
  } else if (activePage === "history") {
    renderHistoryPage();
  }
}

// ==================== BOOK DETAILS MODAL ====================

function openDetailsModal(bookId) {
  const book = books.find((b) => b.id === bookId);
  if (!book) return;

  const wasHidden = detailsModal.classList.contains("hidden");
  const prevScrollTop = wasHidden
    ? 0
    : detailsModal.querySelector(".details-modal-panel")?.scrollTop || 0;

  if (wasHidden) rememberFocus();

  activeDetailsId = book.id;
  const safeId = escapeHtml(book.id);
  const progress = clampProgress(book.progress);
  const description = getBookSummaryText(book);
  const statusClass = book.status === "Currently Reading"
    ? "is-reading"
    : book.status === "Completed"
      ? "is-completed"
      : "";

  detailsBody.innerHTML = `
    <div class="details-layout">
      <div class="details-cover-wrap">
        ${renderCoverMarkup(book, "large")}
      </div>

      <div class="details-info">
        <p class="eyebrow">Book Details</p>
        <h2 class="details-title" id="detailsTitle">${escapeHtml(book.title)}</h2>
        <p class="details-author">by ${escapeHtml(book.author)}</p>

        <div class="details-meta-strip">
          <span class="hero-status ${statusClass}">${escapeHtml(book.status)}</span>
          <span class="details-tag">${escapeHtml(book.genre)}</span>
          ${book.isFavourite ? `<span class="details-tag" style="border-color: var(--accent); color: var(--accent);">Favourite</span>` : ""}
        </div>

        <p class="details-description">${escapeHtml(description)}</p>

        ${(book.publishYear || book.publisher || book.isbn) ? `
          <p class="details-catalog-meta">
            ${[
              book.publishYear ? `Published ${escapeHtml(book.publishYear)}` : "",
              book.publisher ? escapeHtml(book.publisher) : "",
              book.isbn ? `ISBN ${escapeHtml(book.isbn)}` : ""
            ].filter(Boolean).join(" &middot; ")}
          </p>
        ` : ""}

        <div class="details-progress-box">
          <div class="details-progress-top">
            <span>Reading Progress</span>
            <strong id="detailsProgressValue">${progress}%</strong>
          </div>
          <div class="progress-bar-track">
            <div class="progress-bar-fill" id="detailsProgressBar" style="width: ${progress}%"></div>
          </div>
          <div class="details-progress-controls">
            <select class="inline-status-select" id="detailsStatusSelect" aria-label="Change reading status">
              <option value="Want to Read" ${book.status === "Want to Read" ? "selected" : ""}>Want to Read</option>
              <option value="Currently Reading" ${book.status === "Currently Reading" ? "selected" : ""}>Currently Reading</option>
              <option value="Completed" ${book.status === "Completed" ? "selected" : ""}>Completed</option>
            </select>
            <input type="range" id="detailsProgressRange" min="0" max="100" step="1" value="${progress}" aria-label="Adjust reading progress" />
          </div>
        </div>

        <div class="details-block">
          <p class="details-block-label">Personal Notes</p>
          ${book.notes && book.notes.trim()
            ? `<p class="details-notes-text">${escapeHtml(book.notes.trim())}</p>`
            : `<p class="details-placeholder">No personal notes recorded yet. Click Edit Book to add reflections.</p>`}
        </div>

        <div class="details-block">
          <p class="details-block-label">Favourite Quote</p>
          ${book.quote && book.quote.trim()
            ? `<blockquote class="details-quote">${escapeHtml(book.quote.trim())}</blockquote>`
            : `<p class="details-placeholder">No favourite quote saved yet.</p>`}
        </div>

        <div class="details-actions">
          <button type="button" class="btn btn-accent btn-sm" data-action="edit" data-id="${safeId}">Edit Book</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="toggle-favourite" data-id="${safeId}">
            ${book.isFavourite ? "Remove Favourite" : "Add to Favourites"}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" style="color: var(--danger);" data-action="delete" data-id="${safeId}">
            Delete Book
          </button>
        </div>
      </div>
    </div>
  `;

  bindCoverFallbacks(detailsBody);
  detailsModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  const panel = detailsModal.querySelector(".details-modal-panel");
  if (panel && prevScrollTop > 0) panel.scrollTop = prevScrollTop;

  const statusSelect = document.getElementById("detailsStatusSelect");
  const rangeInput = document.getElementById("detailsProgressRange");
  const progressValue = document.getElementById("detailsProgressValue");
  const progressBar = document.getElementById("detailsProgressBar");

  statusSelect.addEventListener("change", () => {
    updateBookStatus(book.id, statusSelect.value);
    openDetailsModal(book.id);
  });

  rangeInput.addEventListener("input", () => {
    const val = clampProgress(rangeInput.value);
    progressValue.textContent = `${val}%`;
    progressBar.style.width = `${val}%`;
  });

  rangeInput.addEventListener("change", () => {
    updateBookProgress(book.id, rangeInput.value);
    openDetailsModal(book.id);
  });
}

function closeDetailsModal() {
  activeDetailsId = null;
  detailsModal.classList.add("hidden");
  document.body.style.overflow = "";
  restoreFocus();
}

/**
 * Open the existing Details modal for a book from an Open Library homepage shelf.
 * Does NOT modify the user's library until they explicitly save via Add to My Books.
 */
function openCatalogDetailsModal(shelfId, index) {
  const state = catalogShelvesState[shelfId];
  const item = state?.items?.[index];
  const shelf = HOME_CATALOG_SHELVES.find((s) => s.id === shelfId);
  if (!item || !shelf) return;

  if (detailsModal.classList.contains("hidden")) rememberFocus();

  activeDetailsId = null;
  const duplicate = findDuplicateBook(item);
  const coverBook = {
    title: item.title,
    author: item.author,
    genre: item.suggestedGenre || "Open Library",
    coverUrl: item.coverUrl
  };

  const metaLine = [
    item.publishYear ? `First published ${escapeHtml(item.publishYear)}` : "",
    item.publisher ? escapeHtml(item.publisher) : "",
    item.isbn ? `ISBN ${escapeHtml(item.isbn)}` : ""
  ].filter(Boolean).join(" &middot; ");

  detailsBody.innerHTML = `
    <div class="details-layout">
      <div class="details-cover-wrap">
        ${renderCoverMarkup(coverBook, "large")}
      </div>

      <div class="details-info">
        <p class="eyebrow">${escapeHtml(shelf.title)} &middot; ${escapeHtml(shelf.badge)}</p>
        <h2 class="details-title" id="detailsTitle">${escapeHtml(item.title)}</h2>
        <p class="details-author">by ${escapeHtml(item.author)}</p>

        <div class="details-meta-strip">
          ${item.suggestedGenre ? `<span class="details-tag">${escapeHtml(item.suggestedGenre)}</span>` : ""}
          <span class="details-tag">Open Library Catalogue</span>
        </div>

        <p class="details-description">
          ${escapeHtml(shelf.subtitle)}
        </p>

        ${metaLine ? `<p class="details-catalog-meta">${metaLine}</p>` : ""}

        ${item.openLibraryKey ? `<p class="details-catalog-meta">Work ID: ${escapeHtml(item.openLibraryKey)}</p>` : ""}

        <div class="details-actions">
          ${duplicate
            ? `<button type="button" class="btn btn-outline btn-sm" disabled>Already in My Books</button>
               <button type="button" class="btn btn-accent btn-sm" data-action="details" data-id="${escapeHtml(duplicate.id)}">Open Saved Entry</button>`
            : `<button type="button" class="btn btn-accent btn-sm" data-action="catalog-add" data-shelf-id="${escapeHtml(shelfId)}" data-item-index="${index}">Add to My Books</button>`}
          <button type="button" class="btn btn-ghost btn-sm" id="catalogCloseBtn">Close</button>
        </div>
      </div>
    </div>
  `;

  bindCoverFallbacks(detailsBody);
  detailsModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  const closeBtn = document.getElementById("catalogCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", closeDetailsModal);
}

/**
 * Reuse the existing prefilled Add Book form for any Open Library catalog shelf item.
 */
function prefillFormFromCatalogItem(shelfId, index) {
  const item = catalogShelvesState[shelfId]?.items?.[index];
  if (!item) return;

  const duplicate = findDuplicateBook(item);
  if (duplicate) {
    showToast(`"${duplicate.title}" is already in your library`);
    return;
  }

  closeDetailsModal();
  rememberFocus();
  clearFormErrors();
  bookForm.reset();

  bookIdInput.value = "";
  bookTitleInput.value = item.title;
  bookAuthorInput.value = item.author;
  bookGenreInput.value = item.suggestedGenre || "";
  bookCoverUrlInput.value = item.coverUrl || "";
  bookIsbnInput.value = item.isbn || "";
  bookOpenLibraryKeyInput.value = item.openLibraryKey || "";
  bookPublishYearInput.value = item.publishYear || "";
  bookPublisherInput.value = item.publisher || "";
  bookStatusSelect.value = "Want to Read";
  setFormProgressUI(0);
  bookFavouriteCheckbox.checked = false;

  const metaBits = [
    item.publishYear ? String(item.publishYear) : "",
    item.publisher || "",
    item.isbn ? `ISBN ${item.isbn}` : ""
  ].filter(Boolean);
  prefillMetaText.textContent = metaBits.length > 0
    ? `${metaBits.join(" · ")} — review and save when ready.`
    : "Review the details and select your reading status before saving.";
  prefillBanner.classList.remove("hidden");

  bookModalTitle.textContent = "Add Book";
  saveBookBtn.textContent = "Save Book";
  addBookTabs.classList.remove("hidden");
  updateFormCoverPreview();
  bookModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  setModalTab("manual");
}

// ==================== ADD / EDIT FORM MODAL ====================

function setFormProgressUI(value) {
  const clean = clampProgress(value);
  bookProgressSlider.value = clean;
  bookProgressNumber.value = clean;
  progressValueDisplay.textContent = clean;
}

function updateFormCoverPreview() {
  const previewBook = {
    title: bookTitleInput.value.trim() || "Untitled",
    author: bookAuthorInput.value.trim() || "Author",
    genre: bookGenreInput.value.trim() || "Genre",
    coverUrl: bookCoverUrlInput.value.trim()
  };
  formCoverPreview.innerHTML = renderCoverMarkup(previewBook, "compact");
  bindCoverFallbacks(formCoverPreview);
}

function clearFormErrors() {
  titleError.textContent = "";
  authorError.textContent = "";
  genreError.textContent = "";
  bookTitleInput.classList.remove("input-invalid");
  bookAuthorInput.classList.remove("input-invalid");
  bookGenreInput.classList.remove("input-invalid");
  duplicateBanner.textContent = "";
  duplicateBanner.classList.add("hidden");
}

function setModalTab(tabName) {
  activeModalTab = tabName === "manual" ? "manual" : "search";
  const showSearch = activeModalTab === "search";

  tabSearchOnline.classList.toggle("active", showSearch);
  tabSearchOnline.setAttribute("aria-selected", String(showSearch));
  tabEnterManual.classList.toggle("active", !showSearch);
  tabEnterManual.setAttribute("aria-selected", String(!showSearch));

  onlineSearchPanel.classList.toggle("hidden", !showSearch);
  bookForm.classList.toggle("hidden", showSearch);

  if (showSearch) {
    setTimeout(() => onlineSearchInput.focus(), 40);
  } else {
    setTimeout(() => bookTitleInput.focus(), 40);
  }
}

// ==================== OPEN LIBRARY ONLINE SEARCH ====================

function mapOpenLibraryDoc(doc) {
  const title = typeof doc.title === "string" && doc.title.trim() ? doc.title.trim() : "Untitled";
  const author = Array.isArray(doc.author_name) && doc.author_name.length > 0
    ? doc.author_name.slice(0, 2).join(", ")
    : "Unknown Author";
  const publishYear = Number.isFinite(Number(doc.first_publish_year))
    ? Number(doc.first_publish_year)
    : null;
  const publisher = Array.isArray(doc.publisher) && doc.publisher.length > 0
    ? String(doc.publisher[0]).trim()
    : "";
  const isbn = pickBestIsbn(doc.isbn);
  const coverId = doc.cover_i || null;
  const coverUrl = buildOpenLibraryCoverUrl(coverId);
  const openLibraryKey = typeof doc.key === "string" ? doc.key.trim() : "";
  const suggestedGenre = suggestGenreFromSubjects(doc.subject);

  return {
    title,
    author,
    publishYear,
    publisher,
    isbn,
    coverId,
    coverUrl,
    openLibraryKey,
    suggestedGenre
  };
}

async function fetchOpenLibraryPage(query, page) {
  const trimmed = query.trim();
  if (!trimmed) {
    onlineSearchResults = [];
    onlineSearchTotal = 0;
    onlineSearchError = "";
    hasSearchedOnline = false;
    renderOnlineSearchUI();
    return;
  }

  // Cancel any previous in-flight search request
  if (onlineSearchController) {
    onlineSearchController.abort();
  }

  const controller = new AbortController();
  onlineSearchController = controller;
  const timeoutId = setTimeout(() => controller.abort(), ONLINE_SEARCH_TIMEOUT_MS);

  onlineSearchQuery = trimmed;
  onlineSearchPage = page;
  onlineSearchLoading = true;
  onlineSearchError = "";
  hasSearchedOnline = true;
  renderOnlineSearchUI();

  try {
    const buildUrl = (useIsbnParam) => {
      const params = new URLSearchParams({
        limit: String(ONLINE_SEARCH_PAGE_SIZE),
        page: String(page),
        fields: OPEN_LIBRARY_FIELDS
      });
      if (useIsbnParam) {
        params.set("isbn", normalizeIsbn(trimmed));
      } else {
        params.set("q", trimmed);
      }
      return `${OPEN_LIBRARY_SEARCH_URL}?${params.toString()}`;
    };

    const useIsbn = isLikelyIsbn(trimmed);
    let response = await fetch(buildUrl(useIsbn), { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Open Library responded with status ${response.status}.`);
    }

    let data = await response.json();

    // If strict ISBN parameter returned no matches, retry once via general search query
    if (useIsbn && (!Array.isArray(data.docs) || data.docs.length === 0)) {
      response = await fetch(buildUrl(false), { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Open Library responded with status ${response.status}.`);
      }
      data = await response.json();
    }

    if (controller !== onlineSearchController) return;

    const docs = Array.isArray(data.docs) ? data.docs : [];
    onlineSearchResults = docs.map(mapOpenLibraryDoc);
    onlineSearchTotal = Number.isFinite(Number(data.numFound)) ? Number(data.numFound) : onlineSearchResults.length;
    onlineSearchError = "";
  } catch (error) {
    if (error.name === "AbortError") {
      // Distinguish timeout from user starting a newer search
      if (controller !== onlineSearchController) return;
      onlineSearchError = "The search request timed out. Please try again or enter the book manually.";
    } else {
      onlineSearchError = "Could not connect to Open Library right now. Check your internet connection or enter the book details manually.";
    }
    onlineSearchResults = [];
    onlineSearchTotal = 0;
  } finally {
    clearTimeout(timeoutId);
    if (controller === onlineSearchController) {
      onlineSearchLoading = false;
      onlineSearchController = null;
      renderOnlineSearchUI();
    }
  }
}

function renderOnlineSearchUI() {
  onlineSearchSubmitBtn.disabled = onlineSearchLoading;

  if (onlineSearchLoading) {
    onlineSearchStatus.innerHTML = `
      <div class="search-loading">
        <span class="spinner" aria-hidden="true"></span>
        <span>Searching Open Library...</span>
      </div>
    `;
    onlineResultsList.innerHTML = "";
    onlinePagination.classList.add("hidden");
    return;
  }

  if (onlineSearchError) {
    onlineSearchStatus.innerHTML = `
      <div class="search-state-box search-state-error">
        <strong>Search Unavailable</strong>
        <span>${escapeHtml(onlineSearchError)}</span>
        <div class="state-actions">
          <button type="button" class="btn btn-outline btn-sm" data-action="retry-online-search">Retry Search</button>
          <button type="button" class="btn btn-accent btn-sm" data-action="switch-manual">Enter Manually</button>
        </div>
      </div>
    `;
    onlineResultsList.innerHTML = "";
    onlinePagination.classList.add("hidden");
    return;
  }

  if (!hasSearchedOnline) {
    onlineSearchStatus.innerHTML = `
      <div class="search-state-box">
        <strong>Find Books Online</strong>
        <span>Search by title, author name, or ISBN to import covers and metadata from Open Library.</span>
      </div>
    `;
    onlineResultsList.innerHTML = "";
    onlinePagination.classList.add("hidden");
    return;
  }

  if (onlineSearchResults.length === 0) {
    onlineSearchStatus.innerHTML = `
      <div class="search-state-box">
        <strong>No results found for "${escapeHtml(onlineSearchQuery)}"</strong>
        <span>Try a different title, author spelling, or ISBN — or add the book manually.</span>
        <div class="state-actions">
          <button type="button" class="btn btn-accent btn-sm" data-action="switch-manual">Enter Manually</button>
        </div>
      </div>
    `;
    onlineResultsList.innerHTML = "";
    onlinePagination.classList.add("hidden");
    return;
  }

  const totalPages = Math.max(1, Math.ceil(onlineSearchTotal / ONLINE_SEARCH_PAGE_SIZE));
  onlineSearchStatus.innerHTML = `
    <p class="search-meta-line">
      Showing ${onlineSearchResults.length} of ${onlineSearchTotal.toLocaleString()} result${onlineSearchTotal === 1 ? "" : "s"} for "${escapeHtml(onlineSearchQuery)}"
    </p>
  `;

  onlineResultsList.innerHTML = onlineSearchResults
    .map((result, index) => {
      const duplicate = findDuplicateBook(result);
      const coverBook = {
        title: result.title,
        author: result.author,
        genre: result.suggestedGenre || "Book",
        coverUrl: result.coverUrl
      };

      const metaParts = [
        result.publishYear ? String(result.publishYear) : "",
        result.publisher ? result.publisher : "",
        result.isbn ? `ISBN ${result.isbn}` : ""
      ].filter(Boolean);

      return `
        <article class="online-result-card">
          <div class="online-result-cover">
            ${renderCoverMarkup(coverBook, "compact")}
          </div>

          <div class="online-result-info">
            <h3 class="online-result-title">${escapeHtml(result.title)}</h3>
            <p class="online-result-author">${escapeHtml(result.author)}</p>
            ${metaParts.length > 0 ? `<div class="online-result-meta">${metaParts.map((part) => `<span>${escapeHtml(part)}</span>`).join("")}</div>` : ""}
          </div>

          <div class="online-result-action">
            ${duplicate
              ? `<button type="button" class="btn btn-outline btn-sm" disabled>Already in Library</button>`
              : `<button type="button" class="btn btn-accent btn-sm" data-action="select-online-result" data-result-index="${index}">Add to My Books</button>`}
          </div>
        </article>
      `;
    })
    .join("");

  bindCoverFallbacks(onlineResultsList);

  if (totalPages > 1) {
    onlinePagination.classList.remove("hidden");
    onlinePageInfo.textContent = `Page ${onlineSearchPage} of ${totalPages}`;
    onlinePrevPageBtn.disabled = onlineSearchPage <= 1;
    onlineNextPageBtn.disabled = onlineSearchPage >= totalPages;
  } else {
    onlinePagination.classList.add("hidden");
  }
}

function prefillFormFromOnlineResult(index) {
  const result = onlineSearchResults[index];
  if (!result) return;

  const duplicate = findDuplicateBook(result);
  if (duplicate) {
    showToast(`"${duplicate.title}" is already in your library`);
    return;
  }

  clearFormErrors();
  bookForm.reset();

  bookIdInput.value = "";
  bookTitleInput.value = result.title;
  bookAuthorInput.value = result.author;
  bookGenreInput.value = result.suggestedGenre || "";
  bookCoverUrlInput.value = result.coverUrl || "";
  bookIsbnInput.value = result.isbn || "";
  bookOpenLibraryKeyInput.value = result.openLibraryKey || "";
  bookPublishYearInput.value = result.publishYear || "";
  bookPublisherInput.value = result.publisher || "";
  bookStatusSelect.value = "Want to Read";
  setFormProgressUI(0);
  bookFavouriteCheckbox.checked = false;

  const metaBits = [
    result.publishYear ? String(result.publishYear) : "",
    result.publisher || "",
    result.isbn ? `ISBN ${result.isbn}` : ""
  ].filter(Boolean);
  prefillMetaText.textContent = metaBits.length > 0
    ? `${metaBits.join(" · ")} — review and save when ready.`
    : "Review the details and select your reading status before saving.";
  prefillBanner.classList.remove("hidden");

  updateFormCoverPreview();
  setModalTab("manual");
}

function openBookModal(bookToEdit = null) {
  if (bookModal.classList.contains("hidden")) rememberFocus();

  clearFormErrors();
  bookForm.reset();
  prefillBanner.classList.add("hidden");

  bookIsbnInput.value = "";
  bookOpenLibraryKeyInput.value = "";
  bookPublishYearInput.value = "";
  bookPublisherInput.value = "";

  if (bookToEdit) {
    bookModalTitle.textContent = "Edit Book";
    saveBookBtn.textContent = "Update Book";
    addBookTabs.classList.add("hidden");
    onlineSearchPanel.classList.add("hidden");
    bookForm.classList.remove("hidden");

    bookIdInput.value = bookToEdit.id;
    bookTitleInput.value = bookToEdit.title;
    bookAuthorInput.value = bookToEdit.author;
    bookGenreInput.value = bookToEdit.genre;
    bookStatusSelect.value = bookToEdit.status;
    bookCoverUrlInput.value = bookToEdit.coverUrl || "";
    bookIsbnInput.value = bookToEdit.isbn || "";
    bookOpenLibraryKeyInput.value = bookToEdit.openLibraryKey || "";
    bookPublishYearInput.value = bookToEdit.publishYear || "";
    bookPublisherInput.value = bookToEdit.publisher || "";
    setFormProgressUI(bookToEdit.progress);
    bookNotesInput.value = bookToEdit.notes || "";
    bookQuoteInput.value = bookToEdit.quote || "";
    bookFavouriteCheckbox.checked = Boolean(bookToEdit.isFavourite);

    updateFormCoverPreview();
    bookModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setTimeout(() => bookTitleInput.focus(), 40);
  } else {
    bookModalTitle.textContent = "Add Book";
    saveBookBtn.textContent = "Save Book";
    addBookTabs.classList.remove("hidden");
    bookIdInput.value = "";
    bookStatusSelect.value = "Want to Read";
    setFormProgressUI(0);
    bookFavouriteCheckbox.checked = false;

    updateFormCoverPreview();
    renderOnlineSearchUI();
    bookModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setModalTab("search");
  }
}

function closeBookModal() {
  if (onlineSearchController) {
    onlineSearchController.abort();
    onlineSearchController = null;
    onlineSearchLoading = false;
  }
  bookModal.classList.add("hidden");
  document.body.style.overflow = "";
  restoreFocus();
}

function validateForm() {
  clearFormErrors();
  let isValid = true;

  if (bookTitleInput.value.trim() === "") {
    titleError.textContent = "Please enter a book title.";
    bookTitleInput.classList.add("input-invalid");
    isValid = false;
  }

  if (bookAuthorInput.value.trim() === "") {
    authorError.textContent = "Please enter the author's name.";
    bookAuthorInput.classList.add("input-invalid");
    isValid = false;
  }

  if (bookGenreInput.value.trim() === "") {
    genreError.textContent = "Please enter or select a genre.";
    bookGenreInput.classList.add("input-invalid");
    isValid = false;
  }

  return isValid;
}

function handleBookFormSubmit(event) {
  event.preventDefault();
  if (!validateForm()) return;

  const id = bookIdInput.value;
  let status = bookStatusSelect.value;
  let progress = clampProgress(bookProgressNumber.value);

  if (status === "Completed") {
    progress = 100;
  } else if (progress === 100) {
    status = "Completed";
  } else if (status === "Want to Read" && progress > 0) {
    status = "Currently Reading";
  }

  const now = new Date().toISOString();
  const coverUrlRaw = bookCoverUrlInput.value.trim();

  const updatedFields = {
    title: bookTitleInput.value.trim(),
    author: bookAuthorInput.value.trim(),
    genre: bookGenreInput.value.trim(),
    status,
    progress,
    coverUrl: isSafeImageUrl(coverUrlRaw) ? coverUrlRaw : "",
    notes: bookNotesInput.value.trim(),
    quote: bookQuoteInput.value.trim(),
    isFavourite: bookFavouriteCheckbox.checked,
    isbn: normalizeIsbn(bookIsbnInput.value),
    openLibraryKey: bookOpenLibraryKeyInput.value.trim(),
    publishYear: Number(bookPublishYearInput.value) > 0 ? Math.round(Number(bookPublishYearInput.value)) : null,
    publisher: bookPublisherInput.value.trim(),
    updatedAt: now
  };

  // Prevent duplicates by ISBN, Open Library work ID, or exact title + author
  const duplicate = findDuplicateBook(updatedFields, id);
  if (duplicate) {
    const matchReason = updatedFields.isbn && duplicate.isbn === updatedFields.isbn
      ? `ISBN ${updatedFields.isbn}`
      : updatedFields.openLibraryKey && duplicate.openLibraryKey === updatedFields.openLibraryKey
        ? "Open Library entry"
        : `"${duplicate.title}" by ${duplicate.author}`;
    duplicateBanner.textContent = `This book is already in your library (matched ${matchReason}). Edit the existing entry in My Books instead.`;
    duplicateBanner.classList.remove("hidden");
    showToast("Duplicate book prevented");
    return;
  }

  if (id) {
    const index = books.findIndex((b) => b.id === id);
    if (index !== -1) {
      const prev = books[index];
      books[index] = {
        ...prev,
        ...updatedFields,
        completedAt: status === "Completed" ? (prev.completedAt || now) : null
      };
      showToast(`Updated "${updatedFields.title}"`);
    }
  } else {
    books.unshift({
      id: generateId(),
      description: "",
      ...updatedFields,
      completedAt: status === "Completed" ? now : null
    });
    showToast(`Added "${updatedFields.title}" to your library`);
  }

  saveBooks();
  closeBookModal();
  renderActivePage();
}

// ==================== DELETE CONFIRMATION ====================

function openDeleteModal(bookId) {
  const book = books.find((b) => b.id === bookId);
  if (!book) return;
  if (deleteModal.classList.contains("hidden")) rememberFocus();
  pendingDeleteId = book.id;
  deleteBookTitle.textContent = `"${book.title}"`;
  deleteModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  setTimeout(() => confirmDeleteBtn.focus(), 40);
}

function closeDeleteModal() {
  pendingDeleteId = null;
  deleteModal.classList.add("hidden");
  document.body.style.overflow = "";
  restoreFocus();
}

function confirmDelete() {
  if (!pendingDeleteId) return;
  const book = books.find((b) => b.id === pendingDeleteId);
  books = books.filter((b) => b.id !== pendingDeleteId);

  saveBooks();
  closeDeleteModal();
  if (activeDetailsId === pendingDeleteId) closeDetailsModal();
  renderActivePage();

  if (book) showToast(`Removed "${book.title}"`);
}

// ==================== DIRECT BOOK MUTATIONS ====================

function toggleFavourite(bookId) {
  const book = books.find((b) => b.id === bookId);
  if (!book) return;

  book.isFavourite = !book.isFavourite;
  book.updatedAt = new Date().toISOString();
  saveBooks();
  renderActivePage();

  if (activeDetailsId === bookId) {
    openDetailsModal(bookId);
  }

  showToast(book.isFavourite ? `Added "${book.title}" to My Favourites` : `Removed "${book.title}" from My Favourites`);
}

function updateBookStatus(bookId, newStatus) {
  const book = books.find((b) => b.id === bookId);
  if (!book) return;

  const now = new Date().toISOString();
  book.status = newStatus;
  book.updatedAt = now;

  if (newStatus === "Completed") {
    book.progress = 100;
    book.completedAt = now;
  } else if (newStatus === "Want to Read") {
    book.progress = 0;
    book.completedAt = null;
  } else {
    if (book.progress === 100) book.progress = 50;
    book.completedAt = null;
  }

  saveBooks();
  renderActivePage();
  showToast(`Marked "${book.title}" as ${newStatus}`);
}

function updateBookProgress(bookId, newValue, skipRender = false) {
  const book = books.find((b) => b.id === bookId);
  if (!book) return;

  const now = new Date().toISOString();
  const progress = clampProgress(newValue);
  const prevStatus = book.status;

  book.progress = progress;
  book.updatedAt = now;

  if (progress === 100) {
    book.status = "Completed";
    book.completedAt = book.completedAt || now;
  } else if (progress > 0 && book.status !== "Currently Reading") {
    book.status = "Currently Reading";
    book.completedAt = null;
  } else if (progress === 0 && book.status === "Completed") {
    book.status = "Want to Read";
    book.completedAt = null;
  }

  saveBooks();

  if (!skipRender || prevStatus !== book.status) {
    renderActivePage();
  }
}

function restoreSampleBooks() {
  books = SAMPLE_BOOKS.map((book) => ({ ...book }));
  discoverQuery = "";
  discoverGenre = "all";
  libraryQuery = "";
  libraryGenre = "all";
  libraryStatus = "all";
  if (discoverSearchInput) discoverSearchInput.value = "";
  if (librarySearchInput) librarySearchInput.value = "";
  saveBooks();
  renderActivePage();
  showToast("Sample library restored");
}

// ==================== GLOBAL EVENT DELEGATION ====================

document.addEventListener("click", (event) => {
  // Carousel arrow scrolling
  const carouselBtn = event.target.closest(".carousel-btn[data-scroll-target]");
  if (carouselBtn) {
    const track = document.getElementById(carouselBtn.dataset.scrollTarget);
    if (track) {
      const direction = Number(carouselBtn.dataset.direction) || 1;
      const step = Math.max(260, track.clientWidth * 0.78);
      track.scrollBy({ left: direction * step, behavior: "smooth" });
    }
    return;
  }

  // Discover genre chips
  const discoverChip = event.target.closest("[data-discover-genre]");
  if (discoverChip) {
    discoverGenre = discoverChip.dataset.discoverGenre;
    renderDiscoverPage();
    return;
  }

  // Data-action clicks
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;

  const action = trigger.dataset.action;
  const bookId = trigger.dataset.id;

  // Prevent overlay buttons from also triggering cover click
  if (action === "toggle-favourite" || action === "edit" || action === "delete" || action === "catalog-add") {
    event.stopPropagation();
  }

  if (action === "details" && bookId) {
    openDetailsModal(bookId);
  } else if (action === "edit" && bookId) {
    const book = books.find((b) => b.id === bookId);
    if (book) {
      closeDetailsModal();
      openBookModal(book);
    }
  } else if (action === "delete" && bookId) {
    openDeleteModal(bookId);
  } else if (action === "toggle-favourite" && bookId) {
    toggleFavourite(bookId);
  } else if (action === "open-add") {
    openBookModal();
  } else if (action === "restore-samples") {
    restoreSampleBooks();
  } else if (action === "go-library") {
    navigateTo("library");
  } else if (action === "go-discover") {
    navigateTo("discover");
  } else if (action === "clear-discover") {
    discoverQuery = "";
    discoverGenre = "all";
    discoverSearchInput.value = "";
    renderDiscoverPage();
  } else if (action === "clear-library") {
    libraryQuery = "";
    libraryGenre = "all";
    libraryStatus = "all";
    librarySearchInput.value = "";
    renderLibraryPage();
  } else if (action === "select-online-result") {
    const idx = Number(trigger.dataset.resultIndex);
    prefillFormFromOnlineResult(idx);
  } else if (action === "retry-online-search") {
    fetchOpenLibraryPage(onlineSearchQuery || onlineSearchInput.value, onlineSearchPage || 1);
  } else if (action === "switch-manual") {
    prefillBanner.classList.add("hidden");
    setModalTab("manual");
  } else if (action === "catalog-details") {
    openCatalogDetailsModal(trigger.dataset.shelfId, Number(trigger.dataset.itemIndex));
  } else if (action === "catalog-add") {
    prefillFormFromCatalogItem(trigger.dataset.shelfId, Number(trigger.dataset.itemIndex));
  } else if (action === "retry-catalog-shelf") {
    const shelf = HOME_CATALOG_SHELVES.find((s) => s.id === trigger.dataset.shelfId);
    if (shelf) fetchCatalogShelf(shelf, true);
  }
});

// Keyboard activation (Enter / Space) on cover cards & history rows + modal focus trap
document.addEventListener("keydown", (event) => {
  if (!deleteModal.classList.contains("hidden")) {
    trapFocus(event, deleteModal);
  } else if (!bookModal.classList.contains("hidden")) {
    trapFocus(event, bookModal);
  } else if (!detailsModal.classList.contains("hidden")) {
    trapFocus(event, detailsModal);
  }

  if (event.key === "Escape") {
    if (!deleteModal.classList.contains("hidden")) {
      closeDeleteModal();
    } else if (!bookModal.classList.contains("hidden")) {
      closeBookModal();
    } else if (!detailsModal.classList.contains("hidden")) {
      closeDetailsModal();
    } else if (!mobileNavDrawer.classList.contains("hidden")) {
      mobileNavDrawer.classList.add("hidden");
      mobileNavToggle.setAttribute("aria-expanded", "false");
    }
    return;
  }

  if (
    (event.key === "Enter" || event.key === " ") &&
    event.target.matches('[role="button"][data-action="details"]')
  ) {
    event.preventDefault();
    openDetailsModal(event.target.dataset.id);
  } else if (
    (event.key === "Enter" || event.key === " ") &&
    event.target.matches('[role="button"][data-action="catalog-details"]')
  ) {
    event.preventDefault();
    openCatalogDetailsModal(event.target.dataset.shelfId, Number(event.target.dataset.itemIndex));
  }
});

// Inline status select & progress slider in My Books management grid
libraryGrid.addEventListener("change", (event) => {
  const target = event.target;
  if (target.dataset.action === "inline-status") {
    updateBookStatus(target.dataset.id, target.value);
  } else if (target.dataset.action === "inline-progress") {
    const shouldSkipRender = libraryStatus === "all" || libraryStatus === "favourites";
    updateBookProgress(target.dataset.id, target.value, shouldSkipRender);
  }
});

libraryGrid.addEventListener("input", (event) => {
  const target = event.target;
  if (target.dataset.action === "inline-progress") {
    const label = document.getElementById(`progress-label-${target.dataset.id}`);
    if (label) label.textContent = `${clampProgress(target.value)}%`;
  }
});

// ==================== STATIC EVENT LISTENERS ====================

navLinks.forEach((btn) => btn.addEventListener("click", () => navigateTo(btn.dataset.page)));
mobileNavLinks.forEach((btn) => btn.addEventListener("click", () => navigateTo(btn.dataset.page)));

brandLink.addEventListener("click", (event) => {
  event.preventDefault();
  navigateTo("home");
});

mobileNavToggle.addEventListener("click", () => {
  const isHidden = mobileNavDrawer.classList.toggle("hidden");
  mobileNavToggle.setAttribute("aria-expanded", String(!isHidden));
});

quickSearchBtn.addEventListener("click", () => {
  navigateTo("discover");
  setTimeout(() => discoverSearchInput.focus(), 60);
});

headerAddBookBtn.addEventListener("click", () => openBookModal());
libraryAddBookBtn.addEventListener("click", () => openBookModal());
restoreSamplesBtn.addEventListener("click", restoreSampleBooks);

discoverSearchInput.addEventListener("input", (event) => {
  discoverQuery = event.target.value;
  renderDiscoverPage();
});

librarySearchInput.addEventListener("input", (event) => {
  libraryQuery = event.target.value;
  renderLibraryPage();
});

libraryGenreSelect.addEventListener("change", (event) => {
  libraryGenre = event.target.value;
  renderLibraryPage();
});

libraryStatusFilters.forEach((chip) => {
  chip.addEventListener("click", () => {
    libraryStatus = chip.dataset.statusFilter;
    renderLibraryPage();
  });
});

// Book Details modal close
closeDetailsBtn.addEventListener("click", closeDetailsModal);
detailsModal.addEventListener("click", (event) => {
  if (event.target === detailsModal) closeDetailsModal();
});

// Add / Edit modal events
tabSearchOnline.addEventListener("click", () => setModalTab("search"));
tabEnterManual.addEventListener("click", () => {
  prefillBanner.classList.add("hidden");
  setModalTab("manual");
});
backToSearchBtn.addEventListener("click", () => setModalTab("search"));

onlineSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  fetchOpenLibraryPage(onlineSearchInput.value, 1);
});

onlinePrevPageBtn.addEventListener("click", () => {
  if (onlineSearchPage > 1) {
    fetchOpenLibraryPage(onlineSearchQuery, onlineSearchPage - 1);
  }
});

onlineNextPageBtn.addEventListener("click", () => {
  const totalPages = Math.max(1, Math.ceil(onlineSearchTotal / ONLINE_SEARCH_PAGE_SIZE));
  if (onlineSearchPage < totalPages) {
    fetchOpenLibraryPage(onlineSearchQuery, onlineSearchPage + 1);
  }
});

bookForm.addEventListener("submit", handleBookFormSubmit);
closeBookModalBtn.addEventListener("click", closeBookModal);
cancelBookModalBtn.addEventListener("click", closeBookModal);
bookModal.addEventListener("click", (event) => {
  if (event.target === bookModal) closeBookModal();
});

// Live cover preview inside modal
[bookTitleInput, bookAuthorInput, bookGenreInput, bookCoverUrlInput].forEach((input) => {
  input.addEventListener("input", updateFormCoverPreview);
});

// Sync form progress slider, numeric field, and status select
bookProgressSlider.addEventListener("input", () => {
  const val = clampProgress(bookProgressSlider.value);
  setFormProgressUI(val);
  if (val === 100) bookStatusSelect.value = "Completed";
  else if (val > 0 && bookStatusSelect.value === "Want to Read") bookStatusSelect.value = "Currently Reading";
  else if (val < 100 && bookStatusSelect.value === "Completed") bookStatusSelect.value = "Currently Reading";
});

bookProgressNumber.addEventListener("input", () => {
  const val = clampProgress(bookProgressNumber.value);
  bookProgressSlider.value = val;
  progressValueDisplay.textContent = val;
  if (val === 100) bookStatusSelect.value = "Completed";
  else if (val > 0 && bookStatusSelect.value === "Want to Read") bookStatusSelect.value = "Currently Reading";
  else if (val < 100 && bookStatusSelect.value === "Completed") bookStatusSelect.value = "Currently Reading";
});

bookProgressNumber.addEventListener("blur", () => {
  setFormProgressUI(bookProgressNumber.value);
});

bookStatusSelect.addEventListener("change", () => {
  const status = bookStatusSelect.value;
  if (status === "Completed") setFormProgressUI(100);
  else if (status === "Want to Read") setFormProgressUI(0);
  else if (status === "Currently Reading" && clampProgress(bookProgressNumber.value) === 100) setFormProgressUI(50);
});

// Delete confirmation modal
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
confirmDeleteBtn.addEventListener("click", confirmDelete);
deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) closeDeleteModal();
});

// Recalculate carousel arrow states on window resize & update transparent navbar on scroll
window.addEventListener("resize", () => {
  if (activePage === "home") updateAllCarouselButtons();
});

window.addEventListener("scroll", updateHeaderStyle, { passive: true });

// ==================== INITIALIZE ====================
loadBooks();
navigateTo("home");
