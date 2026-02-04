import { create } from 'zustand';
import { WhiteboardData, Viewport, FreehandElement, ShapeElement, LineElement, ConnectorElement, TextElement, WhiteboardPage } from '../model/types';
import { ToolType } from '../tools/toolTypes';

interface BoardState {
  meta: {
    title: string;
    createdAt: string;
    updatedAt: string;
  };
  viewport: Viewport;
  page: WhiteboardPage;
  elements: (FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement)[];
  
  // Tool State
  currentTool: ToolType;
  selectedIds: string[];
  editingElementId: string | null;
  isCanvasLocked: boolean;
  showRulers: boolean;
  showSnapping: boolean;
  snapMode: 'center' | 'start';
  currentColor: string;
  currentFontSize: number;
  currentFontFamily: string;
  currentFontStyle: string;
  currentTextDecoration: string;
  eraserSize: number;
  penSize: number;
  
  // History State
  history: {
    past: (FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement)[][];
    future: (FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement)[][];
  };
  // Clipboard State
  clipboard: (FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement)[];

  // Actions
  undo: () => void;
  redo: () => void;
  copy: () => void;
  paste: () => void;
  deleteSelected: () => void;
  alignSelected: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;

  setViewport: (viewport: Partial<Viewport>) => void;
  setTool: (tool: ToolType) => void;
  setSelected: (ids: string[]) => void;
  setEditingElement: (id: string | null) => void;
  setIsCanvasLocked: (isLocked: boolean) => void;
  setShowRulers: (show: boolean) => void;
  setShowSnapping: (show: boolean) => void;
  setEraserSize: (size: number) => void;
  setPenSize: (size: number) => void;
  setSnapMode: (mode: 'center' | 'start') => void;
  setCurrentColor: (color: string) => void;
  setCurrentFontSize: (size: number) => void;
  setCurrentFontFamily: (family: string) => void;
  setCurrentFontStyle: (style: string) => void;
  setCurrentTextDecoration: (decoration: string) => void;

  addElement: (element: FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement) => void;
  updateElement: (id: string, updates: Partial<FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement>) => void;
  removeElement: (id: string) => void;
  loadBoard: (data: WhiteboardData) => void;
  resetBoard: () => void;
}

const DEFAULT_PAGE: WhiteboardPage = {
  width: 4000,
  height: 3000,
  background: '#ffffff',
};

const DEFAULT_VIEWPORT: Viewport = {
  zoom: 1,
  x: 0,
  y: 0,
};

