export interface CallbackPayload {
  studyId: string;
  status: string;
  data?: unknown;
}

export interface CallbackHandlerPort {
  handle(payload: CallbackPayload): Promise<void>;
}
