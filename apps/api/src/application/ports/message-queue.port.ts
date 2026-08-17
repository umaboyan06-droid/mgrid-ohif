export interface QueueMessage {
  topic: string;
  payload: unknown;
}

export interface MessageQueuePort {
  publish(topic: string, payload: unknown): Promise<void>;
  subscribe(topic: string, handler: (payload: unknown) => Promise<void>): Promise<void>;
  close?(): Promise<void>;
}