export const useBoardStore = create<BoardState>((set) => ({
  meta: {
    title: 'New Board',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  viewport: DEFAULT_VIEWPORT,
  page: DEFAULT_PAGE,
  elements: [],
  currentTool: 'select', 
  selectedIds: [],
  editingElementId: null,
  isCanvasLocked: false,
  showRulers: true,
  showSnapping: true,
  snapMode: 'center',
  currentColor: '#000000',
  currentFontSize: 20,
  currentFontFamily: 'Arial',
  currentFontStyle: 'normal',
  currentTextDecoration: 'none',
  eraserSize: 20,
  penSize: 5,

  history: { past: [], future: [] },
  clipboard: [],

  undo: () => set((state) => {
    if (state.history.past.length === 0) return {};
    
    const previous = state.history.past[state.history.past.length - 1];
    const newPast = state.history.past.slice(0, -1);
    
    return {
      elements: previous,
      history: {
        past: newPast,
        future: [state.elements, ...state.history.future],
      },
      meta: { ...state.meta, updatedAt: new Date().toISOString() },
    };
  }),

  redo: () => set((state) => {
    if (state.history.future.length === 0) return {};

    const next = state.history.future[0];
    const newFuture = state.history.future.slice(1);

    return {
      elements: next,
      history: {
        past: [...state.history.past, state.elements],
        future: newFuture,
      },
      meta: { ...state.meta, updatedAt: new Date().toISOString() },
    };
  }),

  copy: () => set((state) => {
    if (state.selectedIds.length === 0) return {};
    
    // Copy all selected elements
    // Handle Groups: If we select a group member, do we copy the whole group?
    // Current selection logic usually selects full group if clicked.
    // So selectedIds should contain all needed parts.
    
    const selectedElements = state.elements.filter(el => state.selectedIds.includes(el.id));
    // Clone them to avoid reference issues
    const deepCopied = JSON.parse(JSON.stringify(selectedElements));
    
    return { clipboard: deepCopied };
  }),

  paste: () => set((state) => {
    if (state.clipboard.length === 0) return {};

    // Clone clipboard content
    const pastedElements = JSON.parse(JSON.stringify(state.clipboard));
    
    // Remap IDs and Group IDs
    const idMap: Record<string, string> = {};
    const groupIdMap: Record<string, string> = {};

    pastedElements.forEach((el: any) => {
       const oldId = el.id;
       const newId = crypto.randomUUID();
       idMap[oldId] = newId;
       el.id = newId;

       if (el.groupId) {
           if (!groupIdMap[el.groupId]) {
               groupIdMap[el.groupId] = crypto.randomUUID();
           }
           el.groupId = groupIdMap[el.groupId];
       }

       // Offset position slightly (e.g. +20px) so it doesn't overlap perfectly
       if (el.x !== undefined) el.x += 20;
       if (el.y !== undefined) el.y += 20;
       if (el.points) { // Freehand or Line
           // Points are [x1, y1, x2, y2...]
           // We need to shift them? 
           // If 'Line'/'Arrow' has x/y, points are relative or absolute?
           // In Konva Line, points are relative to x/y if x/y is set.
           // In our model, Freehand uses 'transform' or absolute points?
           // Looking at ElementsLayer: Freehand uses points={points.flat()} and {...transform}.
           // If we update transform.x/y, it moves.
           if (el.type === 'freehand' && el.transform) {
               el.transform.x += 20;
               el.transform.y += 20;
           } else if (el.type === 'line' || el.type === 'arrow') {
               // Line element has x/y in model.
               // If points are relative to 0,0 of shape, shifting x/y is enough.
               // If points are absolute, we must shift points.
               // Let's assume standard behavior: x/y shift is enough.
           }
       }
    });

    // Save current state to history before pasting
    const newPast = [...state.history.past, state.elements];

    return {
        elements: [...state.elements, ...pastedElements],
        history: { past: newPast, future: [] },
        // Select the pasted elements
        selectedIds: pastedElements.map((e: any) => e.id),
        meta: { ...state.meta, updatedAt: new Date().toISOString() },
    };
  }),

  deleteSelected: () => set((state) => {
      if (state.selectedIds.length === 0) return {};
      
      // Save history
      const newPast = [...state.history.past, state.elements];
      
      const newElements = state.elements.filter(el => !state.selectedIds.includes(el.id));
      
      return {
          elements: newElements,
          history: { past: newPast, future: [] },
          selectedIds: [],
          editingElementId: null,
          meta: { ...state.meta, updatedAt: new Date().toISOString() },
      };
  }),

  alignSelected: (alignment) => set((state) => {
    if (state.selectedIds.length < 2) return {};

    // Find reference element (first one in selectedIds)
    const refId = state.selectedIds[0];
    const reference = state.elements.find(el => el.id === refId);
    if (!reference) return {};

    // Helper to get box
    const getBox = (el: any) => {
        let x = el.x || 0;
        let y = el.y || 0;
        if (el.type === 'freehand' && el.transform) {
            x = el.transform.x;
            y = el.transform.y;
        }
        const w = el.width || 0;
        const h = el.height || 0;
        return { x, y, w, h };
    };

    const refBox = getBox(reference);

    const newPast = [...state.history.past, state.elements];
    const newElements = state.elements.map(el => {
        if (!state.selectedIds.includes(el.id) || el.id === refId) return el;
        // Skip connectors as they are usually dependent
        if (el.type === 'connector') return el;

        const box = getBox(el);
        let newX = el.type === 'freehand' ? el.transform.x : el.x;
        let newY = el.type === 'freehand' ? el.transform.y : el.y;

        switch (alignment) {
            case 'left':
                newX = refBox.x;
                break;
            case 'center': // Horizontal Center
                newX = refBox.x + (refBox.w / 2) - (box.w / 2);
                break;
            case 'right':
                newX = refBox.x + refBox.w - box.w;
                break;
            case 'top':
                newY = refBox.y;
                break;
            case 'middle': // Vertical Center
                newY = refBox.y + (refBox.h / 2) - (box.h / 2);
                break;
            case 'bottom':
                newY = refBox.y + refBox.h - box.h;
                break;
        }

        // Apply updates
        if (el.type === 'freehand') {
             // For freehand, we update the transform
             return { ...el, transform: { ...el.transform, x: newX, y: newY } };
        } else {
             // For others, update x/y
             return { ...el, x: newX, y: newY };
        }
    });

    return {
        elements: newElements,
        history: { past: newPast, future: [] },
        meta: { ...state.meta, updatedAt: new Date().toISOString() }
    };
  }),

  setViewport: (newViewport) =>
    set((state) => ({
      viewport: { ...state.viewport, ...newViewport },
    })),

  setTool: (tool) => set({ currentTool: tool, selectedIds: [] }),
  setSelected: (ids) => set({ selectedIds: ids }),
  setEditingElement: (id) => set({ editingElementId: id }),
  setIsCanvasLocked: (isLocked) => set({ isCanvasLocked: isLocked }),
  setShowRulers: (show) => set({ showRulers: show }),
  setShowSnapping: (show) => set({ showSnapping: show }),
  setEraserSize: (size) => set({ eraserSize: size }),
  setPenSize: (size) => set({ penSize: size }),
  setSnapMode: (mode) => set({ snapMode: mode }),
  setCurrentColor: (color) => set((state) => {
    // Also update selected elements if any
    if (state.selectedIds.length > 0) {
       const updatedElements = state.elements.map(el => {
          if (state.selectedIds.includes(el.id)) {
             if (el.type === 'text') {
                return { ...el, fill: color };
             } else if (el.type === 'connector' || el.type === 'line' || el.type === 'arrow' || el.type === 'freehand') {
                return { ...el, stroke: { ...el.stroke, color } };
             } else if ('style' in el) {
                const shape = el as ShapeElement;
                return { ...shape, style: { ...shape.style, stroke: { ...shape.style.stroke, color } } };
             }
          }
          return el;
       });
       return { currentColor: color, elements: updatedElements, meta: { ...state.meta, updatedAt: new Date().toISOString() } };
    }
    return { currentColor: color };
  }),

  setCurrentFontSize: (size) => set({ currentFontSize: size }),
  setCurrentFontFamily: (family) => set({ currentFontFamily: family }),
  setCurrentFontStyle: (style) => set({ currentFontStyle: style }),
  setCurrentTextDecoration: (decoration) => set({ currentTextDecoration: decoration }),

  addElement: (element) =>
    set((state) => ({
      elements: [...state.elements, element],
      history: {
          past: [...state.history.past, state.elements],
          future: []
      },
      meta: { ...state.meta, updatedAt: new Date().toISOString() },
    })),

  updateElement: (id, updates) =>
    set((state) => {
       // Check if update actually changes something to avoid history spam?
       // Ideally we want to debounce history for drags, but for now simple push is safer.
       // However, updateElement is called continuously during drag. We must NOT push history on every drag frame.
       // The 'handleDragEnd' in ElementsLayer calls updateElement once at the end. 
       // But 'handleDragMove' usually modifies local state or ref, NOT store.
       // Let's check ElementsLayer again.
       // It calls updateElement in handleDragEnd.
       // It does NOT call updateElement in handleDragMove (it updates Konva node directly).
       // So it is safe to push history here.
       
       return {
          elements: state.elements.map((el) =>
            el.id === id ? { ...el, ...updates } : el
          ) as (FreehandElement | ShapeElement | LineElement | ConnectorElement | TextElement)[],
          history: {
              past: [...state.history.past, state.elements],
              future: []
          },
          meta: { ...state.meta, updatedAt: new Date().toISOString() },
       };
    }),

  removeElement: (id) =>
    set((state) => ({
      elements: state.elements.filter((el) => el.id !== id),
      history: {
          past: [...state.history.past, state.elements],
          future: []
      },
      meta: { ...state.meta, updatedAt: new Date().toISOString() },
    })),
    
  loadBoard: (data) => set({
      meta: data.meta,
      viewport: data.viewport,
      page: data.page,
      elements: data.elements,
      selectedIds: [],
  }),
  
  resetBoard: () => set({
      meta: {
        title: 'New Board',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      viewport: DEFAULT_VIEWPORT,
      page: DEFAULT_PAGE,
      elements: [],
      selectedIds: [],
      currentTool: 'select'
  })
}));
