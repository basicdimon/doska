import React from 'react';
import { useBoardStore } from '../../store/useBoardStore';
import { ToolType } from '../../tools/toolTypes';
import { 
  Hand, 
  MousePointer2, 
  Pencil, 
  Square, 
  Type, 
  Circle, 
  ArrowRight, 
  Diamond, 
  Cloud, 
  Database, // for Cylinder
  Slash // for Parallelogram
} from 'lucide-react';

export const Toolbar = () => {
  const { currentTool, setTool } = useBoardStore();

  const tools: { id: ToolType; icon: React.ReactNode; label: string }[] = [
    { id: 'select', icon: <MousePointer2 size={20} />, label: 'Select' },
    { id: 'hand', icon: <Hand size={20} />, label: 'Pan' },
    { id: 'pen', icon: <Pencil size={20} />, label: 'Pen' },
    { id: 'text', icon: <Type size={20} />, label: 'Text' },
    { id: 'rect', icon: <Square size={20} />, label: 'Rect' },
    { id: 'ellipse', icon: <Circle size={20} />, label: 'Ellipse' },
    { id: 'diamond', icon: <Diamond size={20} />, label: 'Diamond' },
    { id: 'parallelogram', icon: <Slash size={20} style={{ transform: 'rotate(-45deg)' }} />, label: 'Parallelogram' },
    { id: 'cylinder', icon: <Database size={20} />, label: 'Cylinder' },
    { id: 'cloud', icon: <Cloud size={20} />, label: 'Cloud' },
    { id: 'arrow', icon: <ArrowRight size={20} />, label: 'Arrow' },
  ];

  return (
    <div style={{
      position: 'absolute',
      left: 10,
      top: '50%',
      transform: 'translateY(-50%)',
      backgroundColor: 'white',
      padding: '8px',
      borderRadius: '8px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      zIndex: 10
    }}>
      {tools.map((tool) => (
        <button
          key={tool.id}
          onClick={() => setTool(tool.id)}
          title={tool.label}
          style={{
            padding: '8px',
            borderRadius: '4px',
            border: 'none',
            background: currentTool === tool.id ? '#e0e7ff' : 'transparent',
            color: currentTool === tool.id ? '#4f46e5' : '#4b5563',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
};
