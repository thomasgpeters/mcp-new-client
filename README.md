# MCP Angular Client

A modern Angular 20 application that converts natural language queries into tool execution via Model Context Protocol (MCP) servers. Built with NgRX 19 for state management and follows the workflow from the Python MCP Client Executor.

## 🏗️ Architecture

### Core Workflow
1. **Discovery**: Find MCP servers and load their schemas
2. **LLM Integration**: Convert natural language to tool context via OpenAI
3. **Execution**: Process tool context against JSON:API servers
4. **Results**: Display execution results with detailed API responses

### Tech Stack
- **Angular 20** (Standalone components)
- **NgRX 19** (State management)
- **TypeScript** (Type safety)
- **RxJS** (Reactive programming)
- **JSON:API** (API standard)

### Project Structure
```
src/
├── app/
│   ├── core/
│   │   └── services/           # Business logic services
│   │       ├── mcp-discovery.service.ts
│   │       ├── llm-query.service.ts
│   │       └── tool-execution.service.ts
│   ├── shared/
│   │   └── models/             # TypeScript interfaces
│   │       ├── mcp-server.model.ts
│   │       ├── tool-context.model.ts
│   │       └── execution.model.ts
│   ├── features/
│   │   └── mcp-client/         # Main feature module
│   │       ├── store/          # NgRX store (actions, reducers, effects)
│   │       └── components/     # UI components
│   ├── store/                  # Root store configuration
│   └── assets/                 # Configuration files
│       ├── mcp-server-discovery.json
│       └── mcp.prompt
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Angular CLI 20+
- OpenAI API key (for LLM integration)

### Installation
```bash
# Clone repository
git clone <your-repo-url>
cd mcp-angular-client

# Install dependencies
npm install

# Start development server
ng serve
```

### Configuration

#### 1. MCP Server Discovery
Edit `src/assets/mcp-server-discovery.json`:
```json
{
  "servers": [
    {
      "name": "your-server",
      "description": "Your MCP Server Description",
      "schema_url": "http://localhost:5656/api/.well-known/mcp.json",
      "base_url": "http://localhost:5656/api"
    }
  ]
}
```

#### 2. OpenAI API Key
Set your OpenAI API key in one of these ways:
```javascript
// Option 1: Local Storage (for development)
localStorage.setItem('openai_api_key', 'your-api-key');

// Option 2: Session Storage
sessionStorage.setItem('openai_api_key', 'your-api-key');

// Option 3: Global window variable
window.OPENAI_API_KEY = 'your-api-key';
```

#### 3. Training Prompt
Customize `src/assets/mcp.prompt` to improve LLM responses for your specific use case.

## 📖 Usage

### Basic Workflow

1. **Start the application**
   ```bash
   ng serve
   ```
   Navigate to `http://localhost:4200`

2. **Discover Servers**
   - Click "Discover Servers" to load MCP servers from configuration
   - Select a server from the dropdown
   - The schema will automatically load

3. **Submit Query**
   - Enter a natural language query (e.g., "list customers with balance over 100")
   - Toggle "Bypass LLM" for development/testing with predefined queries
   - Click "Execute Query"

4. **View Results**
   - See the generated tool context (JSON structure)
   - Review execution results with API responses
   - Browse execution history

### Example Queries

#### Simple GET Request
```
list customers with balance over 100
```
Generates:
```json
{
  "resources": [
    {
      "method": "GET",
      "base_url": "http://localhost:5656/api",
      "path": "/Customer",
      "query_params": [
        {
          "name": "credit_limit",
          "op": "gt",
          "val": 100
        }
      ]
    }
  ]
}
```

