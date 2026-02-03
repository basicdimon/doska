export type Point = [number, number];

export type ElementType = 
  | 'freehand' 
  | 'text' 
  | 'rect' 
  | 'ellipse' 
  | 'diamond' 
  | 'parallelogram' 
  | 'cylinder' 
  | 'cloud' 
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
}

export interface ShapeElement extends BaseElement {
  type: 'rect' | 'ellipse' | 'diamond' | 'parallelogram' | 'cylinder' | 'cloud' | 'image';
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
  type: 'line' | 'arrow' | 'connector';
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  points: number[];
  stroke: StrokeStyle;
  pointerLength?: number;
  pointerWidth?: number;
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
  elements: (FreehandElement | ShapeElement | LineElement | TextElement)[];
}
