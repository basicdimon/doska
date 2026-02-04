import { Layer, Transformer } from 'react-konva';
import { useBoardStore } from '../store/useBoardStore';
import { useRef, useEffect } from 'react';
import Konva from 'konva';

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

  const handleTransform = () => {
    const nodes = trRef.current?.nodes();
    if (!nodes) return;
    
    nodes.forEach((node: Konva.Node) => {
         const el = elements.find(e => e.id === node.id());
         if (el?.type === 'text') {
             // For text, update width instead of scale to support wrapping
             node.width(node.width() * node.scaleX());
             node.scaleX(1);
             node.scaleY(1);
         }
    });
  };

  const handleTransformEnd = () => {
    const nodes = trRef.current?.nodes();
    if (!nodes) return;

    nodes.forEach((node: Konva.Node) => {
      const id = node.id();
      const element = elements.find((e) => e.id === id);
      if (!element) return;

      // Generic transform update for all elements
      // We rely on scaleX/scaleY instead of baking it into width/height
      // This prevents issues with negative scales (flipping) and "jumping"
      if (['rect', 'ellipse', 'image', 'text', 'diamond', 'cylinder', 'comment', 'arrow', 'line', 'connector', 'freehand'].includes(element.type)) {
          const updates: any = {
              x: node.x(),
              y: node.y(),
              rotation: node.rotation(),
              scaleX: node.scaleX(),
              scaleY: node.scaleY(),
          };
          
          if (element.type === 'text') {
              updates.width = node.width();
          }

          updateElement(id, updates);
          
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
        onTransform={handleTransform}
        onTransformEnd={handleTransformEnd}
      />
    </Layer>
  );
};
