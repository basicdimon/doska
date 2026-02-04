export type Point = [number, number];

export type ElementType = 
  | 'freehand' 
  | 'text' 
  | 'rect' 
  | 'ellipse' 
  | 'diamond' 
  | 'cylinder' 
  | 'comment' 
  | 'line' 
  | 'arrow' 
  | 'connector' 
  | 'table' 
  | 'image';

export interface BaseElement {
  id: string;
  type: ElementType;
  zIndex: number;
  locked?: boolean;
  groupId?: string;
}

export interface Transform {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export interface StrokeStyle {
  color: string;
  width: number;
  opacity?: number;
  dash?: number[];
}

export interface FillStyle {
  color?: string; // fill color
  opacity?: number;
}

export interface FreehandElement extends BaseElement {
  type: 'freehand';
  points: Point[];
  stroke: StrokeStyle;
  transform: Transform;
  mode?: 'draw' | 'erase';
}

export interface ShapeElement extends BaseElement {
  type: 'rect' | 'ellipse' | 'diamond' | 'cylinder' | 'comment' | 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  style: {
    stroke: StrokeStyle;
    fill?: FillStyle;
  };
  text?: string;
  src?: string; // For image
}

export interface LineElement extends BaseElement {
  type: 'line' | 'arrow';
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  points: number[];
  stroke: StrokeStyle;
  pointerLength?: number;
  pointerWidth?: number;
  markers?: {
    start?: boolean;
    end?: boolean;
  };
}

export interface ConnectorElement extends BaseElement {
  type: 'connector';
  source: { id: string; portId?: string; anchor?: { x: number; y: number } };
  target: { id: string; portId?: string; anchor?: { x: number; y: number } };
  stroke: StrokeStyle;
  markers?: {
    start?: boolean;
    end?: boolean;
  };
  routeOffset?: number;
}

// ...

export interface TextElement extends BaseElement {
  type: 'text';
  x: number;
  y: number;
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
  rotation: number;
  scaleX: number;
  scaleY: number;
  width?: number;
  align?: 'left' | 'center' | 'right';
  fontStyle?: string; // 'normal', 'italic', 'bold', 'italic bold'
  textDecoration?: string; // 'none', 'underline', 'line-through', 'underline line-through'
}

export interface Viewport {
  zoom: number;
  x: number;
  y: number;
}

export interface WhiteboardPage {
  width: number;
  height: number;
  background: string;
}

export interface WhiteboardData {
  schemaVersion: number;
  meta: {
    title: string;
    createdAt: string;
    updatedAt: string;
  };
  viewport: Viewport;
  page: WhiteboardPage;
  elements: (FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement)[];
}
