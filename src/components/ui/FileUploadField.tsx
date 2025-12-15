"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import axios from "axios";

import styles from "./FileUploadField.module.css";

export type FileUploadClearOptions = { deleteRemote?: boolean };

export interface FileUploadHandle {
  clear: (options?: FileUploadClearOptions) => Promise<boolean>;
}

export interface FileUploadFieldProps {
  active?: boolean;
  className?: string;
  title: string;
  hint?: string;
  accept?: string;
  uploadEndpoint: string;
  deleteEndpoint?: string;
  storageBucket?: string;
  formData?: Record<string, string>;
  disabled?: boolean;
  maxFileSizeBytes?: number;
  maxFileSizeErrorMessage?: string;
  acceptedMimeTypes?: string[];
  acceptedMimeTypePrefixes?: string[];
  unsupportedFileTypeErrorMessage?: string;
  uploadErrorFallback?: string;
  deleteErrorFallback?: string;
  selectButtonText: string;
  uploadingButtonText?: string;
  hasFileButtonText?: string;
  showCurrentFileHint?: boolean;
  currentFileHintPrefix?: string;
  currentFileFallbackName?: string;
  initialUrl?: string | null;
  initialFileName?: string | null;
  initialPath?: string | null;
  onUrlChange?: (url: string | null) => void;
  onBusyChange?: (busy: boolean) => void;
}

function stripQueryString(value: string): string {
  return value.split("?")[0] ?? value;
}

function tryDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function deriveFileNameFromUrl(url: string): string | null {
  const cleanUrl = stripQueryString(url);
  const lastPart = cleanUrl.split("/").filter(Boolean).pop();
  if (!lastPart) return null;

  const decoded = tryDecodeURIComponent(lastPart);
  const timestampMatch = decoded.match(/^\d+-(.+)$/);
  const withoutTimestamp = timestampMatch?.[1] ? timestampMatch[1] : decoded;

  const trimmed = withoutTimestamp.trim();
  return trimmed ? trimmed : null;
}

function deriveSupabasePathFromPublicUrl(
  url: string,
  bucket: string
): string | null {
  const cleanUrl = stripQueryString(url);

  const publicMarker = `/public/${bucket}/`;
  const idx = cleanUrl.indexOf(publicMarker);
  if (idx !== -1) {
    const path = cleanUrl.slice(idx + publicMarker.length);
    return path ? path : null;
  }

  const bucketMarker = `/${bucket}/`;
  const lastIdx = cleanUrl.lastIndexOf(bucketMarker);
  if (lastIdx !== -1) {
    const path = cleanUrl.slice(lastIdx + bucketMarker.length);
    return path ? path : null;
  }

  return null;
}

