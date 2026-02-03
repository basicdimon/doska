import React from 'react';
import Konva from 'konva';

export const BoardContext = React.createContext<React.RefObject<Konva.Stage> | null>(null);
