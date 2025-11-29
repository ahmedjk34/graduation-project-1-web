import { createAnonClient } from "@/lib/supabase/client";
import { Chat, Message } from "@/types";

export async function createChat(
  userId: string | null,
  name: string
): Promise<Chat> {
  const supabase = createAnonClient();

  const { data, error } = await supabase
    .from("chats")
    .insert({
      user_id: userId,
      name,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create chat: ${error.message}`);
  }

  return {
    id: data.id,
    user_id: data.user_id,
    name: data.name,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

export async function getUserChats(userId: string): Promise<Chat[]> {
  const supabase = createAnonClient();

  const { data, error } = await supabase
    .from("chats")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch chats: ${error.message}`);
  }

  return data.map((chat) => ({
    id: chat.id,
    user_id: chat.user_id,
    name: chat.name,
    created_at: chat.created_at,
    updated_at: chat.updated_at,
  }));
}

export async function getChatMessages(chatId: string): Promise<Message[]> {
  const supabase = createAnonClient();

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch messages: ${error.message}`);
  }

  return data.map((msg) => ({
    id: msg.id,
    chat_id: msg.chat_id,
    role: msg.role as "USER" | "AI",
    content: msg.content,
    created_at: msg.created_at,
    metadata: msg.metadata || undefined,
  }));
}

export async function saveMessage(
  chatId: string,
  role: "USER" | "AI",
  content: string,
  metadata?: any
): Promise<Message> {
  const supabase = createAnonClient();

  const { data, error } = await supabase
    .from("messages")
    .insert({
      chat_id: chatId,
      role,
      content,
      metadata: metadata || null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to save message: ${error.message}`);
  }

  return {
    id: data.id,
    chat_id: data.chat_id,
    role: data.role as "USER" | "AI",
    content: data.content,
    created_at: data.created_at,
    metadata: data.metadata || undefined,
  };
}

export async function updateChatName(
  chatId: string,
  name: string
): Promise<void> {
  const supabase = createAnonClient();

  const { error } = await supabase
    .from("chats")
    .update({ name })
    .eq("id", chatId);

  if (error) {
    throw new Error(`Failed to update chat name: ${error.message}`);
  }
}

export async function deleteChat(chatId: string): Promise<void> {
  const supabase = createAnonClient();

  const { error } = await supabase.from("chats").delete().eq("id", chatId);

  if (error) {
    throw new Error(`Failed to delete chat: ${error.message}`);
  }
}