export const FileUploadField = forwardRef<FileUploadHandle, FileUploadFieldProps>(
  function FileUploadField(
    {
      active = true,
      className = "",
      title,
      hint,
      accept,
      uploadEndpoint,
      deleteEndpoint,
      storageBucket,
      formData,
      disabled = false,
      maxFileSizeBytes,
      maxFileSizeErrorMessage,
      acceptedMimeTypes,
      acceptedMimeTypePrefixes,
      unsupportedFileTypeErrorMessage,
      uploadErrorFallback = "Failed to upload file",
      deleteErrorFallback = "Failed to delete file",
      selectButtonText,
      uploadingButtonText = "Uploading...",
      hasFileButtonText,
      showCurrentFileHint = false,
      currentFileHintPrefix = "Current file:",
      currentFileFallbackName = "Uploaded file",
      initialUrl = null,
      initialFileName = null,
      initialPath = null,
      onUrlChange,
      onBusyChange,
    },
    ref
  ) {
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [fileName, setFileName] = useState<string | null>(null);
    const [fileUrl, setFileUrl] = useState<string | null>(null);
    const [filePath, setFilePath] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [removingFile, setRemovingFile] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const isMountedRef = useRef(true);

    const isBusy = uploading || removingFile;

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
      };
    }, []);

    useEffect(() => {
      onBusyChange?.(isBusy);
    }, [isBusy, onBusyChange]);

    useEffect(() => {
      if (!initialUrl) {
        setFileUrl(null);
        setFileName(null);
        setFilePath(null);
        setUploadError(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      setFileUrl(initialUrl);
      setFileName(initialFileName ?? deriveFileNameFromUrl(initialUrl));

      const derivedPath =
        initialPath ??
        (storageBucket
          ? deriveSupabasePathFromPublicUrl(initialUrl, storageBucket)
          : null);
      setFilePath(derivedPath);
      setUploadError(null);
    }, [initialFileName, initialPath, initialUrl, storageBucket]);

    const validateSelectedFile = useMemo(() => {
      const hasTypeRules =
        (acceptedMimeTypes?.length ?? 0) > 0 ||
        (acceptedMimeTypePrefixes?.length ?? 0) > 0;

      return (file: File): string | null => {
        if (maxFileSizeBytes && file.size > maxFileSizeBytes) {
          return maxFileSizeErrorMessage ?? "File is too large";
        }

        if (!hasTypeRules) return null;
        if (!file.type) return unsupportedFileTypeErrorMessage ?? "Unsupported file type";

        const prefixAllowed =
          acceptedMimeTypePrefixes?.some((prefix) => file.type.startsWith(prefix)) ??
          false;
        if (prefixAllowed) return null;

        const exactAllowed = acceptedMimeTypes?.includes(file.type) ?? false;
        if (exactAllowed) return null;

        return unsupportedFileTypeErrorMessage ?? "Unsupported file type";
      };
    }, [
      acceptedMimeTypes,
      acceptedMimeTypePrefixes,
      maxFileSizeBytes,
      maxFileSizeErrorMessage,
      unsupportedFileTypeErrorMessage,
    ]);

    async function uploadFile(file: File) {
      const validationError = validateSelectedFile(file);
      if (validationError) {
        setUploadError(validationError);
        return;
      }

      setUploadError(null);
      onBusyChange?.(true);
      setUploading(true);

      try {
        const payload = new FormData();
        payload.append("file", file);
        if (formData) {
          for (const [key, value] of Object.entries(formData)) {
            payload.append(key, value);
          }
        }

        const response = await axios.post(uploadEndpoint, payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        const url = response.data?.url as string | undefined;
        const path = response.data?.path as string | undefined;

        if (!url) {
          throw new Error("Upload response did not include a file URL");
        }

        if (!isMountedRef.current) return;

        setFileName(file.name);
        setFileUrl(url);
        setFilePath(path ?? null);
        onUrlChange?.(url);
      } catch (error: any) {
        console.error("Upload error:", error);
        if (isMountedRef.current) {
          setUploadError(
            error.response?.data?.error || error.message || uploadErrorFallback
          );
          setFileName(null);
          setFileUrl(null);
          setFilePath(null);
          onUrlChange?.(null);
        }
      } finally {
        if (isMountedRef.current) {
          setUploading(false);
          onBusyChange?.(removingFile);
        }
      }
    }

    async function clearFile(
      options: FileUploadClearOptions = {}
    ): Promise<boolean> {
      const { deleteRemote = false } = options;
      const currentPath = filePath;

      if (deleteRemote && currentPath) {
        if (isMountedRef.current) {
          onBusyChange?.(true);
          setRemovingFile(true);
        }
        try {
          await axios.delete(deleteEndpoint ?? uploadEndpoint, {
            data: { path: currentPath },
          });
        } catch (error: any) {
          console.error("Error deleting file:", error);
          if (isMountedRef.current) {
            setUploadError(
              error.response?.data?.error ||
                error.message ||
                deleteErrorFallback
            );
            setRemovingFile(false);
          }
          return false;
        }
        if (isMountedRef.current) {
          setRemovingFile(false);
          onBusyChange?.(uploading);
        }
      }

      if (isMountedRef.current) {
        setFileName(null);
        setFileUrl(null);
        setFilePath(null);
        setUploadError(null);
        onUrlChange?.(null);

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }

      return true;
    }

    useImperativeHandle(
      ref,
      () => ({
        clear: clearFile,
      }),
      [clearFile]
    );

    function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
      const file = event.target.files?.[0];
      if (!file || disabled || isBusy) return;
      void uploadFile(file);
    }

    function handleDrop(event: React.DragEvent<HTMLDivElement>) {
      event.preventDefault();
      if (disabled || isBusy) return;
      setDragOver(false);
      const file = event.dataTransfer.files?.[0];
      if (!file) return;
      void uploadFile(file);
    }

    function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
      event.preventDefault();
      if (disabled || isBusy) return;
      if (!dragOver) setDragOver(true);
    }

    function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
      event.preventDefault();
      setDragOver(false);
    }

    const buttonLabel = uploading
      ? uploadingButtonText
      : fileUrl && hasFileButtonText
      ? hasFileButtonText
      : selectButtonText;

    if (!active) return null;

    return (
      <div
        className={`${styles.uploadBox} ${dragOver ? styles.uploadDragging : ""} ${className}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <p className={styles.uploadTitle}>{title}</p>
        {hint && <p className={styles.uploadHint}>{hint}</p>}
        {showCurrentFileHint && fileUrl && (
          <p className={styles.uploadHint}>
            {currentFileHintPrefix} {fileName || currentFileFallbackName}
          </p>
        )}

        <button
          type="button"
          className={styles.uploadButton}
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || uploading}
        >
          {buttonLabel}
        </button>
        <input
          type="file"
          hidden
          ref={fileInputRef}
          onChange={handleFileChange}
          accept={accept}
        />

        {fileName && (
          <div className={styles.fileRow}>
            <span className={styles.fileName}>{fileName}</span>
            <button
              type="button"
              className={styles.removeButton}
              onClick={() => void clearFile({ deleteRemote: true })}
              disabled={disabled || removingFile}
            >
              Remove
            </button>
          </div>
        )}

        {uploadError && <span className={styles.errorText}>{uploadError}</span>}
      </div>
    );
  }
);
