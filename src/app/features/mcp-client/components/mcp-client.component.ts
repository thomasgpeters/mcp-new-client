// src/app/features/mcp-client/components/mcp-client.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { 
  McpClientActions, 
  selectServers, 
  selectSelectedServer,
  selectSelectedServerSchema,
  selectCurrentQuery,
  selectToolContext,
  selectExecutionHistory,
  selectLoading,
  selectError,
  selectCanExecuteQuery,
  selectExecutionStats
} from '../store';
import { McpServer, ApiSchema, ToolContext, ExecutionResult } from '../../../shared/models';

@Component({
  selector: 'app-mcp-client',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="mcp-client-container">
      <!-- Debug info -->
      <header class="header">
        <h1>MCP Client Executor</h1>
        <p class="subtitle">Convert natural language to tool execution via MCP servers</p>
      </header>

      <!-- Query Interface -->
      <section class="query-section">
        <h2>2. Natural Language Query</h2>
        <form [formGroup]="queryForm" (ngSubmit)="submitQuery()">
          <div class="form-group">
            <label for="query">Enter your query:</label>
            <textarea 
              id="query"
              formControlName="query"
              class="query-input"
              placeholder="e.g., list customers with balance over 100"
              rows="3">
            </textarea>
          </div>

          <div class="query-options">
            <label class="checkbox-label">
              <input 
                type="checkbox" 
                formControlName="bypassLlm">
              Bypass LLM (use test query)
            </label>
          </div>

          <button 
            type="submit" 
            class="btn btn-success"
            [disabled]="!(canExecuteQuery$ | async) || (loading$ | async)">
            {{ (loading$ | async) ? 'Processing...' : 'Execute Query' }}
          </button>
        </form>
      </section>

      <!-- Tool Context Display -->
      <section *ngIf="toolContext$ | async as toolContext" class="tool-context-section">
        <h2>3. Generated Tool Context</h2>
        <div class="tool-context-display">
          <pre>{{ toolContext | json }}</pre>
        </div>
      </section>

      <!-- Execution Results -->
      <section class="results-section">
        <div class="results-header">
          <h2>4. Execution Results</h2>
          <div *ngIf="executionStats$ | async as stats" class="stats">
            Total: {{ stats.total }} | 
            Success: {{ stats.successful }} | 
            Failed: {{ stats.failed }} | 
            Pending: {{ stats.pending }}
          </div>
          <button 
            class="btn btn-secondary" 
            (click)="clearResults()"
            [disabled]="!(executionHistory$ | async)?.length">
            Clear Results
          </button>
        </div>

        <div class="execution-history">
          <div 
            *ngFor="let result of executionHistory$ | async; trackBy: trackByExecutionId" 
            class="execution-result"
            [class.success]="result.status === 'success'"
            [class.error]="result.status === 'error'"
            [class.pending]="result.status === 'pending'">
            
            <div class="result-header">
              <span class="query">{{ result.query }}</span>
              <span class="timestamp">{{ result.timestamp | date:'medium' }}</span>
              <span class="status" [class]="result.status">{{ result.status }}</span>
            </div>

            <div *ngIf="result.error" class="error-message">
              {{ result.error }}
            </div>

            <div *ngIf="result.results?.length" class="api-responses">
              <div 
                *ngFor="let response of result.results" 
                class="api-response"
                [class.success]="response.status >= 200 && response.status < 300"
                [class.error]="response.status >= 400">
                
                <div class="response-header">
                  <span class="method">{{ response.method }}</span>
                  <span class="url">{{ response.url }}</span>
                  <span class="status-code">{{ response.status }}</span>
                  <span *ngIf="response.executionTime" class="timing">
                    {{ response.executionTime }}ms
                  </span>
                </div>

                <div class="response-data">
                  <div class="json-display">
                    <!-- Table view for array data -->
                    <div *ngIf="isTableData(response.data)" class="table-view">
                      <table class="data-table">
                        <thead>
                          <tr>
                            <th *ngFor="let key of getTableKeys(response.data)">{{ key }}</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr *ngFor="let row of getTableData(response.data)">
                            <td *ngFor="let key of getTableKeys(response.data)">
                              {{ getTableValue(row, key) }}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    
                    <!-- JSON view for other data -->
                    <div *ngIf="!isTableData(response.data)" class="json-view">
                      <pre>{{ response.data | json }}</pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      <!-- Server Selection -->
      <section class="server-section">
        <h2>1. Server Discovery</h2>
        <div class="server-controls">
          <button 
            class="btn btn-primary" 
            (click)="discoverServers()"
            [disabled]="loading$ | async">
            {{ (loading$ | async) ? 'Discovering...' : 'Discover Servers' }}
          </button>
          
          <select 
            class="server-select"
            [value]="(selectedServer$ | async)?.name || ''"
            (change)="selectServer($event)"
            [disabled]="!(servers$ | async)?.length">
            <option value="">Select a server...</option>
            <option 
              *ngFor="let server of servers$ | async" 
              [value]="server.name">
              {{ server.name }} - {{ server.description }}
            </option>
          </select>
        </div>

        <div *ngIf="selectedServer$ | async as server" class="server-info">
          <h3>Selected Server: {{ server.name }}</h3>
          <p><strong>Description:</strong> {{ server.description }}</p>
          <p><strong>Base URL:</strong> {{ server.base_url }}</p>
          <p><strong>Schema URL:</strong> {{ server.schema_url }}</p>
          
          <div *ngIf="selectedServerSchema$ | async" class="schema-status">
            ✅ Schema loaded successfully
          </div>
        </div>
      </section>

      <!-- Error Display -->
      <div *ngIf="error$ | async as error" class="error-banner">
        <strong>Error:</strong> {{ error }}
      </div>

      <!-- Loading Display -->
      <div *ngIf="loading$ | async" class="loading-banner">
        <strong>Loading...</strong> Please wait
      </div>
  `,
  styles: [`
    .mcp-client-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }

    .header {
      text-align: center;
      margin-bottom: 30px;
      padding: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 8px;
    }

    .header h1 {
      margin: 0 0 10px 0;
      font-size: 2.5em;
    }

    .subtitle {
      margin: 0;
      opacity: 0.9;
    }

    section {
      margin-bottom: 30px;
      padding: 20px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }

    h2 {
      color: #333;
      border-bottom: 2px solid #eee;
      padding-bottom: 10px;
      margin-bottom: 20px;
    }

    .server-controls {
      display: flex;
      gap: 15px;
      align-items: center;
      margin-bottom: 20px;
    }

    .server-select {
      flex: 1;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
    }

    .server-info {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 4px;
      border-left: 4px solid #28a745;
    }

    .schema-status {
      color: #28a745;
      font-weight: bold;
      margin-top: 10px;
    }

    .btn {
      padding: 10px 20px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-primary {
      background: #007bff;
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background: #0056b3;
    }

    .btn-secondary {
      background: #6c757d;
      color: white;
    }

    .btn-secondary:hover:not(:disabled) {
      background: #545b62;
    }

    .btn-success {
      background: #28a745;
      color: white;
    }

    .btn-success:hover:not(:disabled) {
      background: #1e7e34;
    }

    .form-group {
      margin-bottom: 15px;
    }

    .form-group label {
      display: block;
      margin-bottom: 5px;
      font-weight: bold;
    }

    .query-input {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-family: monospace;
      resize: vertical;
    }

    .query-options {
      margin-bottom: 15px;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: normal;
    }

    .tool-context-display pre {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 4px;
      overflow-x: auto;
      border-left: 4px solid #17a2b8;
    }

    .results-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .stats {
      font-size: 14px;
      color: #666;
    }

    .execution-result {
      border: 1px solid #ddd;
      border-radius: 4px;
      margin-bottom: 15px;
      overflow: hidden;
    }

    .execution-result.success {
      border-left: 4px solid #28a745;
    }

    .execution-result.error {
      border-left: 4px solid #dc3545;
    }

    .execution-result.pending {
      border-left: 4px solid #ffc107;
    }

    .result-header {
      background: #f8f9fa;
      padding: 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 15px;
    }

    .result-header .query {
      font-weight: bold;
      flex: 1;
    }

    .result-header .status {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 12px;
      text-transform: uppercase;
    }

    .status.success {
      background: #d4edda;
      color: #155724;
    }

    .status.error {
      background: #f8d7da;
      color: #721c24;
    }

    .status.pending {
      background: #fff3cd;
      color: #856404;
    }

    .error-message {
      padding: 15px;
      background: #f8d7da;
      color: #721c24;
      border-top: 1px solid #f5c6cb;
    }

    .api-responses {
      padding: 15px;
    }

    .api-response {
      border: 1px solid #eee;
      border-radius: 4px;
      margin-bottom: 10px;
    }

    .api-response.success {
      border-left: 3px solid #28a745;
    }

    .api-response.error {
      border-left: 3px solid #dc3545;
    }

    .response-header {
      background: #f8f9fa;
      padding: 10px 15px;
      display: flex;
      gap: 15px;
      align-items: center;
      font-family: monospace;
      font-size: 12px;
    }

    .response-header .method {
      background: #007bff;
      color: white;
      padding: 2px 6px;
      border-radius: 2px;
    }

    .response-header .status-code {
      font-weight: bold;
    }

    .response-data {
      padding: 15px;
      max-height: 300px;
      overflow-y: auto;
    }

    /* JSON Display Styles */
    .json-display {
      font-family: monospace;
      font-size: 12px;
    }

    .table-view {
      overflow-x: auto;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }

    .data-table th,
    .data-table td {
      border: 1px solid #ddd;
      padding: 8px;
      text-align: left;
    }

    .data-table th {
      background-color: #f2f2f2;
      font-weight: bold;
    }

    .data-table tr:nth-child(even) {
      background-color: #f9f9f9;
    }

    .json-view pre {
      background: #f8f9fa;
      padding: 10px;
      border-radius: 4px;
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .test-results {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 4px;
      margin-top: 15px;
    }

    .test-results ul {
      margin: 10px 0;
      padding-left: 20px;
    }

    .test-results li {
      margin: 5px 0;
    }

    .error-banner {
      position: fixed;
      top: 20px;
      right: 20px;
      background: #f8d7da;
      color: #721c24;
      padding: 15px;
      border-radius: 4px;
      border: 1px solid #f5c6cb;
      max-width: 400px;
      z-index: 1000;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    }

    .loading-banner {
      position: fixed;
      top: 70px;
      right: 20px;
      background: #d4edda;
      color: #155724;
      padding: 15px;
      border-radius: 4px;
      border: 1px solid #c3e6cb;
      max-width: 400px;
      z-index: 1000;
      box-shadow: 0 4px 15px rgba(0,0,0,0.2);
    }
  `]
})
export class McpClientComponent implements OnInit {
  private store = inject(Store);
  private fb = inject(FormBuilder);

  // Observables
  servers$ = this.store.select(selectServers);
  selectedServer$ = this.store.select(selectSelectedServer);
  selectedServerSchema$ = this.store.select(selectSelectedServerSchema);
  currentQuery$ = this.store.select(selectCurrentQuery);
  toolContext$ = this.store.select(selectToolContext);
  executionHistory$ = this.store.select(selectExecutionHistory);
  loading$ = this.store.select(selectLoading);
  error$ = this.store.select(selectError);
  canExecuteQuery$ = this.store.select(selectCanExecuteQuery);
  executionStats$ = this.store.select(selectExecutionStats);

  queryForm!: FormGroup;

  ngOnInit() {
    console.log('🚀 MCP Client Component ngOnInit called');
    this.initializeForm();
    this.initializeApp();
  }

  private initializeForm() {
    try {
      this.queryForm = this.fb.group({
        query: ['list customers with balance over 100', Validators.required],
        bypassLlm: [true] // Default to true for development
      });
      console.log('✅ Form initialized successfully');
    } catch (error) {
      console.error('❌ Form initialization failed:', error);
    }
  }

  private initializeApp() {
    try {
      // Load configuration and discover servers on startup
      this.store.dispatch(McpClientActions.loadConfig());
      console.log('✅ Config loading dispatched');
    } catch (error) {
      console.error('❌ App initialization failed:', error);
    }
  }

  submitQuery() {
    if (this.queryForm.valid) {
      const formValue = this.queryForm.value;
      console.log('🚀 Submitting query:', formValue);
      this.store.dispatch(McpClientActions.submitQuery({
        query: {
          query: formValue.query,
          bypassLlm: formValue.bypassLlm
        }
      }));
    } else {
      console.warn('❌ Form is invalid:', this.queryForm.errors);
    }
  }

  clearResults() {
    this.store.dispatch(McpClientActions.clearResults());
  }

  trackByExecutionId(index: number, result: ExecutionResult): string {
    return result.id;
  }

  // Inline JSON viewer methods
  isTableData(data: any): boolean {
    return data?.data && Array.isArray(data.data) && data.data.length > 0;
  }

  getTableData(data: any): any[] {
    return data?.data || [];
  }

  getTableKeys(data: any): string[] {
    if (!this.isTableData(data)) return [];
    
    const keys = new Set<string>();
    this.getTableData(data).forEach(row => {
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(key => keys.add(key));
      }
    });
    return Array.from(keys);
  }

  getTableValue(row: any, key: string): string {
    const value = row?.[key];
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  discoverServers() {
    console.log('🔍 Discovering servers...');
    this.store.dispatch(McpClientActions.discoverServers());
  }

  selectServer(event: Event) {
    const target = event.target as HTMLSelectElement;
    const serverId = target.value;
    
    if (serverId) {
      console.log('🎯 Server selected:', serverId);
      this.store.dispatch(McpClientActions.selectServer({ serverId }));
      
      // Find the server and load its schema
      this.servers$.subscribe(servers => {
        const server = servers.find(s => s.name === serverId);
        if (server) {
          this.store.dispatch(McpClientActions.loadSchema({ server }));
        }
      }).unsubscribe();
    }
  }
}
