// src/app/features/mcp-client/store/mcp-client.selectors.ts
import { createFeatureSelector, createSelector } from '@ngrx/store';
import { McpClientState } from './mcp-client.state';

export const selectMcpClientState = createFeatureSelector<McpClientState>('mcpClient');

// Basic Selectors
export const selectServers = createSelector(
  selectMcpClientState,
  (state) => state.servers
);

export const selectSchemas = createSelector(
  selectMcpClientState,
  (state) => state.schemas
);

export const selectSelectedServerId = createSelector(
  selectMcpClientState,
  (state) => state.selectedServerId
);

export const selectCurrentQuery = createSelector(
  selectMcpClientState,
  (state) => state.currentQuery
);

export const selectToolContext = createSelector(
  selectMcpClientState,
  (state) => state.toolContext
);

export const selectExecutionHistory = createSelector(
  selectMcpClientState,
  (state) => state.executionHistory
);

export const selectLoading = createSelector(
  selectMcpClientState,
  (state) => state.loading
);

export const selectError = createSelector(
  selectMcpClientState,
  (state) => state.error
);

export const selectConfig = createSelector(
  selectMcpClientState,
  (state) => state.config
);

// Computed Selectors
export const selectSelectedServer = createSelector(
  selectServers,
  selectSelectedServerId,
  (servers, selectedId) => servers.find(s => s.name === selectedId)
);

export const selectSelectedServerSchema = createSelector(
  selectSchemas,
  selectSelectedServerId,
  (schemas, selectedId) => selectedId ? schemas[selectedId] : null
);

export const selectHasServers = createSelector(
  selectServers,
  (servers) => servers.length > 0
);

export const selectCanExecuteQuery = createSelector(
  selectSelectedServer,
  selectSelectedServerSchema,
  (server, schema) => !!server && !!schema
);

export const selectLatestExecution = createSelector(
  selectExecutionHistory,
  (history) => history.length > 0 ? history[0] : null
);

export const selectExecutionStats = createSelector(
  selectExecutionHistory,
  (history) => ({
    total: history.length,
    successful: history.filter(e => e.status === 'success').length,
    failed: history.filter(e => e.status === 'error').length,
    pending: history.filter(e => e.status === 'pending').length
  })
);
