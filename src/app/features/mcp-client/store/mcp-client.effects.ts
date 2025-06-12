// src/app/features/mcp-client/store/mcp-client.effects.ts
import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of, switchMap, map, catchError, withLatestFrom, mergeMap, tap } from 'rxjs';
import { McpClientActions } from './mcp-client.actions';
import { selectSelectedServerSchema, selectCurrentQuery } from './mcp-client.selectors';
import { McpDiscoveryService } from '../../../core/services/mcp-discovery.service';
import { LlmQueryService } from '../../../core/services/llm-query.service';
import { ToolExecutionService } from '../../../core/services/tool-execution.service';

@Injectable()
export class McpClientEffects {
  constructor(
    private actions$: Actions,
    private store: Store,
    private discoveryService: McpDiscoveryService,
    private llmService: LlmQueryService,
    private executionService: ToolExecutionService
  ) {}

  /**
   * Discover MCP servers from configuration
   */
  discoverServers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.discoverServers),
      switchMap(() =>
        this.discoveryService.discoverServers().pipe(
          map(servers => McpClientActions.discoverServersSuccess({ servers })),
          catchError(error => 
            of(McpClientActions.discoverServersFailure({ 
              error: `Failed to discover servers: ${error.message}` 
            }))
          )
        )
      )
    )
  );

  /**
   * Load schema for a specific server
   */
  loadSchema$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.loadSchema),
      mergeMap(({ server }) =>
        this.discoveryService.loadServerSchema(server).pipe(
          map(schema => McpClientActions.loadSchemaSuccess({ 
            serverId: server.name, 
            schema 
          })),
          catchError(error =>
            of(McpClientActions.loadSchemaFailure({
              serverId: server.name,
              error: `Failed to load schema: ${error.message}`
            }))
          )
        )
      )
    )
  );

  /**
   * Process submitted query - start the workflow
   */
  submitQuery$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.submitQuery),
      withLatestFrom(this.store.select(selectSelectedServerSchema)),
      switchMap(([{ query }, schema]) => {
        if (!schema) {
          return of(McpClientActions.generateToolContextFailure({
            error: 'No server schema available. Please select a server first.'
          }));
        }

        // For now, we'll bypass LLM if requested, otherwise proceed with generation
        if (query.bypassLlm) {
          // Return a test tool context (useful for development)
          const testToolContext = this.createTestToolContext();
          return of(McpClientActions.generateToolContextSuccess({ 
            toolContext: testToolContext 
          }));
        }

        return of(McpClientActions.generateToolContext({ 
          query: query.query, 
          schema 
        }));
      })
    )
  );

  /**
   * Generate tool context from LLM
   */
  generateToolContext$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.generateToolContext),
      switchMap(({ query, schema }) => {
        // For demo purposes, we'll need API key from environment or config
        const apiKey = this.getOpenAiApiKey();
        
        if (!apiKey) {
          return of(McpClientActions.generateToolContextFailure({
            error: 'OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.'
          }));
        }

        return this.llmService.generateToolContext(query, schema, apiKey).pipe(
          map(toolContext => McpClientActions.generateToolContextSuccess({ toolContext })),
          catchError(error =>
            of(McpClientActions.generateToolContextFailure({
              error: `Failed to generate tool context: ${error.message}`
            }))
          )
        );
      })
    )
  );

  /**
   * Auto-execute tool context after successful generation
   */
  autoExecuteToolContext$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.generateToolContextSuccess),
      map(({ toolContext }) => McpClientActions.executeToolContext({ toolContext }))
    )
  );

  /**
   * Execute tool context against MCP servers
   */
  executeToolContext$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.executeToolContext),
      withLatestFrom(this.store.select(selectCurrentQuery)),
      switchMap(([{ toolContext }, currentQuery]) => {
        const executionId = this.generateExecutionId();
        
        return this.executionService.executeToolContext(toolContext, executionId).pipe(
          map(result => {
            // Add the current query to the result
            result.query = currentQuery;
            return McpClientActions.executeToolContextSuccess({ result });
          }),
          catchError(error =>
            of(McpClientActions.executeToolContextFailure({
              error: `Failed to execute tool context: ${error.message}`
            }))
          )
        );
      })
    )
  );

  /**
   * Load configuration on app start
   */
  loadConfig$ = createEffect(() =>
    this.actions$.pipe(
      ofType(McpClientActions.loadConfig),
      switchMap(() =>
        // Load app configuration - could be from environment, local storage, etc.
        of({
          openaiApiKey: this.getOpenAiApiKey(),
          defaultModel: 'gpt-4',
          serverUrl: 'http://localhost:5656/api',
          discoveryConfigPath: '/assets/mcp-server-discovery.json',
          promptPath: '/assets/mcp.prompt'
        }).pipe(
          map(config => McpClientActions.loadConfigSuccess({ config })),
          catchError(error =>
            of(McpClientActions.loadConfigFailure({
              error: `Failed to load config: ${error.message}`
            }))
          )
        )
      )
    )
  );

  /**
   * Log important actions for debugging
   */
  logActions$ = createEffect(() =>
    this.actions$.pipe(
      tap(action => {
        if (action.type.includes('Success') || action.type.includes('Failure')) {
          console.log(`[MCP Effects] ${action.type}:`, action);
        }
      })
    ), 
    { dispatch: false }
  );

  private getOpenAiApiKey(): string | null {
    // Try multiple sources for API key
    return (
      localStorage.getItem('openai_api_key') ||
      sessionStorage.getItem('openai_api_key') ||
      (window as any).OPENAI_API_KEY ||
      null
    );
  }

  private generateExecutionId(): string {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private createTestToolContext() {
    // Create a test tool context for development/testing
    return {
      resources: [
        {
          method: 'GET' as const,
          base_url: 'http://localhost:5656/api',
          path: '/Customer',
          query_params: [
            {
              name: 'credit_limit',
              op: 'gt' as const,
              val: 1000
            }
          ]
        }
      ]
    };
  }
}