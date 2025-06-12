import { ToolContext } from "./tool-context.model";

// src/app/shared/models/execution.model.ts
export interface ExecutionResult {
  id: string;
  timestamp: Date;
  query: string;
  toolContext: ToolContext;
  results: ApiResponse[];
  status: 'pending' | 'success' | 'error';
  error?: string;
}

export interface ApiResponse {
  method: string;
  url: string;
  status: number;
  data: any;
  headers?: Record<string, string>;
  executionTime?: number;
}