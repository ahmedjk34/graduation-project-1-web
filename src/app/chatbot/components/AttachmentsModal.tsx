"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "@/styles/chat-bot-page.module.css";
import { Course, SlideDeck } from "@/types";
import { FaTimes, FaPlus, FaTrash } from "react-icons/fa";
import { useAuth } from "@/context/AuthContext";
import { formatCourseName } from "@/utils/uiUtils";

interface Props {
  open: boolean;
  onClose: () => void;
  selectedDeckIds: string[];
  onChangeSelectedDeckIds: (deckIds: string[]) => void;
}

type DeckRecord = SlideDeck & { course_id?: string | null };

function AttachmentsModal({
  open,
  onClose,
  selectedDeckIds,
  onChangeSelectedDeckIds,
}: Props) {
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState<string | null>(null);

  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [dropdownDecks, setDropdownDecks] = useState<DeckRecord[]>([]);
  const [dropdownLoading, setDropdownLoading] = useState(false);
  const [dropdownError, setDropdownError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchDecks, setSearchDecks] = useState<DeckRecord[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [deckCache, setDeckCache] = useState<Record<string, DeckRecord>>({});
  const searchDebounceRef = useRef<number | null>(null);

  const upsertDecksIntoCache = (decksToAdd: DeckRecord[]) => {
    setDeckCache((prev) => {
      const next = { ...prev };
      for (const d of decksToAdd) next[d.deck_id] = d;
      return next;
    });
  };

  const selectedDecks = useMemo(() => {
    return selectedDeckIds
      .map((id) => deckCache[id])
      .filter(Boolean) as DeckRecord[];
  }, [deckCache, selectedDeckIds]);

  const selectedDeckIdsNotInCache = useMemo(() => {
    return selectedDeckIds.filter((id) => !deckCache[id]);
  }, [deckCache, selectedDeckIds]);

  const addDeck = (deckId: string) => {
    if (selectedDeckIds.includes(deckId)) return;
    onChangeSelectedDeckIds([...selectedDeckIds, deckId]);
  };

  const removeDeck = (deckId: string) => {
    onChangeSelectedDeckIds(selectedDeckIds.filter((id) => id !== deckId));
  };

  const fetchJson = async <T,>(
    url: string,
    signal?: AbortSignal
  ): Promise<T> => {
    const res = await fetch(url, { signal });
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const message =
        (data && typeof data === "object" && "error" in data && data.error) ||
        `Request failed (${res.status})`;
      throw new Error(message);
    }
    return data as T;
  };

  useEffect(() => {
    if (!open) return;
    if (!user) return;

    const ctrl = new AbortController();
    setCoursesLoading(true);
    setCoursesError(null);

    const params = new URLSearchParams({
      userId: user.id,
      userRole: user.role,
    });

    fetchJson<Course[]>(`/api/chat/courses?${params.toString()}`, ctrl.signal)
      .then((data) => {
        setCourses(Array.isArray(data) ? data : []);
      })
      .catch((e) => setCoursesError(e.message ?? "Failed to load courses"))
      .finally(() => setCoursesLoading(false));

    return () => ctrl.abort();
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    if (!selectedCourseId) {
      setDropdownDecks([]);
      setDropdownError(null);
      return;
    }

    const ctrl = new AbortController();
    setDropdownLoading(true);
    setDropdownError(null);

    const params = new URLSearchParams({ courseId: selectedCourseId });
    fetchJson<DeckRecord[]>(
      `/api/chat/decks/dropdown?${params.toString()}`,
      ctrl.signal
    )
      .then((data) => {
        const decks = Array.isArray(data) ? data : [];
        setDropdownDecks(decks);
        upsertDecksIntoCache(decks);
      })
      .catch((e) => setDropdownError(e.message ?? "Failed to load decks"))
      .finally(() => setDropdownLoading(false));

    return () => ctrl.abort();
  }, [open, selectedCourseId]);

  useEffect(() => {
    if (!open) return;

    if (searchDebounceRef.current) {
      window.clearTimeout(searchDebounceRef.current);
    }

    const q = searchQuery.trim();
    if (!q) {
      setSearchDecks([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    searchDebounceRef.current = window.setTimeout(() => {
      const ctrl = new AbortController();
      setSearchLoading(true);
      setSearchError(null);

      const params = new URLSearchParams({ searchTerm: q });
      fetchJson<DeckRecord[]>(
        `/api/chat/decks/search?${params.toString()}`,
        ctrl.signal
      )
        .then((data) => {
          const decks = Array.isArray(data) ? data : [];
          setSearchDecks(decks);
          upsertDecksIntoCache(decks);
        })
        .catch((e) => setSearchError(e.message ?? "Failed to search decks"))
        .finally(() => setSearchLoading(false));
    }, 250);

    return () => {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, [open, searchQuery]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    setSearchQuery("");
    setSelectedCourseId("");
    setDropdownDecks([]);
    setDropdownError(null);
    setSearchDecks([]);
    setSearchError(null);
  }, [open]);

  if (!open) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose} role="presentation">
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Attachments"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Attachments</h2>
          <button
            type="button"
            className={styles.modalCloseButton}
            onClick={onClose}
            aria-label="Close attachments modal"
          >
            <FaTimes />
          </button>
        </div>

        <div className={styles.attachmentsGrid}>
          <section className={styles.attachmentsColumn}>
            <label className={styles.modalLabel} htmlFor="attachmentsCourse">
              Course
            </label>
            <select
              id="attachmentsCourse"
              className={styles.modalSelect}
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              disabled={!user || coursesLoading}
            >
              <option value="" disabled>
                {user ? "Select a course..." : "Sign in to load courses"}
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {formatCourseName(c.code, c.name)}
                </option>
              ))}
            </select>

            <div className={styles.deckList}>
              {coursesError && (
                <div className={styles.emptyState}>{coursesError}</div>
              )}
              {dropdownError && (
                <div className={styles.emptyState}>{dropdownError}</div>
              )}
              {dropdownLoading ? (
                <div className={styles.emptyState}>Loading decks...</div>
              ) : selectedCourseId && dropdownDecks.length === 0 ? (
                <div className={styles.emptyState}>
                  No decks for this course.
                </div>
              ) : (
                dropdownDecks.map((deck) => (
                  <button
                    key={deck.deck_id}
                    type="button"
                    className={styles.deckRow}
                    onClick={() => {
                      upsertDecksIntoCache([deck]);
                      addDeck(deck.deck_id);
                    }}
                    disabled={selectedDeckIds.includes(deck.deck_id)}
                    title={deck.deck_id}
                  >
                    <div className={styles.deckRowMain}>
                      <div className={styles.deckFilename}>{deck.filename}</div>
                      <div className={styles.deckMeta}>
                        {deck.file_type.toUpperCase()}
                        {deck.total_slides
                          ? ` • ${deck.total_slides} slides`
                          : ""}
                      </div>
                    </div>
                    <span className={styles.deckRowAction}>
                      <FaPlus />
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className={styles.attachmentsColumn}>
            <label className={styles.modalLabel} htmlFor="attachmentsSearch">
              Search
            </label>
            <input
              id="attachmentsSearch"
              className={styles.modalSearchInput}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by filename or deck_id..."
            />

            <div className={styles.deckList}>
              {searchError && (
                <div className={styles.emptyState}>{searchError}</div>
              )}
              {searchLoading ? (
                <div className={styles.emptyState}>Searching...</div>
              ) : searchQuery.trim() && searchDecks.length === 0 ? (
                <div className={styles.emptyState}>No results.</div>
              ) : (
                searchDecks.map((deck) => (
                  <button
                    key={deck.deck_id}
                    type="button"
                    className={styles.deckRow}
                    onClick={() => {
                      upsertDecksIntoCache([deck]);
                      addDeck(deck.deck_id);
                    }}
                    disabled={selectedDeckIds.includes(deck.deck_id)}
                    title={deck.deck_id}
                  >
                    <div className={styles.deckRowMain}>
                      <div className={styles.deckFilename}>{deck.filename}</div>
                      <div className={styles.deckMeta}>
                        {deck.file_type.toUpperCase()}
                        {deck.total_slides
                          ? ` • ${deck.total_slides} slides`
                          : ""}
                      </div>
                    </div>
                    <span className={styles.deckRowAction}>
                      <FaPlus />
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className={styles.selectedDecksSection}>
            <div className={styles.selectedDecksHeader}>
              <div>
                <div className={styles.selectedDecksTitle}>Selected decks</div>
                <div className={styles.selectedDecksSubtitle}>
                  {selectedDecks.length} selected
                </div>
              </div>
              {selectedDecks.length > 0 && (
                <button
                  type="button"
                  className={styles.clearSelectedButton}
                  onClick={() => onChangeSelectedDeckIds([])}
                >
                  <FaTrash /> Clear
                </button>
              )}
            </div>

            {selectedDecks.length === 0 ? (
              <div className={styles.emptyState}>
                Select a deck from the left or search results.
              </div>
            ) : (
              <div className={styles.selectedDecksList}>
                {selectedDecks.map((deck) => (
                  <div key={deck.deck_id} className={styles.selectedDeckChip}>
                    <div className={styles.selectedDeckChipMain}>
                      <div className={styles.selectedDeckChipTitle}>
                        {deck.filename}
                      </div>
                      <div className={styles.selectedDeckChipMeta}>
                        {deck.deck_id}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.removeSelectedButton}
                      onClick={() => removeDeck(deck.deck_id)}
                      aria-label={`Remove ${deck.filename}`}
                    >
                      <FaTimes />
                    </button>
                  </div>
                ))}
                {selectedDeckIdsNotInCache.length > 0 &&
                  selectedDeckIdsNotInCache.map((deckId) => (
                    <div key={deckId} className={styles.selectedDeckChip}>
                      <div className={styles.selectedDeckChipMain}>
                        <div className={styles.selectedDeckChipTitle}>
                          {deckId}
                        </div>
                        <div className={styles.selectedDeckChipMeta}>
                          (details not loaded yet)
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.removeSelectedButton}
                        onClick={() => removeDeck(deckId)}
                        aria-label={`Remove ${deckId}`}
                      >
                        <FaTimes />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>

        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onClose}
          >
            Close
          </button>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={onClose}
          >
            Done (placeholder)
          </button>
        </div>
      </div>
    </div>
  );
}

export default AttachmentsModal;
