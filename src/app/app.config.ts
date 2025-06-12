
// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { routes } from './app.routes';
import { appReducers } from './store/app.reducer';
import { appEffects } from './store/app.effects';

// Import services to ensure they're available for injection
import { McpDiscoveryService } from './core/services/mcp-discovery.service';
import { LlmQueryService } from './core/services/llm-query.service';
import { ToolExecutionService } from './core/services/tool-execution.service';

export const appConfig: ApplicationConfig = {
  providers: [
    // Router configuration (client-side only)
    provideRouter(routes),
    
    // HTTP client configuration (client-side only)
    provideHttpClient(withInterceptorsFromDi()),
    
    // Explicitly provide services
    McpDiscoveryService,
    LlmQueryService,
    ToolExecutionService,
    
    // NgRX Configuration (client-side only)
    provideStore(appReducers),
    provideEffects(appEffects),
    
    // Redux DevTools (development only, client-side)
    provideStoreDevtools({
      maxAge: 25,
      logOnly: false, // Set to true in production
      autoPause: true,
      trace: false,
      traceLimit: 75,
      connectInZone: true // Ensure proper Zone.js integration
    })
  ]
};
