//Will style the component better later, that's why it was moved separately
import React from "react";
import ChatMessage from "./ChatMessage";
import { Message } from "@/types";

interface Props {
  messages: Message[];
}

function ChatMessagesContainer({ messages }: Props) {
  return (
    <div>
      {messages.map((msg) => (
        <ChatMessage key={msg.id} role={msg.role} content={msg.content} />
      ))}
    </div>
  );
}

export default ChatMessagesContainer;
