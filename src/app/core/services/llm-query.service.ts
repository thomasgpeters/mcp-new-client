// src/app/core/services/llm-query.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map, catchError, throwError } from 'rxjs';
import { ApiSchema, ToolContext, LlmRequest, LlmResponse, McpClientQuery } from '../../shared/models';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class LlmQueryService {
  private readonly OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
  private readonly DEFAULT_MODEL = 'gpt-4';
  private readonly DEFAULT_TEMPERATURE = 0.2;

  constructor(private http: HttpClient) {}

  /**
   * Generate tool context from natural language query and schema
   * Equivalent to query_llm_with_nl() in Python
   */
  generateToolContext(
    query: string, 
    schema: ApiSchema, 
    apiKey: string,
    trainingPrompt?: string
  ): Observable<ToolContext> {
    const systemPrompt = `You are an API planner that converts natural language queries into MCP Tool Context blocks using JSON:API. Return only the tool context as JSON.`;
    
    const userContent = this.buildUserContent(query, schema, trainingPrompt);
    
    const request: LlmRequest = {
      model: this.DEFAULT_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      temperature: this.DEFAULT_TEMPERATURE
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    });

    console.log('LLM request:', userContent.substring(0, 1200) + '... etc');

    return this.http.post<LlmResponse>(this.OPENAI_API_URL, request, { headers }).pipe(
      map(response => {
        const toolContextStr = response.choices[0].message.content;
        console.log('Raw LLM response:', toolContextStr);
        
        try {
          const toolContext = JSON.parse(toolContextStr) as ToolContext;
          console.log('Generated tool context from LLM:', JSON.stringify(toolContext, null, 4));
          
          if (!toolContext.resources) {
            throw new Error("LLM response does not contain 'resources'.");
          }
          
          return toolContext;
        } catch (error) {
          console.error('Failed to parse LLM response as JSON:', toolContextStr);
          throw new Error(`Invalid JSON response from LLM: ${error}`);
        }
      }),
      catchError(error => {
        console.error('LLM API error:', error);
        return throwError(() => new Error(`LLM API call failed: ${error.message}`));
      })
    );
  }

  /**
   * Load training prompt from file
   */
  loadTrainingPrompt(promptPath: string = '/assets/mcp.prompt'): Observable<string> {
    return this.http.get(promptPath, { responseType: 'text' }).pipe(
      catchError(error => {
        console.warn(`Prompt file not found at ${promptPath}, using empty prompt`);
        return throwError(() => new Error(`Failed to load training prompt: ${error.message}`));
      })
    );
  }

  /**
   * Process query with training prompt
   * Equivalent to get_user_nl_query_and_training() in Python
   */
  processQueryWithTraining(query: McpClientQuery, trainingPrompt?: string): string {
    let processedQuery = query.query;
    
    // Add default query if empty
    if (!processedQuery.trim()) {
      processedQuery = "list customers with balance over 100.";
    }
    
    // Append training prompt if provided
    if (trainingPrompt) {
      processedQuery += ";\n\n" + trainingPrompt;
    }
    
    return processedQuery;
  }

  private buildUserContent(query: string, schema: ApiSchema, trainingPrompt?: string): string {
    const schemaText = JSON.stringify(schema, null, 2);
    let content = `Natural language query:\n${query}\nSchema:\n${schemaText}`;
    
    if (trainingPrompt) {
      content += `\n\nTraining:\n${trainingPrompt}`;
    }
    
    return content;
  }

  private getOpenAiApiKey(): string | null {
    return (
      environment.openaiApiKey ||
      localStorage.getItem('openai_api_key') ||
      sessionStorage.getItem('openai_api_key') ||
      (window as any).OPENAI_API_KEY ||
      null
    );
  }
}