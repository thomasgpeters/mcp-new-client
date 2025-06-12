// src/app/core/services/mcp-discovery.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map, switchMap } from 'rxjs';
import { McpServer, McpServerConfig, ApiSchema } from '../../shared/models';

@Injectable({
  providedIn: 'root'
})
export class McpDiscoveryService {
  private readonly DEFAULT_CONFIG_PATH = '/assets/mcp-server-discovery.json';

  constructor(private http: HttpClient) {}

  /**
   * Discover MCP servers from configuration file
   * Equivalent to discover_mcp_servers() in Python
   */
  discoverServers(configPath: string = this.DEFAULT_CONFIG_PATH): Observable<McpServer[]> {
    return this.http.get<McpServerConfig>(configPath).pipe(
      map(config => {
        console.log('Discovered MCP servers from config:', config);
        return config.servers;
      })
    );
  }

  /**
   * Load schema from a specific MCP server
   */
  loadServerSchema(server: McpServer): Observable<ApiSchema> {
    console.log(`Loading schema from: ${server.schema_url}`);
    
    return this.http.get<ApiSchema>(server.schema_url).pipe(
      map(schema => {
        console.log(`API Schema from ${server.schema_url}:`, 
          JSON.stringify(schema, null, 2).substring(0, 400) + '... etc');
        return schema;
      })
    );
  }

  /**
   * Discover all servers and load their schemas
   */
  discoverServersWithSchemas(configPath?: string): Observable<{ servers: McpServer[], schemas: Record<string, ApiSchema> }> {
    return this.discoverServers(configPath).pipe(
      switchMap(servers => {
        const schemaRequests = servers.map(server => 
          this.loadServerSchema(server).pipe(
            map(schema => ({ serverId: server.name, schema }))
          )
        );

        return forkJoin(schemaRequests).pipe(
          map(schemaResults => {
            const schemas: Record<string, ApiSchema> = {};
            schemaResults.forEach(result => {
              schemas[result.serverId] = result.schema;
            });
            return { servers, schemas };
          })
        );
      })
    );
  }
}
