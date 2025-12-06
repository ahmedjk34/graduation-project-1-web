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

    return data.fullPath;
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
    const { data } = await supabase.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  } catch (error: any) {
    throw new Error(error.message);
  }
}
