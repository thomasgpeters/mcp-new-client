// src/app/app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/mcp-client',
    pathMatch: 'full'
  },
  {
    path: 'mcp-client',
    loadComponent: () => 
      import('./features/mcp-client/components/mcp-client.component')
        .then(m => m.McpClientComponent)
  },
  {
    path: '**',
    redirectTo: '/mcp-client'
  }
];
