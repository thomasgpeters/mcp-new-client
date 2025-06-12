// src/app/features/mcp-client/store/mcp-client.state.ts
import { McpServer, ApiSchema, ToolContext, ExecutionResult } from '../../../shared/models';

export interface McpClientState {
  // Discovery
  servers: McpServer[];
  schemas: Record<string, ApiSchema>;
  selectedServerId: string | null;
  
  // Query & Execution
  currentQuery: string;
  toolContext: ToolContext | null;
  executionHistory: ExecutionResult[];
  
  // UI State
  loading: boolean;
  error: string | null;
  
  // Config
  config: any;
}

export const initialMcpClientState: McpClientState = {
  servers: [],
  schemas: {},
  selectedServerId: null,
  currentQuery: '',
  toolContext: null,
  executionHistory: [],
  loading: false,
  error: null,
  config: null
};
