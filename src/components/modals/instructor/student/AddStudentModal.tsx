"use client";

import React, { useState, useEffect, useCallback } from "react";
import { BaseModal } from "@/components/modals";
import axios from "axios";
import styles from "./AddStudentModal.module.css";
import { LuSearch, LuUserPlus, LuLoader } from "react-icons/lu";
import type { StudentSearchResult } from "@/types/serviceTypes";

export interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  instructorId: string;
  onSuccess?: () => void;
}

export function AddStudentModal({
  isOpen,
  onClose,
  courseId,
  instructorId,
  onSuccess,
}: AddStudentModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<StudentSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentSearchResult | null>(null);

  // Search for students when query changes (with debounce)
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length === 0) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setIsSearching(true);
      setError(null);
      try {
        const response = await axios.get(
          "/api/instructor/students/search",
          {
            params: { 
              q: searchQuery.trim(), 
              courseId: courseId,
              limit: 3 
            },
          }
        );
        setSearchResults(response.data);
      } catch (err: any) {
        console.error("Error searching students:", err);
        setError("Failed to search students. Please try again.");
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setSearchResults([]);
      setError(null);
      setSelectedStudent(null);
      setIsSearching(false);
      setIsEnrolling(false);
    }
  }, [isOpen]);

  async function handleEnroll(student: StudentSearchResult) {
    if (isEnrolling) return;

    setIsEnrolling(true);
    setError(null);

    try {
      const response = await axios.post(
        `/api/instructor/courses/${courseId}/students`,
        { studentId: student.id }
      );

      if (response.status === 201) {
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error("Error enrolling student:", err);
      const errorMessage =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to enroll student. Please try again.";
      setError(errorMessage);
    } finally {
      setIsEnrolling(false);
    }
  }

  function handleClose() {
    if (!isEnrolling) {
      onClose();
    }
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Student to Course"
      size="md"
      closeOnBackdropClick={!isEnrolling}
      closeOnEscape={!isEnrolling}
    >
      <div className={styles.modalContent}>
        {error && (
          <div className={styles.errorMessage} role="alert">
            {error}
          </div>
        )}

        <div className={styles.searchSection}>
          <label htmlFor="search" className={styles.label}>
            Search by name, email, or ID
          </label>
          <div className={styles.searchWrapper}>
            <LuSearch className={styles.searchIcon} size={18} />
            <input
              id="search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
              placeholder="Type to search..."
              disabled={isEnrolling}
              autoFocus
            />
            {isSearching && (
              <LuLoader className={styles.loaderIcon} size={18} />
            )}
          </div>
        </div>

        {searchQuery.trim().length > 0 && (
          <div className={styles.resultsSection}>
            {isSearching ? (
              <div className={styles.loadingState}>Searching...</div>
            ) : searchResults.length === 0 ? (
              <div className={styles.emptyState}>
                No students found. Try a different search term.
              </div>
            ) : (
              <div className={styles.resultsList}>
                {searchResults.map((student) => (
                  <div
                    key={student.id}
                    className={`${styles.resultItem} ${
                      selectedStudent?.id === student.id
                        ? styles.resultItemSelected
                        : ""
                    }`}
                    onClick={() => setSelectedStudent(student)}
                  >
                    <div className={styles.resultAvatar}>
                      {student.avatar_url ? (
                        <img
                          src={student.avatar_url}
                          alt={student.full_name}
                          className={styles.avatarImage}
                        />
                      ) : (
                        <span className={styles.avatarPlaceholder}>
                          {student.full_name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className={styles.resultInfo}>
                      <p className={styles.resultName}>{student.full_name}</p>
                      <p className={styles.resultEmail}>{student.email}</p>
                    </div>
                    <button
                      type="button"
                      className={styles.enrollButton}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEnroll(student);
                      }}
                      disabled={isEnrolling}
                    >
                      {isEnrolling && selectedStudent?.id === student.id ? (
                        <LuLoader className={styles.buttonLoader} size={16} />
                      ) : (
                        <LuUserPlus size={16} />
                      )}
                      <span>Enroll</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!searchQuery.trim() && (
          <div className={styles.helpText}>
            <p>Enter a student's name, email, or ID to search.</p>
            <p className={styles.helpSubtext}>
              The search will return up to 3 matching results.
            </p>
          </div>
        )}
      </div>
    </BaseModal>
  );
}
