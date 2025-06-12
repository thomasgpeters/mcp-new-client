// src/app/features/mcp-client/store/mcp-client.reducer.ts
import { createReducer, on } from '@ngrx/store';
import { McpClientActions } from './mcp-client.actions';
import { initialMcpClientState } from './mcp-client.state';

export const mcpClientReducer = createReducer(
  initialMcpClientState,

  // Discovery
  on(McpClientActions.discoverServers, (state) => ({
    ...state,
    loading: true,
    error: null
  })),

  on(McpClientActions.discoverServersSuccess, (state, { servers }) => ({
    ...state,
    servers,
    loading: false,
    error: null
  })),

  on(McpClientActions.discoverServersFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Schema Loading
  on(McpClientActions.loadSchema, (state) => ({
    ...state,
    loading: true
  })),

  on(McpClientActions.loadSchemaSuccess, (state, { serverId, schema }) => ({
    ...state,
    schemas: {
      ...state.schemas,
      [serverId]: schema
    },
    loading: false
  })),

  on(McpClientActions.loadSchemaFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Query Processing
  on(McpClientActions.submitQuery, (state, { query }) => ({
    ...state,
    currentQuery: query.query,
    loading: true,
    error: null
  })),

  on(McpClientActions.generateToolContext, (state) => ({
    ...state,
    loading: true
  })),

  on(McpClientActions.generateToolContextSuccess, (state, { toolContext }) => ({
    ...state,
    toolContext,
    loading: false
  })),

  on(McpClientActions.generateToolContextFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // Execution
  on(McpClientActions.executeToolContext, (state) => ({
    ...state,
    loading: true
  })),

  on(McpClientActions.executeToolContextSuccess, (state, { result }) => ({
    ...state,
    executionHistory: [result, ...state.executionHistory],
    loading: false
  })),

  on(McpClientActions.executeToolContextFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error
  })),

  // UI Actions
  on(McpClientActions.clearResults, (state) => ({
    ...state,
    executionHistory: [],
    toolContext: null,
    currentQuery: '',
    error: null
  })),

  on(McpClientActions.setLoading, (state, { loading }) => ({
    ...state,
    loading
  })),

  on(McpClientActions.setError, (state, { error }) => ({
    ...state,
    error,
    loading: false
  })),

  on(McpClientActions.selectServer, (state, { serverId }) => ({
    ...state,
    selectedServerId: serverId
  })),

  // Config
  on(McpClientActions.loadConfigSuccess, (state, { config }) => ({
    ...state,
    config
  }))
);
