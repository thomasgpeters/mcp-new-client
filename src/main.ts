// src/main.ts
import 'zone.js';  // Import Zone.js first
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Client-side only bootstrap (no SSR)
bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error('Application bootstrap error:', err));

  