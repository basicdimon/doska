import React, { useState, useRef } from 'react';
import { Layer, Line, Rect, Ellipse, Arrow, Image as KonvaImage, Text, Group, Path, Circle } from 'react-konva';
import { useBoardStore } from '../store/useBoardStore';
import { ShapeElement, LineElement, FreehandElement, TextElement, ConnectorElement } from '../model/types';
import { getPorts, getConnectorPath, getNearestPort, toWorldSpace } from '../utils/geometry';
import { getBox, findSnapping, SnapLine } from './SnappingHelpers';

const ConnectorHandles = ({ connector, points, elements, updateElement }: { 
    connector: ConnectorElement, 
    points: number[], 
    elements: ShapeElement[], 
    updateElement: (id: string, updates: Partial<ConnectorElement>) => void 
}) => {
    const [dragPos, setDragPos] = useState<{x: number, y: number} | null>(null);
    const [dragType, setDragType] = useState<'start' | 'end' | 'bend' | null>(null);

    // Helper to get handle positions
    const startPos = { x: points[0], y: points[1] };
    const endPos = { x: points[points.length - 2], y: points[points.length - 1] };
    
    // Check if we have a bend segment (Z or U shape, length 12)
    const hasBend = points.length === 12;
    let bendPos = null;
    let bendOrientation: 'vertical' | 'horizontal' | null = null;
    
    if (hasBend) {
        // Middle segment is indices 4,5 to 6,7
        const c1 = { x: points[4], y: points[5] };
        const c2 = { x: points[6], y: points[7] };
        bendPos = { x: (c1.x + c2.x) / 2, y: (c1.y + c2.y) / 2 };
        
        if (Math.abs(c1.x - c2.x) < 1) bendOrientation = 'vertical'; // Segment is vertical, moves horizontally
        else bendOrientation = 'horizontal'; // Segment is horizontal, moves vertically
    }

    const handleDragStart = (e: any, type: 'start' | 'end' | 'bend') => {
        e.cancelBubble = true;
        setDragType(type);
    };

    const handleDragMove = (e: any) => {
        e.cancelBubble = true;
        setDragPos({ x: e.target.x(), y: e.target.y() });
    };

    const handleDragEnd = (e: any, type: 'start' | 'end' | 'bend') => {
        e.cancelBubble = true;
        const stage = e.target.getStage();
        const pos = stage.getPointerPosition();
        if (!pos) {
             setDragPos(null);
             setDragType(null);
             return;
        }
        
        // Transform pointer to local stage coordinates (accounting for zoom/pan)
        const x = e.target.x();
        const y = e.target.y();

        let success = false;

        if (type === 'start' || type === 'end') {
            const nearest = getNearestPort(x, y, elements);
            if (nearest) {
                if (type === 'start') {
                    updateElement(connector.id, { source: { id: nearest.elementId, portId: nearest.portId, anchor: nearest.anchor } });
                } else {
                    updateElement(connector.id, { target: { id: nearest.elementId, portId: nearest.portId, anchor: nearest.anchor } });
                }
                success = true;
            }
        } else if (type === 'bend' && bendOrientation) {
            // Update routeOffset
            const newOffset = bendOrientation === 'vertical' ? x : y;
            updateElement(connector.id, { routeOffset: newOffset });
            success = true;
        }

        // Snap back logic if failed (force visual reset)
        if (!success) {
            // We rely on React re-rendering to reset the position from props.
            // However, Konva node has modified position. We must reset it manually if we want instant snapback
            // without waiting for a re-render that might not happen if props didn't change.
            // Actually, if we don't call updateElement, props don't change.
            // So we MUST manually reset the node position.
            if (type === 'start') {
                e.target.position({ x: startPos.x, y: startPos.y });
            } else if (type === 'end') {
                e.target.position({ x: endPos.x, y: endPos.y });
            } else if (type === 'bend' && bendPos) {
                 e.target.position({ x: bendPos.x, y: bendPos.y });
            }
            // Force layer redraw to show reset
            e.target.getLayer()?.batchDraw();
        }

        setDragPos(null);
        setDragType(null);
    };

    return (
        <Group>
            {/* Start Handle */}
            <Circle
                x={startPos.x}
                y={startPos.y}
                radius={8}
                hitStrokeWidth={20} // Increase hit area
                fill="#3b82f6"
                stroke="white"
                strokeWidth={2}
                draggable
                onDragStart={(e) => handleDragStart(e, 'start')}
                onDragMove={handleDragMove}
                onDragEnd={(e) => handleDragEnd(e, 'start')}
                onMouseDown={(e) => { e.cancelBubble = true; }}
                onMouseEnter={(e) => { const container = e.target.getStage()?.container(); if (container) container.style.cursor = 'pointer'; }}
                onMouseLeave={(e) => { const container = e.target.getStage()?.container(); if (container) container.style.cursor = 'default'; }}
            />

            {/* End Handle */}
            <Circle
                x={endPos.x}
                y={endPos.y}
                radius={8}
                hitStrokeWidth={20}
                fill="#3b82f6"
                stroke="white"
                strokeWidth={2}
                draggable
                onDragStart={(e) => handleDragStart(e, 'end')}
                onDragMove={handleDragMove}
                onDragEnd={(e) => handleDragEnd(e, 'end')}
                onMouseDown={(e) => { e.cancelBubble = true; }}
                onMouseEnter={(e) => { const container = e.target.getStage()?.container(); if (container) container.style.cursor = 'pointer'; }}
                onMouseLeave={(e) => { const container = e.target.getStage()?.container(); if (container) container.style.cursor = 'default'; }}
            />

            {/* Bend Handle */}
            {hasBend && bendPos && (
                <Rect
                    x={bendPos.x - 6}
                    y={bendPos.y - 6}
                    width={12}
                    height={12}
                    fill="#fbbf24"
                    stroke="white"
                    strokeWidth={2}
                    draggable
                    dragBoundFunc={(pos) => {
                        let newX = pos.x;
                        let newY = pos.y;
                        const SNAP = 20; // Snap threshold

                        // Get p1Out (index 2,3) and p2Out (index 8,9)
                        const p1Out = { x: points[2], y: points[3] };
                        const p2Out = { x: points[8], y: points[9] };

                        if (bendOrientation === 'vertical') {
                            // Moving horizontally (X), Y is fixed
                            newY = bendPos!.y;
                            
                            // Snap X to p1Out.x or p2Out.x
                            if (Math.abs(newX - p1Out.x) < SNAP) newX = p1Out.x;
                            else if (Math.abs(newX - p2Out.x) < SNAP) newX = p2Out.x;
                        } else {
                            // Moving vertically (Y), X is fixed
                            newX = bendPos!.x;

                            // Snap Y to p1Out.y or p2Out.y
                            if (Math.abs(newY - p1Out.y) < SNAP) newY = p1Out.y;
                            else if (Math.abs(newY - p2Out.y) < SNAP) newY = p2Out.y;
                        }

                        return { x: newX, y: newY };
                    }}
                    onDragStart={(e) => handleDragStart(e, 'bend')}
                    onDragMove={handleDragMove}
                    onDragEnd={(e) => handleDragEnd(e, 'bend')}
                    onMouseDown={(e) => { e.cancelBubble = true; }}
                    onMouseEnter={(e) => { const container = e.target.getStage()?.container(); if (container) container.style.cursor = 'ew-resize'; }} 
                    onMouseLeave={(e) => { const container = e.target.getStage()?.container(); if (container) container.style.cursor = 'default'; }}
                />
            )}

            {/* Drag Preview Line for Start/End */}
            {(dragType === 'start' || dragType === 'end') && dragPos && (
                <Line
                    points={dragType === 'start' 
                        ? [dragPos.x, dragPos.y, endPos.x, endPos.y] 
                        : [startPos.x, startPos.y, dragPos.x, dragPos.y]
                    }
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dash={[5, 5]}
                    listening={false}
                />
            )}
        </Group>
    );
};

