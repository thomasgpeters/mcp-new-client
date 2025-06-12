// src/app/shared/models/app-config.model.ts
export interface AppConfig {
  openaiApiKey?: string;
  defaultModel: string;
  serverUrl: string;
  discoveryConfigPath: string;
  promptPath: string;
}

export interface McpClientQuery {
  query: string;
  useTestSchema?: boolean;
  bypassLlm?: boolean;
}
