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
