import React, { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Rect, Line, Ellipse, Arrow, Circle } from 'react-konva';
import Konva from 'konva';
import { v4 as uuidv4 } from 'uuid';
import { useBoardStore } from '../store/useBoardStore';
import { ElementsLayer } from './ElementsLayer';
import { TransformerLayer } from './TransformerLayer';
import { getNearestPort, getConnectorPath } from '../utils/geometry';
import { ShapeElement } from '../model/types';

export const StageView = ({ stageRef }: { stageRef: React.RefObject<Konva.Stage> }) => {
  const { viewport, setViewport, currentTool, page, addElement, elements, setSelected, setTool, updateElement, editingElementId, setEditingElement, isCanvasLocked, currentColor, currentFontSize, currentFontFamily, currentFontStyle, currentTextDecoration, eraserSize, penSize } = useBoardStore();
  // const stageRef = useRef<Konva.Stage>(null); // Removed local ref
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  // Drawing state
  const [currentPoints, setCurrentPoints] = useState<number[]>([]);
  const [startPos, setStartPos] = useState<{x: number, y: number} | null>(null);
  const [currentShape, setCurrentShape] = useState<{x: number, y: number, w: number, h: number} | null>(null);
  const [activeConnector, setActiveConnector] = useState<{
      source: { id: string, portId?: string, anchor?: {x: number, y: number}, x: number, y: number },
      end: { x: number, y: number, portId?: string, anchor?: {x: number, y: number}, elementId?: string }
  } | null>(null);
  const [highlightedPort, setHighlightedPort] = useState<{x: number, y: number} | null>(null);
  const isDrawing = useRef(false);
  const previousToolRef = useRef<string | null>(null);
  const isPanningWithMiddleMouse = useRef(false);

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
    // Middle click pan
    if (e.evt.button === 1) {
        e.evt.preventDefault();
        previousToolRef.current = currentTool;
        isPanningWithMiddleMouse.current = true;
        setTool('hand');
        
        // Manually start dragging to avoid waiting for state update/re-render
        const stage = stageRef.current;
        if (stage) {
            stage.draggable(true);
            stage.startDrag();
        }
        return;
    }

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
                fontSize: currentFontSize,
                fontFamily: currentFontFamily,
                fontStyle: currentFontStyle,
                textDecoration: currentTextDecoration,
                fill: currentColor,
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

    if (currentTool === 'connector') {
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
            const shapes = elements.filter(el => ['rect', 'ellipse', 'diamond', 'cylinder', 'cloud', 'image'].includes(el.type)) as ShapeElement[];
            const nearest = getNearestPort(pos.x, pos.y, shapes);
            
            if (nearest) {
                isDrawing.current = true;
                setActiveConnector({
                    source: { id: nearest.elementId, portId: nearest.portId, anchor: nearest.anchor, x: nearest.x, y: nearest.y },
                    end: { x: pos.x, y: pos.y }
                });
            }
        }
        return;
    }

    if (['rect', 'ellipse', 'diamond', 'cylinder', 'comment'].includes(currentTool)) {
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
        return;
    }

    if (currentTool === 'eraser') {
        isDrawing.current = true;
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
          setCurrentPoints([pos.x, pos.y]);
        }
        return;
    }
  };

  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!isDrawing.current) return;
    
    const stage = e.target.getStage();

    if (currentTool === 'eraser') {
        const stage = e.target.getStage();
        const pos = stage?.getRelativePointerPosition();
        if (pos) {
            setCurrentPoints((prev) => [...prev, pos.x, pos.y]);
        }
        return;
    }

    const pos = stage?.getRelativePointerPosition();
    if (!pos) return;

    if (['rect', 'ellipse', 'diamond', 'cylinder', 'comment'].includes(currentTool) && startPos) {
        const w = pos.x - startPos.x;
        const h = pos.y - startPos.y;
        setCurrentShape({ x: startPos.x, y: startPos.y, w, h });
    } else if (currentTool === 'connector') {
         const shapes = elements.filter(el => ['rect', 'ellipse', 'diamond', 'cylinder', 'comment', 'image'].includes(el.type)) as ShapeElement[];
         
         if (isDrawing.current && activeConnector) {
             const nearest = getNearestPort(pos.x, pos.y, shapes);
             if (nearest) {
                  setActiveConnector({
                      ...activeConnector,
                      end: { x: nearest.x, y: nearest.y, portId: nearest.portId, anchor: nearest.anchor, elementId: nearest.elementId }
                  });
              } else {
                 setActiveConnector({
                     ...activeConnector,
                     end: { x: pos.x, y: pos.y, portId: undefined }
                 });
             }
             setHighlightedPort(null);
         } else {
             // Just hovering
             const nearest = getNearestPort(pos.x, pos.y, shapes);
             if (nearest) {
                 setHighlightedPort({x: nearest.x, y: nearest.y});
             } else {
                 setHighlightedPort(null);
             }
         }
    } else if (currentTool === 'arrow') {
        setCurrentPoints((prev) => [prev[0], prev[1], pos.x, pos.y]);
    } else if (currentTool === 'pen') {
        setCurrentPoints((prev) => [...prev, pos.x, pos.y]);
    }
  };

  const handleMouseUp = () => {
    if (isPanningWithMiddleMouse.current) {
        if (previousToolRef.current) {
            setTool(previousToolRef.current as any);
        }
        isPanningWithMiddleMouse.current = false;
        previousToolRef.current = null;
        return;
    }

    if (!isDrawing.current) return;
    isDrawing.current = false;
    
    if (['rect', 'ellipse', 'diamond', 'cylinder', 'comment'].includes(currentTool) && currentShape) {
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
                    stroke: { color: currentColor, width: 2 },
                    fill: { color: 'transparent' }
                },
                zIndex: elements.length + 1
            });
        }
        setStartPos(null);
        setCurrentShape(null);
    } else if (currentTool === 'connector' && activeConnector) {
        if (activeConnector.end.elementId && activeConnector.end.elementId !== activeConnector.source.id) {
             addElement({
                 id: uuidv4(),
                 type: 'connector',
                 source: { id: activeConnector.source.id, portId: activeConnector.source.portId, anchor: activeConnector.source.anchor },
                 target: { id: activeConnector.end.elementId, portId: activeConnector.end.portId, anchor: activeConnector.end.anchor },
                 stroke: { color: currentColor, width: 2 },
                 zIndex: elements.length + 1
             });
        }
        setActiveConnector(null);
    } else if (currentTool === 'arrow' && currentPoints.length === 4) {
        addElement({
            id: uuidv4(),
            type: 'arrow',
            x: 0,
            y: 0,
            points: currentPoints,
            stroke: { color: currentColor, width: 2 },
            rotation: 0,
            scaleX: 1,
            scaleY: 1,
            zIndex: elements.length + 1
        });
        setCurrentPoints([]);
    } else if ((currentTool === 'pen' || currentTool === 'eraser') && currentPoints.length > 2) {
        const points: [number, number][] = [];
        for (let i = 0; i < currentPoints.length; i += 2) {
            points.push([currentPoints[i], currentPoints[i+1]]);
        }
        
        addElement({
            id: uuidv4(),
            type: 'freehand',
            points: points,
            stroke: { 
                color: currentTool === 'eraser' ? '#ffffff' : currentColor, 
                width: currentTool === 'eraser' ? eraserSize : penSize 
            },
            transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
            zIndex: elements.length + 1,
            mode: currentTool === 'eraser' ? 'erase' : 'draw'
        });
        setCurrentPoints([]);
    }
  };

  const isDraggable = currentTool === 'hand' && !isCanvasLocked;
  const cursorStyle = currentTool === 'hand' ? (isDraggable ? 'grab' : 'not-allowed') : currentTool === 'pen' ? 'crosshair' : currentTool === 'eraser' ? 'cell' : 'default';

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
        onTouchStart={handleMouseDown as any} // Basic touch support
        onTouchMove={handleMouseMove as any}
        onTouchEnd={handleMouseUp as any}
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
        {currentPoints.length > 0 && (currentTool === 'pen' || currentTool === 'eraser') && (
          <Layer>
            <Line
              points={currentPoints}
              stroke={currentTool === 'eraser' ? '#cccccc' : currentColor}
              strokeWidth={currentTool === 'eraser' ? eraserSize : penSize}
              opacity={currentTool === 'eraser' ? 0.5 : 1}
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
              stroke={currentColor}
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
                stroke={currentColor}
                strokeWidth={2}
             />
           </Layer>
        )}
        {currentShape && currentTool === 'ellipse' && (
           <Layer>
             <Ellipse
                x={currentShape.x + currentShape.w / 2}
                y={currentShape.y + currentShape.h / 2}
                radiusX={Math.abs(currentShape.w) / 2}
                radiusY={Math.abs(currentShape.h) / 2}
                stroke={currentColor}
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
                stroke={currentColor}
                strokeWidth={2}
             />
           </Layer>
        )}
        {currentShape && (currentTool === 'cylinder' || currentTool === 'comment') && (
           <Layer>
             <Rect
                x={currentShape.x}
                y={currentShape.y}
                width={currentShape.w}
                height={currentShape.h}
                stroke={currentColor}
                strokeWidth={2}
                dash={[5, 5]}
             />
           </Layer>
        )}
        {activeConnector && (
              <Layer>
                   <Arrow
                      points={getConnectorPath(
                          { x: activeConnector.source.x, y: activeConnector.source.y, id: activeConnector.source.portId, anchor: activeConnector.source.anchor },
                          { x: activeConnector.end.x, y: activeConnector.end.y, id: activeConnector.end.portId, anchor: activeConnector.end.anchor }
                      )}
                      // bezier={true}
                      stroke={currentColor}
                      strokeWidth={2}
                      fill={currentColor}
                      pointerLength={10}
                      pointerWidth={10}
                      // Default preview always shows end arrow, can add UI later to toggle start
                      pointerAtEnding={true} 
                      cornerRadius={5}
                   />
                   <Circle x={activeConnector.source.x} y={activeConnector.source.y} radius={4} fill={currentColor} />
                   <Circle x={activeConnector.end.x} y={activeConnector.end.y} radius={4} fill={currentColor} />
              </Layer>
          )}
        {highlightedPort && (
            <Layer>
                <Circle 
                    x={highlightedPort.x} 
                    y={highlightedPort.y} 
                    radius={5} 
                    stroke="#0096fd" 
                    strokeWidth={2}
                    fill="white"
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
