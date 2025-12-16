"use server";
import { createAnonClient } from "@/lib/supabase/server";

export async function uploadFile(file: File, bucket: string, path?: string) {
  try {
    const supabase = await createAnonClient();
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path ?? file.name, file, { upsert: true }); //upsert so it's also used for editing files [overwrite if the file already exists]

    if (error) {
      throw new Error(error.message);
    }

    // Ensure fullPath doesn't include bucket name prefix
    // Supabase's fullPath should be just the path within the bucket
    let cleanPath = data.fullPath;
    if (cleanPath.startsWith(`${bucket}/`)) {
      cleanPath = cleanPath.replace(new RegExp(`^${bucket}/`), "");
    }

    return cleanPath;
  } catch (error: any) {
    throw new Error(error.message);
  }
}

export async function deleteFile(fileName: string, bucket: string) {
  try {
    const supabase = await createAnonClient();
    const { error } = await supabase.storage.from(bucket).remove([fileName]);

    if (error) {
      throw new Error(error.message);
    }
  } catch (error: any) {
    throw new Error(error.message);
  }
}

export async function serveFile(fileName: string, bucket: string) {
  try {
    const supabase = await createAnonClient();
    // Ensure fileName doesn't include bucket name prefix
    // Supabase getPublicUrl automatically adds the bucket name to the URL
    const cleanPath = fileName.startsWith(`${bucket}/`)
      ? fileName.replace(new RegExp(`^${bucket}/`), "")
      : fileName;
    const { data } = await supabase.storage
      .from(bucket)
      .getPublicUrl(cleanPath);
    return data.publicUrl;
  } catch (error: any) {
    throw new Error(error.message);
  }
}

//Fetch the deck ids for a course, this represents slides stored on the RAG DB in backend
export async function fetchCourseDeckIds(courseId: string): Promise<string[]> {
  const supabase = await createAnonClient();
  const { data, error } = await supabase
    .from("slide_decks")
    .select("deck_id")
    .eq("course_id", courseId);

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return [];
  }

  return data.map((deck) => deck.deck_id);
}
