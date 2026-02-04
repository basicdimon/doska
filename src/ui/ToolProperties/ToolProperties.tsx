import React from 'react';
import { useBoardStore } from '../../store/useBoardStore';
import { Circle, Pencil } from 'lucide-react';

export const ToolProperties = () => {
    const { currentTool, eraserSize, setEraserSize, penSize, setPenSize } = useBoardStore();

    if (currentTool !== 'eraser' && currentTool !== 'pen') return null;

    const isEraser = currentTool === 'eraser';
    const currentSize = isEraser ? eraserSize : penSize;
    const setSize = isEraser ? setEraserSize : setPenSize;
    const label = isEraser ? 'Eraser Size:' : 'Pen Size:';
    const Icon = isEraser ? Circle : Pencil;

    const handleSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const size = parseInt(e.target.value);
        if (!isNaN(size) && size > 0) {
            setSize(size);
        }
    };

    return (
        <div style={{
            position: 'absolute',
            bottom: '80px', 
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'white',
            padding: '8px 16px',
            borderRadius: '8px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            zIndex: 100,
            color: '#4b5563',
            fontSize: '14px',
            fontWeight: 500
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon size={16} />
                <span>{label}</span>
            </div>
            <input 
                type="range" 
                min="1" 
                max="100" 
                value={currentSize} 
                onChange={handleSizeChange}
                style={{ width: '100px', cursor: 'pointer' }}
            />
            <span style={{ minWidth: '30px', textAlign: 'right' }}>{currentSize}px</span>
        </div>
    );
};