const URLImage = ({ element, ...props }: { element: ShapeElement } & any) => {
    const [image, setImage] = React.useState<HTMLImageElement | null>(null);
    
    React.useEffect(() => {
        if (!element.src) return;
        const img = new window.Image();
        img.src = element.src;
        img.onload = () => setImage(img);
    }, [element.src]);
    
    return <KonvaImage image={image || undefined} {...props} />;
};

export const ElementsLayer = () => {
  const { elements, updateElement, selectedIds, setSelected, currentTool, setEditingElement, showRulers, showSnapping, snapMode, page } = useBoardStore();
  const [guides, setGuides] = useState<SnapLine[]>([]);
  const dragStartPositions = useRef<Record<string, {x: number, y: number}>>({});

  const handleSelect = (id: string, e: any) => {
    if (currentTool === 'select') {
      e.cancelBubble = true;
      
      const clickedEl = elements.find(el => el.id === id);
      const groupId = clickedEl?.groupId;
      let idsToSelect = [id];

      if (groupId) {
          idsToSelect = elements.filter(el => el.groupId === groupId).map(el => el.id);
      }

      if (e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey) {
           const isSelected = selectedIds.includes(id);
           if (isSelected) {
               setSelected(selectedIds.filter(sid => !idsToSelect.includes(sid)));
           } else {
               // Use Set to avoid duplicates
               const newSet = new Set([...selectedIds, ...idsToSelect]);
               setSelected(Array.from(newSet));
           }
      } else {
           setSelected(idsToSelect);
      }
    }
  };

  const handleDragStart = (id: string, e: any) => {
      const stage = e.target.getStage();
      const positions: Record<string, {x: number, y: number}> = {};
      
      // Track all selected elements
      // Ensure we include the dragged one even if not in selectedIds (though it should be)
      const idsToTrack = new Set([...selectedIds, id]);
      
      idsToTrack.forEach(sid => {
          const node = stage.findOne('#' + sid);
          if (node) {
               positions[sid] = { x: node.x(), y: node.y() };
          }
      });
      
      dragStartPositions.current = positions;
  };

  const handleDragMove = (id: string, e: any) => {
    if (!showSnapping || !showRulers) {
        setGuides([]);
    } else {
        const layer = e.target.getLayer();
        const otherNodes = layer.getChildren().filter((n: any) => {
            if (n.id() === id) return false; 
            if (selectedIds.includes(n.id())) return false; // Don't snap to other selected nodes moving with us
            if (!n.id()) return false; 
            return elements.some(el => el.id === n.id() && el.type !== 'connector' && el.type !== 'freehand');
        });

        const otherBoxes = otherNodes.map((n: any) => getBox(n));
        
        const { snapX, snapY, guides: newGuides, currentBox } = findSnapping(e.target, otherBoxes, page, 20, snapMode);
        
        if (snapX !== null && currentBox) {
            const deltaX = snapX - currentBox.left;
            e.target.x(e.target.x() + deltaX);
        }
        if (snapY !== null && currentBox) {
            const deltaY = snapY - currentBox.top;
            e.target.y(e.target.y() + deltaY);
        }
        
        setGuides(newGuides);
    }

    // Propagate movement to other selected elements
    const startPos = dragStartPositions.current[id];
    if (startPos) {
        const dx = e.target.x() - startPos.x;
        const dy = e.target.y() - startPos.y;
        
        const stage = e.target.getStage();
        selectedIds.forEach(sid => {
            if (sid === id) return; // Skip self (already moved/snapped)
            const node = stage.findOne('#' + sid);
            const initial = dragStartPositions.current[sid];
            if (node && initial) {
                node.x(initial.x + dx);
                node.y(initial.y + dy);
            }
        });
    }
  };

  const handleDragEnd = (id: string, e: any) => {
    setGuides([]);
    const stage = e.target.getStage();
    const idsToUpdate = new Set([...selectedIds, id]);
    
    idsToUpdate.forEach(updateId => {
        const node = stage.findOne('#' + updateId);
        if (!node) return;
        
        const el = elements.find(el => el.id === updateId);
        if (!el) return;

        const updates: any = {};
        
        if (el.type === 'freehand') {
            updates.transform = {
                x: node.x(),
                y: node.y(),
                rotation: node.rotation(),
                scaleX: node.scaleX(),
                scaleY: node.scaleY(),
            };
        } else if (['rect', 'image', 'text', 'diamond', 'cylinder', 'comment', 'arrow', 'line'].includes(el.type)) {
            updates.x = node.x();
            updates.y = node.y();
            updates.rotation = node.rotation();
            updates.scaleX = node.scaleX();
            updates.scaleY = node.scaleY();
        } else if (el.type === 'ellipse') {
             const shape = el as ShapeElement;
             // Ellipse specific offset logic from original code
             // Note: original code did x: node.x() - width/2. 
             // This implies node.x() is center? Konva Ellipse x/y IS center.
             // But my generic update assumes node properties map to model.
             // Let's keep original logic.
             updates.x = node.x() - shape.width / 2;
             updates.y = node.y() - shape.height / 2;
             updates.rotation = node.rotation();
             updates.scaleX = node.scaleX();
             updates.scaleY = node.scaleY();
        }

        updateElement(updateId, updates);
    });
  };

  return (
    <Layer>
      {elements.map((el) => {
        const isSelected = selectedIds.includes(el.id);
        const draggable = currentTool === 'select';

        const commonProps = {
            id: el.id,
            draggable: draggable,
            onClick: (e: any) => handleSelect(el.id, e),
            onTap: (e: any) => handleSelect(el.id, e),
            onDragStart: (e: any) => handleDragStart(el.id, e),
            onDragMove: (e: any) => handleDragMove(el.id, e),
            onDragEnd: (e: any) => handleDragEnd(el.id, e),
        };

        if (el.type === 'freehand') {
            const freehand = el as FreehandElement;
            return <Line
                key={el.id}
                points={freehand.points.flat()}
                stroke={freehand.stroke.color}
                strokeWidth={freehand.stroke.width}
                tension={0.5}
                lineCap="round"
                lineJoin="round"
                globalCompositeOperation={freehand.mode === 'erase' ? 'destination-out' : 'source-over'}
                {...freehand.transform}
                {...commonProps}
            />
        }
        
        if (el.type === 'rect') {
            const shape = el as ShapeElement;
            return <Rect
                key={el.id}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                rotation={shape.rotation || 0}
                scaleX={shape.scaleX || 1}
                scaleY={shape.scaleY || 1}
                stroke={shape.style.stroke.color}
                strokeWidth={shape.style.stroke.width}
                strokeScaleEnabled={false}
                fill={shape.style.fill?.color || 'transparent'}
                {...commonProps}
            />
        }

        if (el.type === 'ellipse') {
             const shape = el as ShapeElement;
             return <Ellipse
                key={el.id}
                x={shape.x + shape.width / 2}
                y={shape.y + shape.height / 2}
                radiusX={shape.width / 2}
                radiusY={shape.height / 2}
                rotation={shape.rotation || 0}
                scaleX={shape.scaleX || 1}
                scaleY={shape.scaleY || 1}
                stroke={shape.style.stroke.color}
                strokeWidth={shape.style.stroke.width}
                strokeScaleEnabled={false}
                fill={shape.style.fill?.color || 'transparent'}
                {...commonProps}
             />
        }

        if (el.type === 'arrow') {
             const line = el as LineElement;
             return <Arrow
                key={el.id}
                x={line.x}
                y={line.y}
                rotation={line.rotation || 0}
                scaleX={line.scaleX || 1}
                scaleY={line.scaleY || 1}
                points={line.points}
                pointerLength={line.pointerLength || 10}
                pointerWidth={line.pointerWidth || 10}
                pointerAtBeginning={line.markers?.start}
                pointerAtEnding={line.markers?.end !== false}
                stroke={line.stroke.color}
                strokeWidth={line.stroke.width}
                fill={line.stroke.color}
                {...commonProps}
             />
        }
        
        if (el.type === 'image') {
            const shape = el as ShapeElement;
            return <URLImage
                key={el.id}
                element={shape}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                rotation={shape.rotation || 0}
                {...commonProps}
            />
        }

        if (el.type === 'text') {
            const textEl = el as TextElement;
            return <Text
                key={el.id}
                text={textEl.text}
                x={textEl.x}
                y={textEl.y}
                fontSize={textEl.fontSize}
                fontFamily={textEl.fontFamily}
                fill={textEl.fill}
                rotation={textEl.rotation}
                scaleX={textEl.scaleX}
                scaleY={textEl.scaleY}
                width={textEl.width}
                align={textEl.align || 'left'}
                fontStyle={textEl.fontStyle}
                textDecoration={textEl.textDecoration}
                wrap="word"
                {...commonProps}
                onDblClick={() => setEditingElement(el.id)}
            />
        }

        if (el.type === 'diamond') {
             const shape = el as ShapeElement;
             return <Line
                key={el.id}
                points={[
                  shape.width / 2, 0,
                  shape.width, shape.height / 2,
                  shape.width / 2, shape.height,
                  0, shape.height / 2
                ]}
                closed
                x={shape.x}
                y={shape.y}
                rotation={shape.rotation || 0}
                scaleX={shape.scaleX || 1}
                scaleY={shape.scaleY || 1}
                stroke={shape.style.stroke.color}
                strokeWidth={shape.style.stroke.width}
                strokeScaleEnabled={false}
                fill={shape.style.fill?.color || 'transparent'}
                {...commonProps}
             />
        }

        if (el.type === 'connector') {
             const connector = el as ConnectorElement;
             // Only render if source and target exist
             const sourceEl = elements.find(e => e.id === connector.source.id) as ShapeElement;
             const targetEl = elements.find(e => e.id === connector.target.id) as ShapeElement;

             if (sourceEl && targetEl) {
                 let p1: { x: number, y: number, id?: string, anchor?: {x: number, y: number} } | null = null;
                 if (connector.source.portId) {
                     const sourcePorts = getPorts(sourceEl);
                     const port = sourcePorts.find(p => p.id === connector.source.portId);
                     if (port) p1 = { ...port, id: port.id };
                 } else if (connector.source.anchor) {
                     const pos = toWorldSpace(connector.source.anchor.x * sourceEl.width, connector.source.anchor.y * sourceEl.height, sourceEl);
                     p1 = { x: pos.x, y: pos.y, anchor: connector.source.anchor };
                 }

                 let p2: { x: number, y: number, id?: string, anchor?: {x: number, y: number} } | null = null;
                 if (connector.target.portId) {
                     const targetPorts = getPorts(targetEl);
                     const port = targetPorts.find(p => p.id === connector.target.portId);
                     if (port) p2 = { ...port, id: port.id };
                 } else if (connector.target.anchor) {
                     const pos = toWorldSpace(connector.target.anchor.x * targetEl.width, connector.target.anchor.y * targetEl.height, targetEl);
                     p2 = { x: pos.x, y: pos.y, anchor: connector.target.anchor };
                 }
                 
                 if (p1 && p2) {
                     const points = getConnectorPath(p1, p2, connector.routeOffset);
              return (
                <React.Fragment key={el.id}>
                  <Arrow
                    points={points}
                    // bezier={true} // Removed bezier
                    stroke={connector.stroke.color}
                    strokeWidth={connector.stroke.width}
                    fill={connector.stroke.color}
                    lineCap="round"
                    lineJoin="round"
                    pointerLength={10}
                    pointerWidth={10}
                    pointerAtBeginning={connector.markers?.start}
                    pointerAtEnding={connector.markers?.end !== false}
                    cornerRadius={5} // Added cornerRadius for nicer turns
                    draggable={false}
                    onClick={commonProps.onClick}
                    onTap={commonProps.onTap}
                    shadowColor="#4f46e5"
                    shadowBlur={isSelected ? 5 : 0}
                    shadowOpacity={isSelected ? 1 : 0}
                  />
                  {isSelected && selectedIds.length === 1 && (
                    <ConnectorHandles 
                        connector={connector} 
                        points={points} 
                        elements={elements.filter(e => e.type !== 'connector' && e.type !== 'line' && e.type !== 'arrow' && e.type !== 'freehand') as ShapeElement[]}
                        updateElement={updateElement}
                    />
                  )}
                </React.Fragment>
              );
            }
          }
          return null;
        }

        if (el.type === 'cylinder') {
             const shape = el as ShapeElement;
             return <Group
                key={el.id}
                x={shape.x}
                y={shape.y}
                rotation={shape.rotation || 0}
                scaleX={shape.scaleX || 1}
                scaleY={shape.scaleY || 1}
                {...commonProps}
             >
                <Rect
                    x={0}
                    y={shape.height * 0.1}
                    width={shape.width}
                    height={shape.height * 0.8}
                    stroke="transparent"
                    fill={shape.style.fill?.color || 'transparent'}
                />
                 <Ellipse
                    x={shape.width / 2}
                    y={shape.height * 0.1}
                    radiusX={shape.width / 2}
                    radiusY={shape.height * 0.1}
                    stroke={shape.style.stroke.color}
                    strokeWidth={shape.style.stroke.width}
                    fill={shape.style.fill?.color || 'transparent'}
                 />
                 <Ellipse
                    x={shape.width / 2}
                    y={shape.height * 0.9}
                    radiusX={shape.width / 2}
                    radiusY={shape.height * 0.1}
                    stroke={shape.style.stroke.color}
                    strokeWidth={shape.style.stroke.width}
                    fill={shape.style.fill?.color || 'transparent'}
                 />
                 <Line
                    points={[0, shape.height * 0.1, 0, shape.height * 0.9]}
                    stroke={shape.style.stroke.color}
                    strokeWidth={shape.style.stroke.width}
                 />
                 <Line
                    points={[shape.width, shape.height * 0.1, shape.width, shape.height * 0.9]}
                    stroke={shape.style.stroke.color}
                    strokeWidth={shape.style.stroke.width}
                 />
             </Group>
        }

        if (el.type === 'comment') {
             const shape = el as ShapeElement;
             const w = shape.width;
             const h = shape.height;
             const r = Math.min(w, h) * 0.1;
             const bh = h * 0.85; // Bubble height
             
             const data = `M ${r} 0 ` +
                          `L ${w-r} 0 Q ${w} 0 ${w} ${r} ` +
                          `L ${w} ${bh-r} Q ${w} ${bh} ${w-r} ${bh} ` +
                          `L ${w*0.45} ${bh} ` +
                          `L ${w*0.2} ${h} ` +
                          `L ${w*0.3} ${bh} ` +
                          `L ${r} ${bh} Q 0 ${bh} 0 ${bh-r} ` +
                          `L 0 ${r} Q 0 0 ${r} 0 Z`;
             
             return <Path
                key={el.id}
                x={shape.x}
                y={shape.y}
                data={data}
                rotation={shape.rotation || 0}
                scaleX={shape.scaleX || 1}
                scaleY={shape.scaleY || 1}
                stroke={shape.style.stroke.color}
                strokeWidth={shape.style.stroke.width}
                strokeScaleEnabled={false}
                fill={shape.style.fill?.color || 'transparent'}
                {...commonProps}
             />
        }

        return null;
      })}
      {guides.map((guide, i) => (
        <Line
            key={`guide-${i}`}
            points={guide.points}
            stroke="#0096fd"
            strokeWidth={2}
            dash={[4, 4]}
            listening={false}
        />
      ))}
    </Layer>
  );
};
