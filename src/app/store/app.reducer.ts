import { ActionReducerMap } from '@ngrx/store';
import { mcpClientReducer } from '../features/mcp-client/store/mcp-client.reducer';
import { AppState } from './app-state';

export const appReducers: ActionReducerMap<AppState> = {
  mcpClient: mcpClientReducer
};
