export interface HistoryItem {
  id: string;
  prompt: string;
  image: string; // base64 data URL
}

export interface Chat {
  id: string;
  title: string;
  history: HistoryItem[];
  createdAt: string;
}
