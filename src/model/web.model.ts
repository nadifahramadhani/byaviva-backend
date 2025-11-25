// src/model/web.model.ts
export interface WebResponse<T = any> {
  data?: T;
  error?: boolean;
  message?: string;
  status?: number;
}
