// src/app/features/mcp-client/components/json-viewer.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-json-viewer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="json-viewer">
      <div *ngIf="isTable" class="table-view">
        <table class="data-table">
          <thead>
            <tr>
              <th *ngFor="let key of tableKeys">{{ key }}</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of tableData">
              <td *ngFor="let key of tableKeys">{{ getValue(row, key) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <div *ngIf="!isTable" class="json-view">
        <pre>{{ data | json }}</pre>
      </div>
    </div>
  `,
  styles: [`
    .json-viewer {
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
  `]
})
export class JsonViewerComponent {
  @Input() data: any;

  get isTable(): boolean {
    return this.data?.data && Array.isArray(this.data.data) && this.data.data.length > 0;
  }

  get tableData(): any[] {
    return this.data?.data || [];
  }

  get tableKeys(): string[] {
    if (!this.isTable) return [];
    
    const keys = new Set<string>();
    this.tableData.forEach(row => {
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(key => keys.add(key));
      }
    });
    return Array.from(keys);
  }

  getValue(row: any, key: string): string {
    const value = row?.[key];
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }
}