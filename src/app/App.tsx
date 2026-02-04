import { useRef, useEffect } from 'react';
import Konva from 'konva';
import { StageView } from '../canvas/StageView';
import { Toolbar } from '../ui/Toolbar/Toolbar';
import { MenuBar } from '../ui/MenuBar/MenuBar';
import { ViewControls } from '../ui/ViewControls/ViewControls';
import { SelectionControls } from '../ui/SelectionControls/SelectionControls';
import { ToolProperties } from '../ui/ToolProperties/ToolProperties';
import { Rulers } from '../ui/Rulers/Rulers';
import { BoardContext } from '../context/BoardContext';
import { useBoardStore } from '../store/useBoardStore';

export const App = () => {
  const stageRef = useRef<Konva.Stage>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      const code = e.code;
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      if (isCtrlOrMeta && code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) {
            console.log('Redo triggered (Ctrl+Shift+Z)');
            useBoardStore.getState().redo();
        } else {
            console.log('Undo triggered (Ctrl+Z)');
            useBoardStore.getState().undo();
        }
      } else if (isCtrlOrMeta && code === 'KeyY') {
         e.preventDefault();
         console.log('Redo triggered (Ctrl+Y)');
         useBoardStore.getState().redo();
      } else if (isCtrlOrMeta && code === 'KeyC') {
         e.preventDefault();
         console.log('Copy triggered');
         useBoardStore.getState().copy();
      } else if (isCtrlOrMeta && code === 'KeyV') {
         e.preventDefault();
         console.log('Paste triggered');
         useBoardStore.getState().paste();
      } else if (code === 'Delete' || code === 'Backspace') {
         console.log('Delete triggered');
         useBoardStore.getState().deleteSelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <BoardContext.Provider value={stageRef}>
      <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
        <MenuBar />
        <div style={{ flex: 1, position: 'relative' }}>
          <Rulers />
          <StageView stageRef={stageRef} />
          <Toolbar />
          <ViewControls />
          <SelectionControls />
          <ToolProperties />
        </div>
      </div>
    </BoardContext.Provider>
  );
};

export default App;
