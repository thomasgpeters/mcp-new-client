// src/app/app.component.ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  template: `
    <div class="app-container">
      <!-- Debug info -->
      <div class="debug-info" style="position: fixed; top: 10px; right: 10px; background: #f0f0f0; padding: 10px; border-radius: 4px; font-size: 12px; z-index: 9999;">
        App Root Loaded ✅
      </div>
      
      <!-- Router outlet -->
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    .app-container {
      display: block;
      min-height: 100vh;
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
    }
    
    .fallback-content {
      color: #333;
    }
  `]
})
export class AppComponent {
  title = 'mcp-angular-client';
  
  getCurrentUrl(): string {
    return typeof window !== 'undefined' ? window.location.href : 'Unknown';
  }
}

