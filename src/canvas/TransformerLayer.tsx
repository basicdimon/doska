import React, { useEffect, useRef } from 'react';
import { Layer, Transformer } from 'react-konva';
import Konva from 'konva';
import { useBoardStore } from '../store/useBoardStore';
import { ShapeElement } from '../model/types';

export const TransformerLayer = () => {
  const { selectedIds, elements, updateElement } = useBoardStore();
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (trRef.current) {
      const stage = trRef.current.getStage();
      if (!stage) return;

      const selectedNodes = selectedIds
        .map((id) => stage.findOne('#' + id))
        .filter((node): node is Konva.Node => !!node);

      trRef.current.nodes(selectedNodes);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [selectedIds, elements]);

  const handleTransformEnd = () => {
    const nodes = trRef.current?.nodes();
    if (!nodes) return;

    nodes.forEach((node) => {
      const id = node.id();
      const element = elements.find((e) => e.id === id);
      if (!element) return;

      // Generic transform update for all elements
      // We rely on scaleX/scaleY instead of baking it into width/height
      // This prevents issues with negative scales (flipping) and "jumping"
      if (['rect', 'ellipse', 'image', 'text', 'diamond', 'parallelogram', 'cylinder', 'cloud', 'arrow', 'line', 'connector', 'freehand'].includes(element.type)) {
          updateElement(id, {
              x: node.x(),
              y: node.y(),
              rotation: node.rotation(),
              scaleX: node.scaleX(),
              scaleY: node.scaleY(),
              // For freehand, we might need to update 'transform' property specifically if we kept that structure
              // But looking at previous code, freehand uses a nested 'transform' object in types, 
              // while others use top-level properties.
              // Let's check type definition.
          } as any);
          
          if (element.type === 'freehand') {
               updateElement(id, {
                 transform: {
                     x: node.x(),
                     y: node.y(),
                     rotation: node.rotation(),
                     scaleX: node.scaleX(),
                     scaleY: node.scaleY(),
                 }
               });
          }
      }
    });
  };

  if (selectedIds.length === 0) return null;

  return (
    <Layer>
      <Transformer
        ref={trRef}
        boundBoxFunc={(oldBox, newBox) => {
          if (newBox.width < 5 || newBox.height < 5) {
            return oldBox;
          }
          return newBox;
        }}
        onTransformEnd={handleTransformEnd}
      />
    </Layer>
  );
};
