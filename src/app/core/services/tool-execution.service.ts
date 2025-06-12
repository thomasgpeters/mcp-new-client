// src/app/core/services/tool-execution.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, switchMap, of, catchError } from 'rxjs';
import { ToolContext, ToolContextResource, QueryParam, ExecutionResult, ApiResponse } from '../../shared/models';

@Injectable({
  providedIn: 'root'
})
export class ToolExecutionService {
  constructor(private http: HttpClient) {}

  /**
   * Execute tool context against MCP servers
   * Equivalent to process_tool_context() in Python
   */
  executeToolContext(toolContext: ToolContext, executionId: string): Observable<ExecutionResult> {
    const startTime = Date.now();
    const results: ApiResponse[] = [];
    let contextData: any = {};

    return this.processResourcesSequentially(toolContext.resources, contextData).pipe(
      map(responses => {
        const endTime = Date.now();
        
        return {
          id: executionId,
          timestamp: new Date(),
          query: '', // Will be set by calling component
          toolContext,
          results: responses,
          status: responses.every(r => r.status >= 200 && r.status < 300) ? 'success' : 'error'
        } as ExecutionResult;
      }),
      catchError(error => {
        return of({
          id: executionId,
          timestamp: new Date(),
          query: '',
          toolContext,
          results: [],
          status: 'error',
          error: error.message
        } as ExecutionResult);
      })
    );
  }

  private processResourcesSequentially(
    resources: ToolContextResource[], 
    contextData: any
  ): Observable<ApiResponse[]> {
    const results: ApiResponse[] = [];
    
    return resources.reduce((acc$, resource, index) => {
      return acc$.pipe(
        switchMap(prevResults => {
          results.push(...prevResults);
          return this.executeResource(resource, contextData);
        })
      );
    }, of([] as ApiResponse[])).pipe(
      map(finalResults => [...results, ...finalResults])
    );
  }

  private executeResource(resource: ToolContextResource, contextData: any): Observable<ApiResponse[]> {
    const startTime = Date.now();
    
    switch (resource.method) {
      case 'GET':
        return this.executeGet(resource, startTime);
      case 'POST':
        return this.executePost(resource, contextData, startTime);
      default:
        return of([{
          method: resource.method,
          url: resource.base_url + resource.path,
          status: 501,
          data: { error: `Method ${resource.method} not implemented` },
          executionTime: 0
        }]);
    }
  }

  private executeGet(resource: ToolContextResource, startTime: number): Observable<ApiResponse[]> {
    const url = resource.base_url + resource.path;
    const headers = this.buildHeaders(resource.headers);
    const params = this.buildQueryParams(resource.query_params);

    console.log('Executing GET:', url, 'with params:', params.toString());

    return this.http.get(url, { headers, params, observe: 'response' }).pipe(
      map(response => {
        const executionTime = Date.now() - startTime;
        const apiResponse: ApiResponse = {
          method: 'GET',
          url,
          status: response.status,
          data: response.body,
          headers: this.extractHeaders(response.headers),
          executionTime
        };

        this.logGetResponse(params, apiResponse);
        return [apiResponse];
      }),
      catchError(error => {
        const executionTime = Date.now() - startTime;
        return of([{
          method: 'GET',
          url,
          status: error.status || 500,
          data: { error: error.message },
          executionTime
        }]);
      })
    );
  }

  private executePost(
    resource: ToolContextResource, 
    contextData: any, 
    startTime: number
  ): Observable<ApiResponse[]> {
    const url = resource.base_url + resource.path;
    const headers = this.buildHeaders(resource.headers);
    
    // Handle multiple items in context data (like orders)
    const items = Array.isArray(contextData) ? contextData : [contextData];
    const requests = items.map(item => {
      const body = this.buildPostBody(resource.body, item);
      
      return this.http.post(url, body, { headers, observe: 'response' }).pipe(
        map(response => {
          const executionTime = Date.now() - startTime;
          return {
            method: 'POST',
            url,
            status: response.status,
            data: response.body,
            headers: this.extractHeaders(response.headers),
            executionTime
          } as ApiResponse;
        }),
        catchError(error => {
          const executionTime = Date.now() - startTime;
          return of({
            method: 'POST',
            url,
            status: error.status || 500,
            data: { error: error.message },
            executionTime
          } as ApiResponse);
        })
      );
    });

    return forkJoin(requests);
  }

  private buildHeaders(resourceHeaders?: Record<string, string>): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/vnd.api+json'
    });

    if (resourceHeaders) {
      Object.entries(resourceHeaders).forEach(([key, value]) => {
        headers = headers.set(key, value);
      });
    }

    return headers;
  }

  private buildQueryParams(queryParams?: QueryParam[]): HttpParams {
    if (!queryParams || queryParams.length === 0) {
      return new HttpParams();
    }

    // Build JSON:API filter format
    const filter = queryParams.map(param => ({
      name: param.name,
      op: param.op,
      val: param.val === null ? null : param.val
    }));

    const filterStr = JSON.stringify(filter)
      .replace(/'/g, '"')
      .replace(/"null"/g, 'null');

    return new HttpParams().set('filter', filterStr);
  }

  private buildPostBody(resourceBody: any, contextItem: any): any {
    const body = {
      data: {
        type: 'Email', // Default type, should be configurable
        attributes: {}
      }
    };

    if (resourceBody) {
      this.moveFields(resourceBody, body.data.attributes, contextItem);
    }

    return body;
  }

  private moveFields(src: any, dest: any, contextData: any): void {
    for (const [key, value] of Object.entries(src)) {
      let moveValue = value;
      
      if (typeof value === 'string' && value.startsWith('{') && value.endsWith('}')) {
        // Handle variable substitution like {Order.customer_id}
        const varName = value.slice(1, -1);
        const fieldName = varName.includes('.') ? varName.split('.')[1] : varName;
        moveValue = contextData?.attributes?.[fieldName] || contextData?.[fieldName];
      }
      
      dest[key] = moveValue;
    }
  }

  private extractHeaders(headers: any): Record<string, string> {
    const result: Record<string, string> = {};
    headers.keys().forEach((key: string) => {
      result[key] = headers.get(key);
    });
    return result;
  }

  private logGetResponse(params: HttpParams, response: ApiResponse): void {
    console.log('MCP Server GET Response:', response);
    
    if (response.data?.data && Array.isArray(response.data.data)) {
      const results = response.data.data;
      console.log(`Found ${results.length} results`);
      
      if (results.length > 0) {
        // Create simple table output
        const keys = Object.keys(results[0]);
        console.table(results);
      }
    }
  }
}
