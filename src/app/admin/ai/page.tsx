"use client";

import { useCallback, useMemo, useRef, useState, useEffect } from "react";
import styles from "@/styles/admin-ai.module.css";
import {
  LuActivity,
  LuBadgeAlert,
  LuBot,
  LuFileText,
  LuLayers,
  LuMessageSquare,
  LuRefreshCw,
  LuSparkles,
  LuUpload,
  LuUsers,
} from "react-icons/lu";
import { formatTimeAgo, truncateText } from "@/utils/generalUtils";
import type { Course } from "@/types";
import type { AdminAiManagementData } from "@/types/serviceTypes";


type UploadState = {
  status: "idle" | "uploading" | "success" | "error";
  message: string;
  fileName?: string;
  ingestedAt?: string;
  details?: Record<string, string | number | null>;
};

const formatNumber = (num: number) => num.toLocaleString("en-US");

const defaultData: AdminAiManagementData = {
  overview: {
    totalChats: 0,
    totalMessages: 0,
    avgMessagesPerChat: 0,
    uniqueUsersWithChats: 0,
    messagesToday: 0,
    messagesThisWeek: 0,
    messagesThisMonth: 0,
  },
  slides: {
    totalDecks: 0,
    pdfDecks: 0,
    pptxDecks: 0,
    totalSlides: 0,
    latestIngestAt: null,
  },
  documents: {
    totalDocuments: 0,
    totalPages: 0,
    totalChunks: 0,
    latestIngestAt: null,
  },
  quality: {
    unknownCount: 0,
    aiWithoutSources: 0,
    avgAiLength: 0,
    maxAiLength: 0,
    sourceCoverage: 0,
  },
  unknownMessages: [],
};

