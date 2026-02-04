import Konva from 'konva';

export interface SnapLine {
  orientation: 'vertical' | 'horizontal';
  position: number;
  points: number[]; // [x1, y1, x2, y2]
}

interface Box {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  // Edges
  left: number;
  center: number;
  right: number;
  top: number;
  middle: number;
  bottom: number;
}

export const getBox = (node: Konva.Node): Box => {
  const layer = node.getLayer();
  const box = node.getClientRect({ skipTransform: false, relativeTo: layer || undefined }); // AABB relative to layer (world space)
  return {
    id: node.id(),
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    left: box.x,
    center: box.x + box.width / 2,
    right: box.x + box.width,
    top: box.y,
    middle: box.y + box.height / 2,
    bottom: box.y + box.height,
  };
};

export const findSnapping = (
  dragNode: Konva.Node,
  otherBoxes: Box[],
  canvasBounds?: { width: number, height: number },
  threshold: number = 20,
  snapMode: 'center' | 'start' = 'center'
) => {
  const current = getBox(dragNode);
  const guides: SnapLine[] = [];
  
  // Add canvas bounds as a target if provided
  if (canvasBounds) {
      const cx = canvasBounds.width / 2;
      const cy = canvasBounds.height / 2;
      otherBoxes.push({
          id: 'CANVAS_BOUNDS',
          x: 0, y: 0, width: canvasBounds.width, height: canvasBounds.height,
          left: 0, center: cx, right: canvasBounds.width,
          top: 0, middle: cy, bottom: canvasBounds.height
      });
  }
  
  let snapX: number | null = null;
  let snapY: number | null = null;
  
  // We want to find the closest snap for X and Y separately
  let minDiffX = threshold + 1;
  let minDiffY = threshold + 1;

  // Vertical Alignments (Snap X)
  // Filter edges based on snapMode
  let vEdges = [
      { val: current.left, type: 'left', offset: 0 },
      { val: current.center, type: 'center', offset: current.width / 2 },
      { val: current.right, type: 'right', offset: current.width }
  ];

  if (snapMode === 'center') {
      vEdges = vEdges.filter(e => e.type === 'center');
  } else if (snapMode === 'start') {
      vEdges = vEdges.filter(e => e.type === 'left');
  }

  otherBoxes.forEach(box => {
      const targets = [
          { val: box.left, type: 'left' },
          { val: box.center, type: 'center' },
          { val: box.right, type: 'right' }
      ];

      vEdges.forEach(edge => {
          targets.forEach(target => {
              const diff = Math.abs(edge.val - target.val);
              if (diff < minDiffX) {
                  minDiffX = diff;
                  snapX = target.val - edge.offset; 
              }
          });
      });
  });

  // Grid Snapping (X) - 50px grid
  const GRID_SIZE = 50;
  const GUIDE_EXTENT = 100000; // Large value to make guides visually infinite (reach rulers)

  vEdges.forEach(edge => {
      const nearestGrid = Math.round(edge.val / GRID_SIZE) * GRID_SIZE;
      const diff = Math.abs(edge.val - nearestGrid);
      if (diff < minDiffX) {
          minDiffX = diff;
          snapX = nearestGrid - edge.offset;
      }
  });

  if (minDiffX <= threshold && snapX !== null) {
      const currentLeft = snapX;
      const currentCenter = snapX + current.width / 2;
      const currentRight = snapX + current.width;
      
      let vSnapValues: number[] = [];
      if (snapMode === 'center') {
          vSnapValues = [currentCenter];
      } else if (snapMode === 'start') {
          vSnapValues = [currentLeft];
      } else {
          vSnapValues = [currentLeft, currentCenter, currentRight];
      }
      
      // Check Object Snaps
      otherBoxes.forEach(box => {
           const targets = [box.left, box.center, box.right];
           for (let i=0; i<vSnapValues.length; i++) {
               for (let j=0; j<3; j++) {
                   if (Math.abs(vSnapValues[i] - targets[j]) < 5.0) {
                       const x = targets[j];
                       
                       guides.push({
                           orientation: 'vertical',
                           position: x,
                           points: [x, -GUIDE_EXTENT, x, GUIDE_EXTENT] 
                       });
                   }
               }
           }
      });

      // Check Grid Snaps
      if (guides.length === 0) {
         // It means we snapped to grid
         for (let i=0; i<vSnapValues.length; i++) {
             const val = vSnapValues[i];
             const nearestGrid = Math.round(val / GRID_SIZE) * GRID_SIZE;
             if (Math.abs(val - nearestGrid) < 5.0) {
                 guides.push({
                     orientation: 'vertical',
                     position: nearestGrid,
                     points: [nearestGrid, -GUIDE_EXTENT, nearestGrid, GUIDE_EXTENT]
                 });
             }
         }
      }
  }


  // Horizontal Alignments (Snap Y)
  let hEdges = [
      { val: current.top, type: 'top', offset: 0 },
      { val: current.middle, type: 'middle', offset: current.height / 2 },
      { val: current.bottom, type: 'bottom', offset: current.height }
  ];

  if (snapMode === 'center') {
      hEdges = hEdges.filter(e => e.type === 'middle');
  } else if (snapMode === 'start') {
      hEdges = hEdges.filter(e => e.type === 'top');
  }

  otherBoxes.forEach(box => {
      const targets = [
          { val: box.top, type: 'top' },
          { val: box.middle, type: 'middle' },
          { val: box.bottom, type: 'bottom' }
      ];

      hEdges.forEach(edge => {
          targets.forEach(target => {
              const diff = Math.abs(edge.val - target.val);
              if (diff < minDiffY) {
                  minDiffY = diff;
                  snapY = target.val - edge.offset;
              }
          });
      });
  });

  // Grid Snapping (Y)
  hEdges.forEach(edge => {
      const nearestGrid = Math.round(edge.val / GRID_SIZE) * GRID_SIZE;
      const diff = Math.abs(edge.val - nearestGrid);
      if (diff < minDiffY) {
          minDiffY = diff;
          snapY = nearestGrid - edge.offset;
      }
  });

  if (minDiffY <= threshold && snapY !== null) {
      const currentTop = snapY;
      const currentMiddle = snapY + current.height / 2;
      const currentBottom = snapY + current.height;
      
      let hSnapValues: number[] = [];
      if (snapMode === 'center') {
          hSnapValues = [currentMiddle];
      } else if (snapMode === 'start') {
          hSnapValues = [currentTop];
      } else {
          hSnapValues = [currentTop, currentMiddle, currentBottom];
      }
      
      // Check Object Snaps
      otherBoxes.forEach(box => {
           const targets = [box.top, box.middle, box.bottom];
           for (let i=0; i<hSnapValues.length; i++) {
               for (let j=0; j<3; j++) {
                   if (Math.abs(hSnapValues[i] - targets[j]) < 5.0) {
                       const y = targets[j];
                       
                       guides.push({
                           orientation: 'horizontal',
                           position: y,
                           points: [-GUIDE_EXTENT, y, GUIDE_EXTENT, y]
                       });
                   }
               }
           }
      });

      // Check Grid Snaps
      if (guides.filter(g => g.orientation === 'horizontal').length === 0) {
          for (let i=0; i<hSnapValues.length; i++) {
             const val = hSnapValues[i];
             const nearestGrid = Math.round(val / GRID_SIZE) * GRID_SIZE;
             if (Math.abs(val - nearestGrid) < 5.0) {
                 guides.push({
                     orientation: 'horizontal',
                     position: nearestGrid,
                     points: [-GUIDE_EXTENT, nearestGrid, GUIDE_EXTENT, nearestGrid]
                 });
             }
         }
      }
  }

  // Return the calculated new AABB Top-Left
  return { snapX, snapY, guides, currentBox: current };
};
