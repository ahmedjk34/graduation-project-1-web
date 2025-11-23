export interface Chat {
  id: string;
  user_id: string | null;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  role: "USER" | "AI";
  content: string;
  created_at: string;
  metadata?: {
    sources?: RAGSource[];
    used_queries?: string[];
    [key: string]: any;
  };
}

//Response types inspired from backend API

export interface RAGSource {
  page: number;
  source: string;
}

export interface RAGResponse {
  answer: string;
  question: string;
  sources: RAGSource[];
  used_queries: string[];
}
