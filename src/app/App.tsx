import React, { useRef } from 'react';
import Konva from 'konva';
import { StageView } from '../canvas/StageView';
import { Toolbar } from '../ui/Toolbar/Toolbar';
import { MenuBar } from '../ui/MenuBar/MenuBar';
import { ViewControls } from '../ui/ViewControls/ViewControls';
import { BoardContext } from '../context/BoardContext';

export const App = () => {
  const stageRef = useRef<Konva.Stage>(null);

  return (
    <BoardContext.Provider value={stageRef}>
      <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
        <MenuBar />
        <div style={{ flex: 1, position: 'relative' }}>
          <StageView stageRef={stageRef} />
          <Toolbar />
          <ViewControls />
        </div>
      </div>
    </BoardContext.Provider>
  );
};

export default App;
