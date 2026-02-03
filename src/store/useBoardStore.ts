import { create } from 'zustand';
import { WhiteboardData, Viewport, FreehandElement, ShapeElement, LineElement, TextElement, WhiteboardPage } from '../model/types';
import { ToolType } from '../tools/toolTypes';

interface BoardState {
  meta: {
    title: string;
    createdAt: string;
    updatedAt: string;
  };
  viewport: Viewport;
  page: WhiteboardPage;
  elements: (FreehandElement | ShapeElement | LineElement | TextElement)[];
  
  // Tool State
  currentTool: ToolType;
  selectedIds: string[];
  editingElementId: string | null;
  isCanvasLocked: boolean;
  
  // Actions
  setViewport: (viewport: Partial<Viewport>) => void;
  setTool: (tool: ToolType) => void;
  setSelected: (ids: string[]) => void;
  setEditingElement: (id: string | null) => void;
  setIsCanvasLocked: (isLocked: boolean) => void;
  addElement: (element: FreehandElement | ShapeElement | LineElement | TextElement) => void;
  updateElement: (id: string, updates: Partial<FreehandElement | ShapeElement | LineElement | TextElement>) => void;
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

  setViewport: (newViewport) =>
    set((state) => ({
      viewport: { ...state.viewport, ...newViewport },
    })),

  setTool: (tool) => set({ currentTool: tool, selectedIds: [] }),
  setSelected: (ids) => set({ selectedIds: ids }),
  setEditingElement: (id) => set({ editingElementId: id }),
  setIsCanvasLocked: (isLocked) => set({ isCanvasLocked: isLocked }),

  addElement: (element) =>
    set((state) => ({
      elements: [...state.elements, element],
      meta: { ...state.meta, updatedAt: new Date().toISOString() },
    })),

  updateElement: (id, updates) =>
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id ? { ...el, ...updates } : el
      ) as (FreehandElement | ShapeElement | LineElement)[],
      meta: { ...state.meta, updatedAt: new Date().toISOString() },
    })),

  removeElement: (id) =>
    set((state) => ({
      elements: state.elements.filter((el) => el.id !== id),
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
