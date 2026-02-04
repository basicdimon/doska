export type ToolType = 
  | 'select' 
  | 'hand' 
  | 'pen' 
  | 'eraser' 
  | 'text' 
  | 'rect' 
  | 'ellipse' 
  | 'diamond'
  | 'cylinder'
  | 'comment'
  | 'line' 
  | 'arrow' 
  | 'connector' 
  | 'table';

export interface ToolState {
  currentTool: ToolType;
  toolSettings: {
    strokeColor: string;
    strokeWidth: number;
    fillColor: string; // 'transparent' or hex
    // ... other settings
  };
}