#### Orchestration (GET + POST)
```
find unshipped orders and send notification emails
```
Generates:
```json
{
  "resources": [
    {
      "method": "GET",
      "base_url": "http://localhost:5656/api",
      "path": "/Order",
      "query_params": [
        {
          "name": "date_shipped",
          "op": "eq",
          "val": null
        }
      ]
    },
    {
      "method": "POST",
      "base_url": "http://localhost:5656/api",
      "path": "/Email",
      "body": {
        "customer_id": "{Order.customer_id}",
        "message": {
          "to": "{Order.customer_email}",
          "subject": "Order update",
          "body": "Your order is being processed."
        }
      }
    }
  ]
}
```

## 🔧 Development

### NgRX Store Structure
```typescript
interface AppState {
  mcpClient: {
    servers: McpServer[];
    schemas: Record<string, ApiSchema>;
    selectedServerId: string | null;
    currentQuery: string;
    toolContext: ToolContext | null;
    executionHistory: ExecutionResult[];
    loading: boolean;
    error: string | null;
  }
}
```

### Key Services

#### McpDiscoveryService
- Loads server configuration
- Fetches API schemas from server endpoints
- Handles discovery errors

#### LlmQueryService  
- Integrates with OpenAI API
- Converts natural language + schema to tool context
- Manages training prompts

#### ToolExecutionService
- Executes tool context against MCP servers
- Handles GET/POST requests with JSON:API format
- Supports variable substitution for orchestration

### Adding New Features

#### New Query Operators
Add to `QueryParam.op` union type:
```typescript
export interface QueryParam {
  name: string;
  op: 'eq' | 'ne' | 'gt' | 'ge' | 'lt' | 'le' | 'like' | 'in' | 'your-new-op';
  val: any;
}
```

#### New HTTP Methods
Extend `ToolExecutionService.executeResource()`:
```typescript
case 'PUT':
  return this.executePut(resource, contextData, startTime);
case 'PATCH':
  return this.executePatch(resource, contextData, startTime);
```

#### Custom Server Types
Add new server configurations in discovery JSON and extend model interfaces.

## 🧪 Testing

### Development Mode
- Use "Bypass LLM" option to test without API calls
- Modify test tool context in `McpClientEffects.createTestToolContext()`
- Check browser console for detailed logging

### Mock Server Setup
```bash
# Start a mock JSON:API server for testing
npm install -g json-server
json-server --watch db.json --port 3000 --routes routes.json
```

### Browser DevTools
- Use Redux DevTools extension to inspect NgRX state
- Monitor network requests for API calls
- Check console for service-level logging

## 🔍 Troubleshooting

### Common Issues

#### CORS Errors
- Ensure `proxy.conf.json` is configured correctly
- Check server CORS headers
- Use Angular dev server proxy for local development

#### OpenAI API Errors
- Verify API key is set correctly
- Check API quota and billing
- Review error messages in browser console

#### Schema Loading Failures
- Verify server URLs in discovery configuration
- Check network connectivity
- Ensure servers return valid OpenAPI schemas

#### Tool Execution Errors
- Verify JSON:API format compliance
- Check server endpoints and methods
- Review query parameter formatting

### Debug Mode
Enable detailed logging:
```typescript
// In effects or services
console.log('Debug info:', data);
```

Check NgRX store state in Redux DevTools for state inspection.

## 🚀 Deployment

### Production Build
```bash
ng build --configuration production
```

### Environment Configuration
Create environment-specific configs:
```typescript
// src/environments/environment.prod.ts
export const environment = {
  production: true,
  apiUrl: 'https://your-production-api.com',
  openaiApiUrl: 'https://api.openai.com/v1/chat/completions'
};
```

### Docker Deployment
```dockerfile
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist/mcp-angular-client /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
```

## 📚 References

- [Angular 20 Documentation](https://angular.io/docs)
- [NgRX Documentation](https://ngrx.io/)
- [Model Context Protocol](https://github.com/anthropics/mcp)
- [JSON:API Specification](https://jsonapi.org/)
- [OpenAI API Documentation](https://platform.openai.com/docs)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes following Angular style guide
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.
