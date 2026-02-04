import { Minus, Plus, Maximize, Lock, Unlock, Ruler, Magnet, AlignCenter, AlignLeft } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';

export const ViewControls = () => {
  const { viewport, setViewport, isCanvasLocked, setIsCanvasLocked, showRulers, setShowRulers, showSnapping, setShowSnapping, snapMode, setSnapMode } = useBoardStore();

  const handleZoomIn = () => {
    setViewport({
      zoom: Math.min(5, viewport.zoom * 1.2),
    });
  };

  const handleZoomOut = () => {
    setViewport({
      zoom: Math.max(0.1, viewport.zoom / 1.2),
    });
  };

  const handleReset = () => {
    setViewport({
      x: 0,
      y: 0,
      zoom: 1,
    });
  };

  const toggleLock = () => {
    setIsCanvasLocked(!isCanvasLocked);
  };

  const toggleRulers = () => {
    setShowRulers(!showRulers);
  };

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      right: '20px',
      display: 'flex',
      gap: '8px',
      padding: '8px',
      backgroundColor: 'white',
      borderRadius: '8px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      zIndex: 100,
      alignItems: 'center'
    }}>
      <button 
        onClick={toggleLock}
        style={{
            padding: '8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
            color: isCanvasLocked ? '#ef4444' : '#666',
        }}
        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        title={isCanvasLocked ? "Unlock Canvas" : "Lock Canvas"}
      >
        {isCanvasLocked ? <Lock size={20} /> : <Unlock size={20} />}
      </button>

      <button 
        onClick={toggleRulers}
        style={{
            padding: '8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
            color: showRulers ? '#4f46e5' : '#666',
        }}
        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        title={showRulers ? "Hide Rulers" : "Show Rulers"}
      >
        <Ruler size={20} />
      </button>

      {showRulers && (
        <>
          <div style={{ width: '1px', height: '24px', backgroundColor: '#e0e0e0', margin: '0 4px' }} />
          
          <button 
            onClick={() => setShowSnapping(!showSnapping)}
            style={{
                padding: '8px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '4px',
                color: showSnapping ? '#4f46e5' : '#666',
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            title={showSnapping ? "Turn Snapping Off" : "Turn Snapping On"}
          >
            <Magnet size={20} />
          </button>

          {showSnapping && (
            <button 
                onClick={() => setSnapMode(snapMode === 'center' ? 'start' : 'center')}
                style={{
                    padding: '8px',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '4px',
                    color: '#666',
                    fontSize: '12px',
                    gap: '4px'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                title={`Snap Mode: ${snapMode === 'center' ? 'Center' : 'Start'}`}
            >
                {snapMode === 'center' ? <AlignCenter size={16} /> : <AlignLeft size={16} />}
                {snapMode === 'center' ? 'Center' : 'Start'}
            </button>
          )}
        </>
      )}

      <div style={{ width: '1px', height: '24px', backgroundColor: '#e0e0e0', margin: '0 4px' }} />

      <button 
        onClick={handleZoomOut}
        style={{
            padding: '8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
        }}
        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        title="Zoom Out"
      >
        <Minus size={20} />
      </button>
      
      <span style={{ minWidth: '40px', textAlign: 'center', fontSize: '14px', fontWeight: 500 }}>
        {Math.round(viewport.zoom * 100)}%
      </span>

      <button 
        onClick={handleZoomIn}
        style={{
            padding: '8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
        }}
        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        title="Zoom In"
      >
        <Plus size={20} />
      </button>

      <div style={{ width: '1px', height: '24px', backgroundColor: '#e0e0e0', margin: '0 4px' }} />

      <button 
        onClick={handleReset}
        style={{
            padding: '8px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '4px',
            color: '#2196f3'
        }}
        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#e3f2fd'}
        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        title="Reset View (Center)"
      >
        <Maximize size={20} />
        <span style={{ marginLeft: '4px', fontSize: '14px' }}>Reset</span>
      </button>
    </div>
  );
};