export default function AdminAiManagement() {
  const [data, setData] = useState<AdminAiManagementData>(defaultData);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [unknownPage, setUnknownPage] = useState(1);
  const unknownPageSize = 6;

  const [slidesUpload, setSlidesUpload] = useState<UploadState>({
    status: "idle",
    message: "Drop a PDF/PPTX to ingest into slide memory.",
  });
  const [docsUpload, setDocsUpload] = useState<UploadState>({
    status: "idle",
    message: "Drop a PDF book or notes file to ingest.",
  });
  const [slidesDragActive, setSlidesDragActive] = useState(false);
  const [docsDragActive, setDocsDragActive] = useState(false);

  const slideInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const hasLoadedRef = useRef(false);

  const fetchData = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const response = await fetch(
        `/api/admin/ai?unknownPage=${unknownPage}&unknownPageSize=${unknownPageSize}`,
      );
      const payload = await response.json();

      if (response.status !== 200) {
        throw new Error(payload?.error || "Failed to load AI management data");
      }

      setData(payload);
      setLastUpdated(new Date().toISOString());
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Failed to load AI management data",
      );
    } finally {
      if (showSpinner) {
        setIsLoading(false);
      }
    }
  }, [unknownPage, unknownPageSize]);

  useEffect(() => {
    const showSpinner = !hasLoadedRef.current;
    fetchData(showSpinner).finally(() => {
      hasLoadedRef.current = true;
    });
  }, [fetchData]);

  useEffect(() => {
    let isMounted = true;

    const loadCourses = async () => {
      try {
        const response = await fetch("/api/admin/courses");
        const payload = await response.json();

        if (response.status !== 200) {
          throw new Error(payload?.error || "Failed to fetch courses");
        }

        if (!isMounted) return;
        setCourses(payload ?? []);
        if (payload?.length === 1) {
          setSelectedCourseId(payload[0].id);
        }
      } catch (fetchError) {
        if (!isMounted) return;
        setCoursesError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to fetch courses",
        );
      }
    };

    loadCourses();

    return () => {
      isMounted = false;
    };
  }, []);

  const derived = useMemo(() => {
    const totalMessages = data.overview.totalMessages;
    const unknownRate =
      totalMessages === 0
        ? 0
        : (data.quality.unknownCount / totalMessages) * 100;
    const sourceCoverage = data.quality.sourceCoverage ?? 0;
    const ragHealthScore = Math.max(
      0,
      Math.min(100, Math.round(sourceCoverage * (1 - unknownRate / 100))),
    );

    return {
      totalMessages,
      unknownRate,
      sourceCoverage,
      ragHealthScore,
    };
  }, [data]);

  const slideUploadLocked = courses.length === 0 || !selectedCourseId;

  const totalUnknownPages = Math.max(
    1,
    Math.ceil(data.quality.unknownCount / unknownPageSize),
  );

  useEffect(() => {
    if (unknownPage > totalUnknownPages) {
      setUnknownPage(totalUnknownPages);
    }
  }, [totalUnknownPages, unknownPage]);

  const handleUnknownPageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalUnknownPages) return;
    setUnknownPage(nextPage);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchData(false);
    setIsRefreshing(false);
  };

  async function handleSlidesUpload(file: File) {
    if (!file) return;
    if (!selectedCourseId) {
      setSlidesUpload({
        status: "error",
        message: "Select a course before uploading slides.",
      });
      return;
    }
    setSlidesUpload({
      status: "uploading",
      message: "Ingesting slide deck...",
      fileName: file.name,
    });

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("courseId", selectedCourseId);

      const response = await fetch("/api/admin/ai/ingest/slides", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.message || payload?.error || "Upload failed");
      }

      setSlidesUpload({
        status: "success",
        message: "Slide deck ingested successfully.",
        fileName: payload?.fileName ?? file.name,
        ingestedAt: payload?.ingestedAt ?? null,
        details: {
          deckId: payload?.deckId ?? "-",
          slidesProcessed: payload?.slidesProcessed ?? null,
        },
      });

      await fetchData(false);
    } catch (uploadError) {
      setSlidesUpload({
        status: "error",
        message:
          uploadError instanceof Error
            ? uploadError.message
            : "Failed to ingest slide deck",
        fileName: file.name,
      });
    } finally {
      if (slideInputRef.current) slideInputRef.current.value = "";
    }
  }

  async function handleDocsUpload(file: File) {
    if (!file) return;
    setDocsUpload({
      status: "uploading",
      message: "Ingesting document...",
      fileName: file.name,
    });

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/ai/ingest/documents", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.message || payload?.error || "Upload failed");
      }

      setDocsUpload({
        status: "success",
        message: "Document ingested successfully.",
        fileName: payload?.fileName ?? file.name,
        ingestedAt: payload?.ingestedAt ?? null,
        details: {
          totalPages: payload?.totalPages ?? null,
          totalChunks: payload?.totalChunks ?? null,
        },
      });

      await fetchData(false);
    } catch (uploadError) {
      setDocsUpload({
        status: "error",
        message:
          uploadError instanceof Error
            ? uploadError.message
            : "Failed to ingest document",
        fileName: file.name,
      });
    } finally {
      if (docInputRef.current) docInputRef.current.value = "";
    }
  }

  if (isLoading) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.container}>
            <div className={styles.loadingState}>Loading AI telemetry...</div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.container}>
          <header className={styles.header}>
            <div className={styles.headerText}>
              <div className={styles.titleRow}>
                <LuBot className={styles.titleIcon} size={28} />
                <h1 className={styles.title}>AI Management</h1>
              </div>
              <p className={styles.subtitle}>
                Monitor RAG health, ingest new knowledge, and investigate
                unknown responses.
              </p>
            </div>
            <div className={styles.headerActions}>
              <button
                className={styles.refreshButton}
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <LuRefreshCw size={16} />
                {isRefreshing ? "Refreshing" : "Refresh"}
              </button>
              <div className={styles.lastUpdated}>
                Last update: {formatTimeAgo(lastUpdated)}
              </div>
            </div>
          </header>

          {error ? <div className={styles.errorBanner}>{error}</div> : null}

          <section className={styles.metricsSection}>
            <h2 className={styles.sectionTitle}>Telemetry Overview</h2>
            <div className={styles.metricsGrid}>
              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuUsers size={20} />
                  <span>Conversations</span>
                </div>
                <div className={styles.metricValue}>
                  {formatNumber(data.overview.totalChats)}
                </div>
                <div className={styles.metricSubtext}>
                  {formatNumber(data.overview.uniqueUsersWithChats)}{" "}
                  unique users
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuMessageSquare size={20} />
                  <span>Total Messages</span>
                </div>
                <div className={styles.metricValue}>
                  {formatNumber(data.overview.totalMessages)}
                </div>
                <div className={styles.metricSubtext}>
                  {formatNumber(data.overview.messagesToday)} today
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuBadgeAlert size={20} />
                  <span>"I don't know"</span>
                </div>
                <div className={styles.metricValue}>
                  {formatNumber(data.quality.unknownCount)}
                </div>
                <div className={styles.metricSubtext}>
                  {derived.unknownRate.toFixed(1)}% of all messages
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuLayers size={20} />
                  <span>Slide Decks</span>
                </div>
                <div className={styles.metricValue}>
                  {formatNumber(data.slides.totalDecks)}
                </div>
                <div className={styles.metricSubtext}>
                  {formatNumber(data.slides.totalSlides)} slides
                </div>
              </div>

              <div className={styles.metricCard}>
                <div className={styles.metricHeader}>
                  <LuFileText size={20} />
                  <span>Documents</span>
                </div>
                <div className={styles.metricValue}>
                  {formatNumber(data.documents.totalDocuments)}
                </div>
                <div className={styles.metricSubtext}>
                  {formatNumber(data.documents.totalPages)} pages
                </div>
              </div>
            </div>
          </section>

          <section className={styles.signalSection}>
            <h2 className={styles.sectionTitle}>RAG Signal</h2>
            <div className={styles.signalGrid}>
              <div className={styles.signalCard}>
                <div className={styles.signalHeader}>
                  <LuActivity size={20} />
                  <span>Source Coverage</span>
                </div>
                <div className={styles.signalValue}>
                  {derived.sourceCoverage.toFixed(1)}%
                </div>
                <div className={styles.progressBar}>
                  <span
                    className={styles.progressFill}
                    style={{ width: `${derived.sourceCoverage}%` }}
                  />
                </div>
                <p className={styles.signalHint}>
                  {formatNumber(data.quality.aiWithoutSources)} AI
                  messages returned with no sources.
                </p>
              </div>

              <div className={styles.signalCard}>
                <div className={styles.signalHeader}>
                  <LuSparkles size={20} />
                  <span>RAG Health Score</span>
                </div>
                <div className={styles.signalValue}>
                  {derived.ragHealthScore}
                </div>
                <div className={styles.progressBar}>
                  <span
                    className={styles.progressFill}
                    style={{ width: `${derived.ragHealthScore}%` }}
                  />
                </div>
                <p className={styles.signalHint}>
                  Based on unknown rate and source coverage.
                </p>
              </div>

              <div className={styles.signalCard}>
                <div className={styles.signalHeader}>
                  <LuBot size={20} />
                  <span>Answer Length</span>
                </div>
                <div className={styles.signalValue}>
                  {formatNumber(data.quality.avgAiLength)} chars
                </div>
                <div className={styles.signalMeta}>
                  Peak response:{" "}
                  {formatNumber(data.quality.maxAiLength)} chars
                </div>
              </div>
            </div>
          </section>

          <section className={styles.unknownSection}>
            <div className={styles.sectionHeaderRow}>
              <h2 className={styles.sectionTitle}>Unknown Responses</h2>
              <div className={styles.sectionTag}>
                {derived.unknownRate.toFixed(1)}% of total messages
              </div>
            </div>
            <div className={styles.unknownCard}>
              {data.unknownMessages.length === 0 ? (
                <div className={styles.emptyState}>
                  No "I don't know" responses detected yet.
                </div>
              ) : (
                <>
                  <div className={styles.unknownList}>
                    {data.unknownMessages.map((entry) => (
                      <div key={entry.messageId} className={styles.unknownRow}>
                        <div className={styles.unknownHeader}>
                          <span className={styles.chatId}>
                            Chat {entry.chatId}
                          </span>
                          <span className={styles.timeAgo}>
                            {formatTimeAgo(entry.aiCreatedAt)}
                          </span>
                        </div>
                        <div className={styles.unknownContent}>
                          <div className={styles.promptBlock}>
                            <span className={styles.promptLabel}>Prompt</span>
                            <p>
                              {truncateText(entry.promptContent, 180) ||
                                "No prompt captured"}
                            </p>
                          </div>
                          <div className={styles.responseBlock}>
                            <span className={styles.responseLabel}>
                              Response
                            </span>
                            <p>{truncateText(entry.aiContent, 200)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className={styles.paginationRow}>
                    <span className={styles.paginationMeta}>
                      Showing {data.unknownMessages.length} of{" "}
                      {formatNumber(data.quality.unknownCount)}{" "}
                      responses
                    </span>
                    <div className={styles.paginationControls}>
                      <button
                        type="button"
                        className={styles.pageButton}
                        onClick={() =>
                          handleUnknownPageChange(unknownPage - 1)
                        }
                        disabled={unknownPage <= 1}
                      >
                        Prev
                      </button>
                      <span className={styles.pageIndicator}>
                        Page {unknownPage} of {totalUnknownPages}
                      </span>
                      <button
                        type="button"
                        className={styles.pageButton}
                        onClick={() =>
                          handleUnknownPageChange(unknownPage + 1)
                        }
                        disabled={unknownPage >= totalUnknownPages}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <section className={styles.ingestionSection}>
            <div className={styles.sectionHeaderRow}>
              <h2 className={styles.sectionTitle}>Ingestion Bay</h2>
              <div className={styles.sectionTag}>Push new knowledge live</div>
            </div>
            <div className={styles.ingestionGrid}>
              <div className={styles.ingestionCard}>
                <div className={styles.ingestionHeader}>
                  <LuLayers size={20} />
                  <div>
                    <h3>Slide Decks</h3>
                    <p>PDF or PPTX decks for slide-based grounding.</p>
                  </div>
                </div>
                <div className={styles.courseSelect}>
                  <label className={styles.courseLabel} htmlFor="ai-slide-course">
                    Target course
                  </label>
                  <select
                    id="ai-slide-course"
                    className={styles.courseInput}
                    value={selectedCourseId}
                    onChange={(event) => setSelectedCourseId(event.target.value)}
                  >
                    <option value="">Select course</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.code} · {course.name}
                      </option>
                    ))}
                  </select>
                  {coursesError ? (
                    <span className={styles.courseError}>{coursesError}</span>
                  ) : courses.length === 0 ? (
                    <span className={styles.courseError}>
                      No courses available. Create one first.
                    </span>
                  ) : slideUploadLocked ? (
                    <span className={styles.courseHint}>
                      Select a course to unlock slide ingestion.
                    </span>
                  ) : null}
                </div>
                <div
                  className={`${styles.dropZone} ${
                    slidesDragActive ? styles.dropZoneActive : ""
                  } ${slideUploadLocked ? styles.dropZoneDisabled : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!slideUploadLocked) {
                      setSlidesDragActive(true);
                    }
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();
                    setSlidesDragActive(false);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    setSlidesDragActive(false);
                    const file = event.dataTransfer.files?.[0];
                    if (file) {
                      if (slideUploadLocked) {
                        setSlidesUpload({
                          status: "error",
                          message: "Select a course before uploading slides.",
                        });
                      } else {
                        handleSlidesUpload(file);
                      }
                    }
                  }}
                >
                  <LuUpload size={24} />
                  <span>Drag a deck here or</span>
                  <button
                    type="button"
                    className={styles.uploadButton}
                    onClick={() => slideInputRef.current?.click()}
                    disabled={slideUploadLocked}
                  >
                    Select file
                  </button>
                  <input
                    ref={slideInputRef}
                    type="file"
                    accept=".pdf,.ppt,.pptx"
                    className={styles.hiddenInput}
                    disabled={slideUploadLocked}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) handleSlidesUpload(file);
                    }}
                  />
                </div>
                <div
                  className={styles.uploadStatus}
                  data-status={slidesUpload.status}
                >
                  <span className={styles.statusLabel}>
                    {slidesUpload.message}
                  </span>
                  {slidesUpload.fileName ? (
                    <span className={styles.statusMeta}>
                      {slidesUpload.fileName}
                      {slidesUpload.ingestedAt
                        ? ` · ${formatTimeAgo(slidesUpload.ingestedAt)}`
                        : ""}
                    </span>
                  ) : null}
                  {slidesUpload.details ? (
                    <div className={styles.statusDetails}>
                      <span>Deck ID: {slidesUpload.details.deckId ?? "-"}</span>
                      <span>
                        Slides: {slidesUpload.details.slidesProcessed ?? "-"}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className={styles.ingestionCard}>
                <div className={styles.ingestionHeader}>
                  <LuFileText size={20} />
                  <div>
                    <h3>Books & Notes</h3>
                    <p>Regular PDFs for page-based RAG retrieval.</p>
                  </div>
                </div>
                <div
                  className={`${styles.dropZone} ${
                    docsDragActive ? styles.dropZoneActive : ""
                  }`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDocsDragActive(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();
                    setDocsDragActive(false);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDocsDragActive(false);
                    const file = event.dataTransfer.files?.[0];
                    if (file) handleDocsUpload(file);
                  }}
                >
                  <LuUpload size={24} />
                  <span>Drag a PDF here or</span>
                  <button
                    type="button"
                    className={styles.uploadButton}
                    onClick={() => docInputRef.current?.click()}
                  >
                    Select file
                  </button>
                  <input
                    ref={docInputRef}
                    type="file"
                    accept=".pdf"
                    className={styles.hiddenInput}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) handleDocsUpload(file);
                    }}
                  />
                </div>
                <div
                  className={styles.uploadStatus}
                  data-status={docsUpload.status}
                >
                  <span className={styles.statusLabel}>
                    {docsUpload.message}
                  </span>
                  {docsUpload.fileName ? (
                    <span className={styles.statusMeta}>
                      {docsUpload.fileName}
                      {docsUpload.ingestedAt
                        ? ` · ${formatTimeAgo(docsUpload.ingestedAt)}`
                        : ""}
                    </span>
                  ) : null}
                  {docsUpload.details ? (
                    <div className={styles.statusDetails}>
                      <span>Pages: {docsUpload.details.totalPages ?? "-"}</span>
                      <span>
                        Chunks: {docsUpload.details.totalChunks ?? "-"}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
