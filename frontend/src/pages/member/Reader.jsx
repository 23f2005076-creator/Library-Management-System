import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Lock,
  BookX,
  ZoomIn,
  ZoomOut,
  BookOpen,
  List,
  Hash,
} from "lucide-react";

import {
  getReadingProgress,
  updateReadingProgress,
  getEbookPage,
  getOutline,
} from "../../services/readingService";
import { getBookById } from "../../services/bookService";

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;
const OPEN_ANIMATION_MS = 650;
const TWO_PAGE_QUERY = "(min-width: 1024px)";

function ReaderLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div
        className="
          w-12 h-12 border-4 border-amber-400 border-t-transparent
          rounded-full animate-spin
        "
      />
    </div>
  );
}

function ReaderError({ status, message, bookId }) {
  const isAccessError = status === 403;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-6">
      <div className="max-w-md text-center">
        {isAccessError ? (
          <Lock size={56} className="mx-auto text-amber-400" />
        ) : (
          <BookX size={56} className="mx-auto text-amber-400" />
        )}

        <h2 className="mt-6 text-2xl font-bold text-white">
          {isAccessError ? "You don't have access to this e-book" : "This e-book isn't available"}
        </h2>

        <p className="mt-3 text-slate-400">
          {message ||
            (isAccessError
              ? "Borrow this book to unlock reading, or it may not be public."
              : "It may have been removed or has no readable content yet.")}
        </p>

        <div className="mt-8 flex justify-center gap-4">
          <Link
            to="/member/my-books"
            className="px-6 py-3 rounded-xl bg-amber-500 text-slate-900 font-semibold hover:bg-amber-400 transition"
          >
            Back to My Books
          </Link>

          {isAccessError && (
            <Link
              to={`/books/${bookId}`}
              className="px-6 py-3 rounded-xl border border-slate-600 text-white font-medium hover:bg-slate-800 transition"
            >
              View Book
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function PageSurface({ pageNumber, content, zoom, direction }) {
  return (
    <div
      key={pageNumber}
      className={`
        relative flex-1 min-w-0 h-full bg-[#faf6ec] text-slate-800
        px-6 py-8 sm:px-10 sm:py-12
        overflow-y-auto
        ${direction === "next" ? "reader-page-next" : "reader-page-prev"}
      `}
    >
      <p className="text-center text-xs uppercase tracking-widest text-slate-400 mb-6">
        Page {pageNumber}
      </p>

      <p
        className="font-reading leading-8 whitespace-pre-wrap"
        style={{ fontSize: `${(zoom / 100) * 1.125}rem` }}
      >
        {content || "This page has no content."}
      </p>
    </div>
  );
}

function Reader() {
  const { bookId } = useParams();
  const navigate = useNavigate();

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState(null);

  // "closed" -> "opening" (animating) -> "open". The reading-progress
  // PUT only ever fires once we reach "open" - see handleOpenBook - so
  // merely loading this route never writes anything by itself.
  const [stage, setStage] = useState("closed");

  const [title, setTitle] = useState("");
  const [coverImage, setCoverImage] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [content, setContent] = useState("");
  const [rightContent, setRightContent] = useState(null);
  const [direction, setDirection] = useState("next");
  const [pageLoading, setPageLoading] = useState(false);
  const [savedProgress, setSavedProgress] = useState(null);
  const [outline, setOutline] = useState([]);

  const [isTwoPage, setIsTwoPage] = useState(
    () => typeof window !== "undefined" && window.matchMedia(TWO_PAGE_QUERY).matches
  );

  const [activePanel, setActivePanel] = useState(null); // null | "jump" | "contents"
  const [jumpValue, setJumpValue] = useState("");
  const [jumpError, setJumpError] = useState("");

  // Progress must represent the furthest page the reader has actually
  // reached, not just the left page of the current spread - in two-page
  // mode a visible right page (currentPage + 1) is the furthest one, and
  // that's what gets both displayed and persisted. Every navigation path
  // (Next/Previous, Jump to Page, Contents, and the resume-on-reopen
  // spread) goes through this same value, so none of them can disagree
  // with each other.
  const furthestPage =
    isTwoPage && rightContent !== null ? currentPage + 1 : currentPage;

  const currentPageRef = useRef(1);
  const furthestPageRef = useRef(1);
  const stageRef = useRef("closed");
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    furthestPageRef.current = furthestPage;
  }, [furthestPage]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    const mql = window.matchMedia(TWO_PAGE_QUERY);
    const handleChange = (e) => setIsTwoPage(e.matches);

    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  const [zoom, setZoom] = useState(100);

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));
  }, []);

  const pageSurfaceRef = useRef(null);
  const pinchStartDistanceRef = useRef(null);
  const pinchStartZoomRef = useRef(100);

  // Ctrl/Cmd + wheel zooms the reading surface only; a plain wheel keeps
  // scrolling the page normally. Registered as a non-passive native
  // listener so preventDefault() actually stops the browser from also
  // zooming the whole tab.
  useEffect(() => {
    const node = pageSurfaceRef.current;

    if (!node) return;

    const handleWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;

      e.preventDefault();

      setZoom((z) => {
        const next = e.deltaY < 0 ? z + ZOOM_STEP : z - ZOOM_STEP;
        return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
      });
    };

    node.addEventListener("wheel", handleWheel, { passive: false });

    return () => node.removeEventListener("wheel", handleWheel);
  }, [stage]);

  // Basic two-finger pinch-to-zoom on touch devices.
  useEffect(() => {
    const node = pageSurfaceRef.current;

    if (!node) return;

    const distance = (touches) => {
      const [a, b] = touches;
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };

    const handleTouchStart = (e) => {
      if (e.touches.length === 2) {
        pinchStartDistanceRef.current = distance(e.touches);
        pinchStartZoomRef.current = zoom;
      }
    };

    const handleTouchMove = (e) => {
      if (e.touches.length === 2 && pinchStartDistanceRef.current) {
        e.preventDefault();

        const scale = distance(e.touches) / pinchStartDistanceRef.current;
        const next = Math.round(pinchStartZoomRef.current * scale);

        setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next)));
      }
    };

    const handleTouchEnd = (e) => {
      if (e.touches.length < 2) {
        pinchStartDistanceRef.current = null;
      }
    };

    node.addEventListener("touchstart", handleTouchStart, { passive: true });
    node.addEventListener("touchmove", handleTouchMove, { passive: false });
    node.addEventListener("touchend", handleTouchEnd);

    return () => {
      node.removeEventListener("touchstart", handleTouchStart);
      node.removeEventListener("touchmove", handleTouchMove);
      node.removeEventListener("touchend", handleTouchEnd);
    };
  }, [zoom, stage]);

  // Loads a page (and, in two-page mode, the page beside it) without
  // touching saved progress - used for the initial load and every turn.
  const loadSpread = useCallback(
    async (pageNumber, wantRight) => {
      const left = await getEbookPage(bookId, pageNumber);
      let right = null;

      if (wantRight && pageNumber + 1 <= left.total_pages) {
        right = await getEbookPage(bookId, pageNumber + 1);
      }

      return { left, right };
    },
    [bookId]
  );

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setInitialLoading(true);
      setInitialError(null);

      try {
        const progress = await getReadingProgress(bookId);
        const startPage = progress.current_page || 1;

        const { left, right } = await loadSpread(startPage, isTwoPage);

        if (cancelled) return;

        setTitle(left.title);
        setTotalPages(left.total_pages);
        setCurrentPage(left.page_number);
        setContent(left.content);
        setRightContent(right ? right.content : null);
        setSavedProgress(progress);
      } catch (err) {
        if (cancelled) return;

        setInitialError({
          status: err.response?.status,
          message: err.response?.data?.detail,
        });
        return;
      } finally {
        if (!cancelled) {
          setInitialLoading(false);
        }
      }

      // Best-effort extras - cover art and table of contents. Neither
      // is required for the reader to work, so failures here are silent.
      getBookById(bookId)
        .then((book) => {
          if (!cancelled) setCoverImage(book.cover_image || null);
        })
        .catch(() => {});

      getOutline(bookId)
        .then((entries) => {
          if (!cancelled) setOutline(entries || []);
        })
        .catch(() => {});
    }

    init();

    return () => {
      cancelled = true;
    };
    // isTwoPage is intentionally read only at mount time here; switching
    // layouts while already reading is handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId]);

  // If the viewport grows into the two-page breakpoint while a spread is
  // already open and we don't yet have a right-hand page, fetch one.
  // Shrinking back to single-page needs no cleanup: the JSX below only
  // renders rightContent when isTwoPage is true, and the next page turn
  // naturally refreshes it.
  useEffect(() => {
    if (initialLoading || initialError || stage !== "open") return;
    if (!isTwoPage || rightContent !== null || currentPage + 1 > totalPages) return;

    let cancelled = false;

    getEbookPage(bookId, currentPage + 1)
      .then((page) => {
        if (!cancelled) setRightContent(page.content);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTwoPage]);

  // Safety-net save when the reader is closed/navigated away from. Only
  // fires if the book was actually opened (stage reached "open") -
  // otherwise nothing was ever meaningfully read, so nothing is saved.
  useEffect(() => {
    return () => {
      if (!initialLoading && !initialError && stageRef.current === "open") {
        updateReadingProgress(bookId, furthestPageRef.current).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId]);

  const persistPage = useCallback(
    (pageNumber) => {
      updateReadingProgress(bookId, pageNumber).catch(() => {
        toast.error(
          "Couldn't save your reading position. It'll be saved again when you turn the page or close the book."
        );
      });
    },
    [bookId]
  );

  // The single moment a book counts as "opened": the cover animation
  // finishes and the already-loaded page is actually shown. This is
  // what makes progress reflect real page position rather than merely
  // visiting the /reader route.
  const handleOpenBook = useCallback(() => {
    setStage("opening");

    setTimeout(() => {
      if (!mountedRef.current) return;

      setStage("open");
      persistPage(furthestPageRef.current);
    }, OPEN_ANIMATION_MS);
  }, [persistPage]);

  const spreadStep = isTwoPage ? 2 : 1;

  const goToPage = useCallback(
    async (targetPage, dir) => {
      if (targetPage < 1 || targetPage > totalPages || pageLoading) {
        return;
      }

      setDirection(dir);
      setPageLoading(true);

      try {
        const { left, right } = await loadSpread(targetPage, isTwoPage);

        setContent(left.content);
        setRightContent(right ? right.content : null);
        setCurrentPage(left.page_number);

        persistPage(right ? right.page_number : left.page_number);
      } catch {
        // Network hiccup: stay on the current page rather than showing
        // a broken/empty one.
      } finally {
        setPageLoading(false);
      }
    },
    [totalPages, pageLoading, loadSpread, isTwoPage, persistPage]
  );

  const openJumpPanel = () => {
    setJumpValue(String(currentPage));
    setJumpError("");
    setActivePanel("jump");
  };

  const submitJump = () => {
    const trimmed = jumpValue.trim();

    if (!trimmed) {
      setJumpError("Enter a page number.");
      return;
    }

    const target = Number(trimmed);

    if (!Number.isInteger(target)) {
      setJumpError("Enter a whole number.");
      return;
    }

    if (target < 1 || target > totalPages) {
      setJumpError(`Enter a page between 1 and ${totalPages}.`);
      return;
    }

    setActivePanel(null);
    goToPage(target, target >= currentPage ? "next" : "prev");
  };

  const jumpToOutlineEntry = (entry) => {
    setActivePanel(null);
    goToPage(entry.page, entry.page >= currentPage ? "next" : "prev");
  };

  if (initialLoading) {
    return <ReaderLoader />;
  }

  if (initialError) {
    return (
      <ReaderError
        status={initialError.status}
        message={initialError.message}
        bookId={bookId}
      />
    );
  }

  // One-decimal precision, matching the backend's own rounding
  // (reading_service._progress_summary uses round(x, 1)) so the number
  // shown here never disagrees with My Books or the closed-book subtitle.
  const progressPercentage =
    stage === "closed" && savedProgress
      ? savedProgress.progress_percentage
      : totalPages
      ? Math.round((furthestPage / totalPages) * 1000) / 10
      : 0;

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <style>{`
        @keyframes reader-page-in-next {
          from { opacity: 0; transform: perspective(1200px) rotateY(-8deg) translateX(24px); }
          to   { opacity: 1; transform: perspective(1200px) rotateY(0) translateX(0); }
        }
        @keyframes reader-page-in-prev {
          from { opacity: 0; transform: perspective(1200px) rotateY(8deg) translateX(-24px); }
          to   { opacity: 1; transform: perspective(1200px) rotateY(0) translateX(0); }
        }
        .reader-page-next { animation: reader-page-in-next 0.35s ease-out; transform-origin: left center; }
        .reader-page-prev { animation: reader-page-in-prev 0.35s ease-out; transform-origin: right center; }
        .reader-cover {
          transition: transform ${OPEN_ANIMATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1);
          transform-style: preserve-3d;
          transform-origin: left center;
        }
        .reader-cover-opening { transform: rotateY(-150deg); }
        @media (prefers-reduced-motion: reduce) {
          .reader-page-next, .reader-page-prev { animation: none; }
          .reader-cover { transition: none; }
        }
      `}</style>

      {/* Header */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-8 py-4 border-b border-slate-800">
        <button
          onClick={() => navigate("/member/my-books")}
          className="flex items-center gap-2 text-slate-300 hover:text-white transition shrink-0"
        >
          <X size={20} />
          <span className="hidden sm:inline">Close</span>
        </button>

        <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate text-center flex-1">
          {title}
        </h1>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">

          {stage === "open" && outline.length > 0 && (
            <button
              onClick={() => setActivePanel("contents")}
              title="Contents"
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <List size={18} />
            </button>
          )}

          {stage === "open" && (
            <button
              onClick={openJumpPanel}
              title="Go to page"
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <Hash size={18} />
            </button>
          )}

          <div className="flex items-center gap-1 bg-slate-800 rounded-xl p-1">
            <button
              onClick={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              title="Zoom out"
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ZoomOut size={16} />
            </button>

            <span className="w-12 text-center text-xs font-semibold text-slate-300">
              {zoom}%
            </span>

            <button
              onClick={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              title="Zoom in"
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ZoomIn size={16} />
            </button>
          </div>

          <span className="text-amber-400 font-semibold">
            {progressPercentage}%
          </span>

        </div>
      </header>

      {/* Page surface */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-8 py-6 sm:py-10 overflow-hidden">
        <div
          ref={pageSurfaceRef}
          className="relative w-full max-w-4xl h-[65vh] sm:h-[72vh]"
          style={{ perspective: "1600px", touchAction: "pan-y" }}
        >
          {stage !== "open" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-8">
              <div style={{ perspective: "1600px" }} className="relative">
                <div
                  className={`
                    reader-cover
                    ${stage === "opening" ? "reader-cover-opening" : ""}
                    w-56 h-80 sm:w-64 sm:h-96 rounded-r-xl rounded-l-sm
                    bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600
                    shadow-2xl shadow-black/50
                    flex flex-col items-center justify-center text-center p-6
                    border-l-4 border-black/20
                  `}
                >
                  {coverImage ? (
                    <img
                      src={coverImage}
                      alt={title}
                      className="absolute inset-0 w-full h-full object-cover rounded-r-xl rounded-l-sm"
                    />
                  ) : (
                    <>
                      <BookOpen size={48} className="text-white/90 mb-4" />
                      <span className="font-display font-bold text-white text-lg leading-tight">
                        {title}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="text-center">
                <p className="text-slate-400 text-sm mb-4">
                  {savedProgress && savedProgress.status !== "not_started"
                    ? `Page ${savedProgress.current_page} of ${totalPages} · ${savedProgress.progress_percentage}% read`
                    : "Not started yet"}
                </p>

                <button
                  onClick={handleOpenBook}
                  disabled={stage === "opening"}
                  className="
                    px-8 py-3 rounded-xl bg-amber-500 text-slate-900 font-semibold
                    hover:bg-amber-400 transition disabled:opacity-60
                  "
                >
                  {stage === "opening" ? "Opening..." : "Open Book"}
                </button>
              </div>
            </div>
          )}

          {stage === "open" && (
            <div className="absolute inset-0 flex rounded-2xl shadow-2xl overflow-hidden divide-x divide-black/10">
              <PageSurface
                pageNumber={currentPage}
                content={content}
                zoom={zoom}
                direction={direction}
              />

              {isTwoPage && rightContent !== null && (
                <PageSurface
                  pageNumber={currentPage + 1}
                  content={rightContent}
                  zoom={zoom}
                  direction={direction}
                />
              )}

              {pageLoading && (
                <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Controls */}
      {stage === "open" && (
        <footer className="px-4 sm:px-8 pb-6 sm:pb-10">
          <div className="max-w-4xl mx-auto">
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            <p className="text-center text-xs text-slate-500 mb-3">
              Page {currentPage}
              {isTwoPage && rightContent !== null ? `–${currentPage + 1}` : ""} of {totalPages}
            </p>

            <div className="flex items-center justify-between">
              <button
                onClick={() => goToPage(Math.max(1, currentPage - spreadStep), "prev")}
                disabled={currentPage <= 1 || pageLoading}
                className="
                  flex items-center gap-2 px-5 py-3 rounded-xl
                  text-slate-200 font-medium
                  hover:bg-slate-800 transition
                  disabled:opacity-30 disabled:cursor-not-allowed
                "
              >
                <ChevronLeft size={18} />
                Previous
              </button>

              <button
                onClick={() => goToPage(currentPage + spreadStep, "next")}
                disabled={currentPage + (isTwoPage ? spreadStep - 1 : 0) >= totalPages || pageLoading}
                className="
                  flex items-center gap-2 px-5 py-3 rounded-xl
                  bg-amber-500 text-slate-900 font-semibold
                  hover:bg-amber-400 transition
                  disabled:opacity-30 disabled:cursor-not-allowed
                "
              >
                Next
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Jump to page */}
      {activePanel === "jump" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-slate-900">Jump to Page</h3>

            <p className="text-sm text-slate-500 mt-1">
              Enter a page between 1 and {totalPages}.
            </p>

            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={jumpValue}
              onChange={(e) => {
                setJumpValue(e.target.value);
                setJumpError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && submitJump()}
              className="
                mt-4 w-full border border-slate-300 rounded-xl px-4 py-3
                text-center text-lg font-semibold
                focus:outline-none focus:border-indigo-500
              "
            />

            {jumpError && (
              <p className="mt-2 text-sm text-red-600">{jumpError}</p>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setActivePanel(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 font-medium hover:bg-slate-50 transition"
              >
                Cancel
              </button>

              <button
                onClick={submitJump}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
              >
                Go
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contents */}
      {activePanel === "contents" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Contents</h3>

              <button
                onClick={() => setActivePanel(null)}
                className="text-slate-400 hover:text-slate-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto py-2">
              {outline.map((entry, i) => (
                <button
                  key={`${entry.page}-${i}`}
                  onClick={() => jumpToOutlineEntry(entry)}
                  className="
                    w-full flex items-center justify-between gap-4 px-6 py-3
                    text-left hover:bg-slate-50 transition
                  "
                >
                  <span className="text-slate-700 truncate">{entry.title}</span>
                  <span className="text-slate-400 text-sm shrink-0">
                    Page {entry.page}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reader;
