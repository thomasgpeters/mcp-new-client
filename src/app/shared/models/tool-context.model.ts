// src/app/shared/models/tool-context.model.ts
export interface ToolContext {
  resources: ToolContextResource[];
}

export interface ToolContextResource {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  base_url: string;
  path: string;
  query_params?: QueryParam[];
  headers?: Record<string, string>;
  body?: Record<string, any>;
}

export interface QueryParam {
  name: string;
  op: 'eq' | 'ne' | 'gt' | 'ge' | 'lt' | 'le' | 'like' | 'in';
  val: any;
}