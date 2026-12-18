export type RoomTtlMinutes = 15 | 60 | 1440;

export interface Participant {
  id: string;
  codename: string;
  avatar: string;
  color: string;
  isHost: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderCodename: string;
  senderAvatar: string;
  senderColor: string;
  ciphertext: string;
  iv?: string;
  createdAt: number;
  burnSeconds?: number;
  expiresAt?: number;
  reactions: Record<string, string[]>;
}

export interface QaAnswer {
  id: string;
  authorCodename: string;
  authorAvatar: string;
  authorColor: string;
  ciphertext: string;
  iv?: string;
  createdAt: number;
}

export interface QaItem {
  id: string;
  authorCodename: string;
  authorAvatar: string;
  authorColor: string;
  ciphertext: string;
  iv?: string;
  createdAt: number;
  upvoterIds: string[];
  answers: QaAnswer[];
}

export interface PollOption {
  text: string;
  iv?: string;
  voterIds: string[];
}

export interface PollItem {
  id: string;
  authorCodename: string;
  question: string;
  questionIv?: string;
  options: PollOption[];
  createdAt: number;
}

export interface DoodleStroke {
  id: string;
  points: number[];
  color: string;
  width: number;
  isEraser?: boolean;
}

export interface RoomInfo {
  code: string;
  e2ee: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface RoomSnapshot extends RoomInfo {
  participants: Participant[];
  messages: ChatMessage[];
  qaItems: QaItem[];
  polls: PollItem[];
  doodles: DoodleStroke[];
}
