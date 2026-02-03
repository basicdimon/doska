import React, { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Rect, Line, Ellipse, Arrow } from 'react-konva';
import Konva from 'konva';
import { v4 as uuidv4 } from 'uuid';
import { useBoardStore } from '../store/useBoardStore';
import { ElementsLayer } from './ElementsLayer';
import { TransformerLayer } from './TransformerLayer';

export const StageView = ({ stageRef }: { stageRef: React.RefObject<Konva.Stage> }) => {
  const { viewport, setViewport, currentTool, page, addElement, elements, setSelected, setTool, updateElement, editingElementId, setEditingElement, isCanvasLocked } = useBoardStore();
  // const stageRef = useRef<Konva.Stage>(null); // Removed local ref
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  // Drawing state
  const [currentPoints, setCurrentPoints] = useState<number[]>([]);
  const [startPos, setStartPos] = useState<{x: number, y: number} | null>(null);
  const [currentShape, setCurrentShape] = useState<{x: number, y: number, w: number, h: number} | null>(null);
  const isDrawing = useRef(false);

  useEffect(() => {
    const handleResize = () => {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync store -> stage
  useEffect(() => {
    if (stageRef.current) {
      if (Math.abs(stageRef.current.x() - viewport.x) > 0.1 ||
          Math.abs(stageRef.current.y() - viewport.y) > 0.1 ||
          Math.abs(stageRef.current.scaleX() - viewport.zoom) > 0.001) {
            stageRef.current.position({ x: viewport.x, y: viewport.y });
            stageRef.current.scale({ x: viewport.zoom, y: viewport.zoom });
            stageRef.current.batchDraw();
      }
    }
  }, [viewport]);

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const scaleBy = 1.1;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();

    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    let newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
    
    // Limits
    if (newScale < 0.1) newScale = 0.1;
    if (newScale > 5) newScale = 5;

    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };

    stage.position(newPos);
    stage.scale({ x: newScale, y: newScale });
    
    setViewport({ x: newPos.x, y: newPos.y, zoom: newScale });
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    // Select tool logic: deselect if clicked on stage
    if (currentTool === 'select') {
       if (e.target === e.target.getStage()) {
           setSelected([]);
           setEditingElement(null);
       }
       return;
    }

    if (currentTool === 'text') {
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
            const id = uuidv4();
            addElement({
                id,
                type: 'text',
                x: pos.x,
                y: pos.y,
                text: 'Type here',
                fontSize: 20,
                fontFamily: 'Arial',
                fill: '#000000',
                rotation: 0,
                scaleX: 1,
                scaleY: 1,
                zIndex: elements.length + 1
            });
            setTool('select');
            setEditingElement(id);
        }
        return;
    }

    if (['rect', 'ellipse', 'diamond', 'parallelogram', 'cylinder', 'cloud'].includes(currentTool)) {
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
            isDrawing.current = true;
            setStartPos(pos);
            setCurrentShape({ x: pos.x, y: pos.y, w: 0, h: 0 });
        }
        return;
    }

    if (currentTool === 'arrow') {
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
            isDrawing.current = true;
            setCurrentPoints([pos.x, pos.y, pos.x, pos.y]);
        }
        return;
    }

    if (currentTool === 'pen') {
        isDrawing.current = true;
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
          setCurrentPoints([pos.x, pos.y]);
        }
    }
  };

  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!isDrawing.current) return;
    
    const stage = e.target.getStage();
    const pos = stage?.getRelativePointerPosition();
    if (!pos) return;

    if (['rect', 'ellipse', 'diamond', 'parallelogram', 'cylinder', 'cloud'].includes(currentTool) && startPos) {
        const w = pos.x - startPos.x;
        const h = pos.y - startPos.y;
        setCurrentShape({ x: startPos.x, y: startPos.y, w, h });
    } else if (currentTool === 'arrow') {
        setCurrentPoints((prev) => [prev[0], prev[1], pos.x, pos.y]);
    } else if (currentTool === 'pen') {
        setCurrentPoints((prev) => [...prev, pos.x, pos.y]);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    
    if (['rect', 'ellipse', 'diamond', 'parallelogram', 'cylinder', 'cloud'].includes(currentTool) && currentShape) {
        const finalX = currentShape.w < 0 ? currentShape.x + currentShape.w : currentShape.x;
        const finalY = currentShape.h < 0 ? currentShape.y + currentShape.h : currentShape.y;
        const finalW = Math.abs(currentShape.w);
        const finalH = Math.abs(currentShape.h);

        if (finalW > 5 && finalH > 5) {
            addElement({
                id: uuidv4(),
                type: currentTool as any,
                x: finalX,
                y: finalY,
                width: finalW,
                height: finalH,
                rotation: 0,
                style: {
                    stroke: { color: '#000', width: 2 },
                    fill: { color: 'transparent' }
                },
                zIndex: elements.length + 1
            });
        }
        setStartPos(null);
        setCurrentShape(null);
    } else if (currentTool === 'arrow' && currentPoints.length === 4) {
        addElement({
            id: uuidv4(),
            type: 'arrow',
            x: 0,
            y: 0,
            points: currentPoints,
            stroke: { color: '#000', width: 2 },
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            zIndex: elements.length + 1
        });
        setCurrentPoints([]);
    } else if (currentTool === 'pen' && currentPoints.length > 2) {
        const points: [number, number][] = [];
        for (let i = 0; i < currentPoints.length; i += 2) {
            points.push([currentPoints[i], currentPoints[i+1]]);
        }
        
        addElement({
            id: uuidv4(),
            type: 'freehand',
            points: points,
            stroke: { color: '#000', width: 2 },
            transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
            zIndex: elements.length + 1
        });
        setCurrentPoints([]);
    }
  };

  const isDraggable = currentTool === 'hand' && !isCanvasLocked;
  const cursorStyle = currentTool === 'hand' ? (isDraggable ? 'grab' : 'not-allowed') : currentTool === 'pen' ? 'crosshair' : 'default';

  const editingElement = elements.find(el => el.id === editingElementId);
  
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'hidden', cursor: cursorStyle, position: 'relative' }}>
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        onWheel={handleWheel}
        draggable={isDraggable}
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setViewport({
              x: e.target.x(),
              y: e.target.y(),
            });
          }
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown} // Basic touch support
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
      >
        <Layer>
          <Rect
            x={0}
            y={0}
            width={page.width}
            height={page.height}
            fill={page.background}
            shadowColor="black"
            shadowBlur={20}
            shadowOpacity={0.1}
          />
        </Layer>
        
        <ElementsLayer />
        <TransformerLayer />

        {/* Current Drawing Layer */}
        {currentPoints.length > 0 && currentTool === 'pen' && (
          <Layer>
            <Line
              points={currentPoints}
              stroke="#000"
              strokeWidth={2}
              tension={0.5}
              lineCap="round"
              lineJoin="round"
            />
          </Layer>
        )}
        {currentPoints.length === 4 && currentTool === 'arrow' && (
          <Layer>
            <Arrow
              points={currentPoints}
              stroke="#000"
              strokeWidth={2}
              pointerLength={10}
              pointerWidth={10}
            />
          </Layer>
        )}
        {currentShape && currentTool === 'rect' && (
           <Layer>
             <Rect
                x={currentShape.x}
                y={currentShape.y}
                width={currentShape.w}
                height={currentShape.h}
                stroke="#000"
                strokeWidth={2}
             />
           </Layer>
        )}
        {currentShape && currentTool === 'ellipse' && (
           <Layer>
             <Ellipse
                x={currentShape.x + currentShape.w / 2}
                y={currentShape.y + currentShape.h / 2}
                width={Math.abs(currentShape.w)}
                height={Math.abs(currentShape.h)}
                stroke="#000"
                strokeWidth={2}
             />
           </Layer>
        )}
        {currentShape && currentTool === 'diamond' && (
           <Layer>
             <Line
                points={[
                  currentShape.x + currentShape.w / 2, currentShape.y,
                  currentShape.x + currentShape.w, currentShape.y + currentShape.h / 2,
                  currentShape.x + currentShape.w / 2, currentShape.y + currentShape.h,
                  currentShape.x, currentShape.y + currentShape.h / 2
                ]}
                closed
                stroke="#000"
                strokeWidth={2}
             />
           </Layer>
        )}
        {currentShape && currentTool === 'parallelogram' && (
           <Layer>
             <Line
                points={[
                  currentShape.x + currentShape.w * 0.25, currentShape.y,
                  currentShape.x + currentShape.w, currentShape.y,
                  currentShape.x + currentShape.w * 0.75, currentShape.y + currentShape.h,
                  currentShape.x, currentShape.y + currentShape.h
                ]}
                closed
                stroke="#000"
                strokeWidth={2}
             />
           </Layer>
        )}
        {currentShape && (currentTool === 'cylinder' || currentTool === 'cloud') && (
           <Layer>
             <Rect
                x={currentShape.x}
                y={currentShape.y}
                width={currentShape.w}
                height={currentShape.h}
                stroke="#000"
                strokeWidth={2}
                dash={[5, 5]}
             />
           </Layer>
        )}
      </Stage>
      {editingElement && editingElement.type === 'text' && (() => {
          const textEl = editingElement as any; // TextElement
          const stage = stageRef.current;
          if (!stage) return null;
          
          const textPosition = { x: textEl.x, y: textEl.y };
          const absPos = stage.getAbsoluteTransform().point(textPosition);
          
          // Simple rotation handling for textarea is tricky, for now just position
          // If we want rotation, we need transform style
          
          return (
              <textarea
                  value={textEl.text}
                  onChange={(e) => updateElement(textEl.id, { text: e.target.value })}
                  onBlur={() => setEditingElement(null)}
                  autoFocus
                  style={{
                      position: 'absolute',
                      left: absPos.x + 'px',
                      top: absPos.y + 'px',
                      fontSize: (textEl.fontSize * stage.scaleX()) + 'px',
                      fontFamily: textEl.fontFamily,
                      color: textEl.fill,
                      border: '1px dashed #ccc',
                      padding: '0px',
                      margin: '0px',
                      background: 'rgba(255, 255, 255, 0.8)',
                      outline: 'none',
                      resize: 'none',
                      overflow: 'hidden',
                      whiteSpace: 'pre',
                      zIndex: 1000,
                      transform: `rotate(${textEl.rotation}deg)`,
                      transformOrigin: 'top left',
                      minWidth: '100px',
                      minHeight: '1.2em'
                  }}
                  onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          setEditingElement(null);
                      }
                  }}
                  ref={(input) => input && input.focus()}
              />
          );
      })()}
    </div>
  );
};
