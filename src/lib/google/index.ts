"use server";

import { google } from "googleapis";

const CONFIG = {
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  redirectUri: process.env.GOOGLE_REDIRECT_URI,
  refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
};

if (!CONFIG.clientId || !CONFIG.clientSecret || !CONFIG.redirectUri) {
  throw new Error("Google OAuth configuration is missing");
}

if (!CONFIG.refreshToken) {
  throw new Error("Google refresh token is missing");
}

const oauth2Client = new google.auth.OAuth2(
  CONFIG.clientId,
  CONFIG.clientSecret,
  CONFIG.redirectUri
);

// Attach refresh token so access tokens can be generated automatically
oauth2Client.setCredentials({
  refresh_token: CONFIG.refreshToken,
});

// Returns an authenticated Google Drive client
// Uses OAuth2 credentials configured at startup
// Centralizes Drive client creation
async function getDriveClient() {
  // 1. Initialize Google Drive client with OAuth credentials
  const drive = google.drive({
    version: "v3",
    auth: oauth2Client,
  });

  // 2. Return authenticated Drive client
  return drive;
}

// Uploads a video file to Google Drive
// Optionally uploads into a specific folder
// Returns file ID and public URLs
export async function uploadVideoToDrive(
  file: File,
  folderId?: string
): Promise<{
  fileId: string;
  publicUrl: string;
  webViewLink: string;
}> {
  try {
    // 1. Get authenticated Drive client
    const drive = await getDriveClient();

    // 2. Convert browser File into a Node.js Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 3. Generate a unique filename using a timestamp
    const timestamp = Date.now();
    const fileName = `${timestamp}-${file.name}`;

    // 4. Upload file to Google Drive
    const uploadResponse = await drive.files.create({
      requestBody: {
        name: fileName,
        mimeType: file.type,
        parents: folderId ? [folderId] : undefined,
      },
      media: {
        mimeType: file.type,
        body: buffer,
      },
      fields: "id, webViewLink, webContentLink",
    });

    // 5. Validate upload response
    const fileId = uploadResponse.data.id;
    if (!fileId) {
      throw new Error("Failed to upload file: No file ID returned");
    }

    // 6. Make the uploaded file publicly readable
    await drive.permissions.create({
      fileId: fileId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    });

    // 7. Build public access URLs
    const publicUrl =
      uploadResponse.data.webContentLink ||
      `https://drive.google.com/uc?export=download&id=${fileId}`;

    const webViewLink =
      uploadResponse.data.webViewLink ||
      `https://drive.google.com/file/d/${fileId}/view`;

    // 8. Return file metadata and URLs
    return {
      fileId,
      publicUrl,
      webViewLink,
    };
  } catch (error) {
    // 9. Normalize and rethrow upload errors
    console.error("Error uploading to Google Drive:", error);
    throw new Error(
      `Failed to upload file to Google Drive: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

// Deletes a file from Google Drive by file ID
// Permanently removes the file
// Used for cleanup and rollback flows
export async function deleteFileFromDrive(fileId: string): Promise<void> {
  try {
    // 1. Get authenticated Drive client
    const drive = await getDriveClient();

    // 2. Delete file by ID
    await drive.files.delete({
      fileId: fileId,
    });
  } catch (error) {
    // 3. Normalize and rethrow deletion errors
    console.error("Error deleting file from Google Drive:", error);
    throw new Error(
      `Failed to delete file from Google Drive: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

// Generates a Google OAuth authorization URL
// Used during initial setup to obtain a refresh token
// Must be opened in a browser by a user
export async function getGoogleAuthUrl(): Promise<string> {
  // 1. Generate OAuth consent URL with offline access
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: [
      "https://www.googleapis.com/auth/drive.file",
      "https://www.googleapis.com/auth/drive",
    ],
    prompt: "consent",
  });

  // 2. Return authorization URL
  return authUrl;
}

// Extracts a Google Drive file ID from a URL
// Supports both web view and download URLs
// Returns null if no ID is found
export function extractFileIdFromUrl(url: string): string | null {
  // 1. Define supported Drive URL patterns
  const patterns = [/\/file\/d\/([a-zA-Z0-9_-]+)/, /[?&]id=([a-zA-Z0-9_-]+)/];

  // 2. Attempt to match each pattern
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  // 3. Return null if no file ID was found
  return null;
}
