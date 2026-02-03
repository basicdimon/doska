import React from 'react';
import { Layer, Line, Rect, Ellipse, Arrow, Image as KonvaImage, Text, Group, Path } from 'react-konva';
import { useBoardStore } from '../store/useBoardStore';
import { ShapeElement, LineElement, FreehandElement, TextElement } from '../model/types';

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
  const { elements, updateElement, selectedIds, setSelected, currentTool, setEditingElement } = useBoardStore();

  const handleSelect = (id: string, e: any) => {
    if (currentTool === 'select') {
      e.cancelBubble = true;
      if (e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey) {
           const isSelected = selectedIds.includes(id);
           if (isSelected) {
               setSelected(selectedIds.filter(sid => sid !== id));
           } else {
               setSelected([...selectedIds, id]);
           }
      } else {
           setSelected([id]);
      }
    }
  };

  const handleDragEnd = (id: string, e: any) => {
    const el = elements.find(e => e.id === id);
    if (!el) return;

    if (el.type === 'freehand') {
        updateElement(id, {
            transform: {
                x: e.target.x(),
                y: e.target.y(),
                rotation: e.target.rotation(),
                scaleX: e.target.scaleX(),
                scaleY: e.target.scaleY(),
            }
        });
    } else if (['rect', 'image', 'text', 'diamond', 'parallelogram', 'cylinder', 'cloud'].includes(el.type)) {
        updateElement(id, {
            x: e.target.x(),
            y: e.target.y(),
            rotation: e.target.rotation(),
            scaleX: e.target.scaleX(),
            scaleY: e.target.scaleY(),
        });
    } else if (el.type === 'ellipse') {
        const shape = el as ShapeElement;
        updateElement(id, {
            x: e.target.x() - shape.width / 2,
            y: e.target.y() - shape.height / 2,
            rotation: e.target.rotation(),
            scaleX: e.target.scaleX(),
            scaleY: e.target.scaleY(),
        });
    } else if (el.type === 'arrow' || el.type === 'line') {
        updateElement(id, {
            x: e.target.x(),
            y: e.target.y(),
            rotation: e.target.rotation(),
            scaleX: e.target.scaleX(),
            scaleY: e.target.scaleY(),
        });
    }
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

        if (el.type === 'parallelogram') {
             const shape = el as ShapeElement;
             return <Line
                key={el.id}
                points={[
                  shape.width * 0.25, 0,
                  shape.width, 0,
                  shape.width * 0.75, shape.height,
                  0, shape.height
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
                    width={shape.width}
                    height={shape.height * 0.2}
                    stroke={shape.style.stroke.color}
                    strokeWidth={shape.style.stroke.width}
                    fill={shape.style.fill?.color || 'transparent'}
                 />
                 <Ellipse
                    x={shape.width / 2}
                    y={shape.height * 0.9}
                    width={shape.width}
                    height={shape.height * 0.2}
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

        if (el.type === 'cloud') {
             const shape = el as ShapeElement;
             const w = shape.width;
             const h = shape.height;
             const data = `M ${0.2*w} ${0.8*h} ` +
                          `A ${0.15*w} ${0.15*h} 0 0 1 ${0.2*w} ${0.5*h} ` +
                          `A ${0.25*w} ${0.25*h} 0 0 1 ${0.5*w} ${0.2*h} ` +
                          `A ${0.25*w} ${0.25*h} 0 0 1 ${0.8*w} ${0.5*h} ` +
                          `A ${0.15*w} ${0.15*h} 0 0 1 ${0.8*w} ${0.8*h} ` +
                          `Q ${0.5*w} ${0.9*h} ${0.2*w} ${0.8*h} Z`;
             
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
    </Layer>
  );
};
