// src/app/features/mcp-client/store/mcp-client.actions.ts
import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { McpServer, ApiSchema, ToolContext, ExecutionResult, McpClientQuery } from '../../../shared/models';

export const McpClientActions = createActionGroup({
  source: 'MCP Client',
  events: {
    // Discovery Actions
    'Discover Servers': emptyProps(),
    'Discover Servers Success': props<{ servers: McpServer[] }>(),
    'Discover Servers Failure': props<{ error: string }>(),

    'Load Schema': props<{ server: McpServer }>(),
    'Load Schema Success': props<{ serverId: string; schema: ApiSchema }>(),
    'Load Schema Failure': props<{ serverId: string; error: string }>(),

    // Query Actions
    'Submit Query': props<{ query: McpClientQuery }>(),
    'Generate Tool Context': props<{ query: string; schema: ApiSchema }>(),
    'Generate Tool Context Success': props<{ toolContext: ToolContext }>(),
    'Generate Tool Context Failure': props<{ error: string }>(),

    // Execution Actions
    'Execute Tool Context': props<{ toolContext: ToolContext }>(),
    'Execute Tool Context Success': props<{ result: ExecutionResult }>(),
    'Execute Tool Context Failure': props<{ error: string }>(),

    // UI Actions
    'Clear Results': emptyProps(),
    'Set Loading': props<{ loading: boolean }>(),
    'Set Error': props<{ error: string | null }>(),
    'Select Server': props<{ serverId: string }>(),
    
    // Config Actions
    'Load Config': emptyProps(),
    'Load Config Success': props<{ config: any }>(),
    'Load Config Failure': props<{ error: string }>(),
  }
});
