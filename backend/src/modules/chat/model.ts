export interface ChatMessageInput {
  role?: string;
  content?: string;
}

export interface ChatRequestBody {
  messages?: ChatMessageInput[];
  lang?: string;
}
