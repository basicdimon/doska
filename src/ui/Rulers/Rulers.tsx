import React, { useEffect, useRef, useState } from 'react';
import { useBoardStore } from '../../store/useBoardStore';

const RULER_THICKNESS = 20;
const RULER_BG = '#f9f9f9';
const RULER_FG = '#666';
const FONT = '10px sans-serif';

interface RulerProps {
  type: 'horizontal' | 'vertical';
  width: number;
  height: number;
}

const Ruler: React.FC<RulerProps> = ({ type, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { viewport } = useBoardStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.fillStyle = RULER_BG;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = RULER_FG;
    ctx.font = FONT;
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#999';

    const zoom = viewport.zoom;
    
    // Determine major step size (e.g. 100, 200, 500 units)
    // We want a major tick every ~100 screen pixels
    const screenStepGoal = 100;
    const worldStepGoal = screenStepGoal / zoom;
    
    const magnitude = Math.pow(10, Math.floor(Math.log10(worldStepGoal)));
    let step = magnitude;
    if (worldStepGoal / magnitude >= 2) step = 2 * magnitude;
    if (worldStepGoal / magnitude >= 5) step = 5 * magnitude;
    
    // If step is too small (e.g. zoomed way out), clamp it? No, logic holds.
    
    const subStep = step / 10; 

    // Visible range in world coordinates
    const startOffset = type === 'horizontal' ? viewport.x : viewport.y;
    const dimension = type === 'horizontal' ? width : height;
    
    const startWorld = -startOffset / zoom;
    const endWorld = (dimension - startOffset) / zoom;

    // Align to subStep
    const firstTick = Math.floor(startWorld / subStep) * subStep;

    ctx.beginPath();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    for (let current = firstTick; current <= endWorld; current += subStep) {
        const screenPos = current * zoom + startOffset;
        
        // Skip if off screen (padding)
        if (screenPos < -10 || screenPos > dimension + 10) continue;

        // Determine tick type
        // Use epsilon for float comparison
        const tickIndex = Math.round(current / subStep);
        const isMajor = tickIndex % 10 === 0;
        const isMid = tickIndex % 5 === 0 && !isMajor;

        let tickLen = 4;
        if (isMajor) tickLen = RULER_THICKNESS;
        else if (isMid) tickLen = 8;
        
        const val = Math.round(current);

        if (type === 'horizontal') {
            ctx.moveTo(screenPos, RULER_THICKNESS - tickLen);
            ctx.lineTo(screenPos, RULER_THICKNESS);
            
            if (isMajor) {
                 ctx.fillText(val.toString(), screenPos + 4, 2);
            }
        } else {
            // Vertical ruler on right: tick marks should start from left edge (0) and go right (tickLen)
            ctx.moveTo(0, screenPos);
            ctx.lineTo(tickLen, screenPos);
            
            if (isMajor) {
                ctx.save();
                ctx.translate(RULER_THICKNESS - 2, screenPos); // Center on tick line
                ctx.rotate(Math.PI / 2);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'top'; // Draw towards the left (inside the ruler)
                ctx.fillText(val.toString(), 0, 0);
                ctx.restore();
            }
        }
    }
    ctx.stroke();

    // Draw border line
    ctx.beginPath();
    ctx.strokeStyle = '#ddd';
    if (type === 'horizontal') {
        ctx.moveTo(0, height);
        ctx.lineTo(width, height);
    } else {
        // Vertical ruler is on right, so border is on left (x=0)
        ctx.moveTo(0, 0);
        ctx.lineTo(0, height);
    }
    ctx.stroke();

  }, [viewport, width, height, type]);

  return <canvas ref={canvasRef} style={{ display: 'block' }} />;
};

export const Rulers = () => {
    const { showRulers } = useBoardStore();
    const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });

    useEffect(() => {
        const handleResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    if (!showRulers) return null;

    return (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 5 }}>
            {/* Horizontal */}
            <div style={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: RULER_THICKNESS, 
                height: RULER_THICKNESS, 
                overflow: 'hidden',
                pointerEvents: 'auto'
            }}>
                <Ruler type="horizontal" width={size.width - RULER_THICKNESS} height={RULER_THICKNESS} />
            </div>

            {/* Vertical (Right Side) */}
            <div style={{ 
                position: 'absolute', 
                top: RULER_THICKNESS, 
                right: 0, 
                bottom: 0, 
                width: RULER_THICKNESS, 
                overflow: 'hidden',
                pointerEvents: 'auto',
                borderLeft: '1px solid #ddd'
            }}>
                <Ruler type="vertical" width={RULER_THICKNESS} height={size.height - RULER_THICKNESS} />
            </div>

            {/* Corner Box (Top Right) */}
            <div style={{ 
                position: 'absolute', 
                top: 0, 
                right: 0, 
                width: RULER_THICKNESS, 
                height: RULER_THICKNESS, 
                background: RULER_BG, 
                borderLeft: '1px solid #ddd', 
                borderBottom: '1px solid #ddd',
                zIndex: 6,
                pointerEvents: 'auto'
            }} />
        </div>
    );
};
