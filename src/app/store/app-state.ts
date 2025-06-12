// src/app/store/app.state.ts
import { McpClientState } from '../features/mcp-client/store/mcp-client.state';

export interface AppState {
  mcpClient: McpClientState;
}
