//temp chat type, would change after DB design
export interface Chat {
  id: string;
  name: string;
  timestamp: number;
}

//temp message type, would change after DB design
export interface Message {
  id: string;
  role: "USER" | "AI";
  content: string;
}
