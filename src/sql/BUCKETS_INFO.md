# Supabase Storage Buckets Configuration

## 1. Assignments Bucket

**Purpose:** Store assignment files created by instructors (images, PDFs, Word docs, compressed files with code / schematics)

**Configuration:**

- **Name:** `assignments`
- **Public bucket:** ON
- **File size limit:** 5 MB
- **Allowed MIME types:**
  - `image/*` (all images)
  - `application/pdf`
  - `application/msword`
  - `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
  - `application/zip`
  - `application/x-rar-compressed`
  - `application/vnd.rar`

**Use case:** Teachers upload assignment instructions, reference images, PDF handouts, compressed resource files

---

## 2. Submissions Bucket

**Purpose:** Store student assignment submissions (images, PDFs, Word docs, PowerPoint, ZIP/RAR archives)

**Configuration:**

- **Name:** `submissions`
- **Public bucket:** ON
- **File size limit:** 50 MB
- **Allowed MIME types:**
  - `image/*` (all images)
  - `application/pdf`
  - `application/msword`
  - `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
  - `application/vnd.ms-powerpoint`
  - `application/vnd.openxmlformats-officedocument.presentationml.presentation`
  - `application/zip`
  - `application/x-rar-compressed`
  - `application/vnd.rar`

**Use case:** Students upload their completed assignments, project files, written reports, presentations, compressed folders with multiple files or schematics

---

## 3. Modules Bucket

**Purpose:** Store course material slides and presentations

**Configuration:**

- **Name:** `modules`
- **Public bucket:** ON
- **File size limit:** 40 MB
- **Allowed MIME types:**
  - `application/pdf`
  - `application/vnd.ms-powerpoint`
  - `application/vnd.openxmlformats-officedocument.presentationml.presentation`
  - `application/zip`
  - `application/x-rar-compressed`
  - `application/vnd.rar`

---
## Image from the Dashboard
<img width="1298" height="621" alt="image" src="https://github.com/user-attachments/assets/1d0819e4-7f43-4c78-8199-303becd1b728" />


**Use case:** Course slides, lecture presentations, module PDFs, compressed course material bundles

---

## Notes

- All buckets are set to **PUBLIC** for easier coding (grad project - internal use only)
- No RLS policies configured
- File size limits optimized for typical educational content


