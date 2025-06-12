// src/app/shared/models/mcp-server.model.ts
export interface McpServerConfig {
  servers: McpServer[];
}

export interface McpServer {
  name: string;
  description: string;
  schema_url: string;
  base_url: string;
}

export interface ApiSchema {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  servers: Array<{
    url: string;
    description?: string;
  }>;
  paths: Record<string, any>;
  components?: {
    schemas?: Record<string, any>;
  };
}
