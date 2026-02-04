import React, { useContext } from 'react';
import { BoardContext } from '../../context/BoardContext';
import { useBoardStore } from '../../store/useBoardStore';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import { FileDown, FileUp, FilePlus, Save, Image as ImageIcon, FileText } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export const MenuBar = () => {
  const stageRef = useContext(BoardContext);
  const { elements, viewport, meta, loadBoard, resetBoard, addElement, currentColor, setCurrentColor, selectedIds, updateElement } = useBoardStore();

  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentColor(e.target.value);
    // Also update selected elements if any
    if (selectedIds.length > 0) {
        selectedIds.forEach(id => {
            const el = elements.find(e => e.id === id);
            if (el) {
                if (el.type === 'connector' || el.type === 'line' || el.type === 'arrow' || el.type === 'freehand') {
                    const element = el as any;
                    updateElement(id, { stroke: { ...element.stroke, color: e.target.value } } as any);
                } else if ('style' in el) {
                    const element = el as any;
                    updateElement(id, { style: { ...element.style, stroke: { ...element.style.stroke, color: e.target.value } } } as any);
                } else if (el.type === 'text') {
                    updateElement(id, { fill: e.target.value } as any);
                }
            }
        });
    }
  };

  const toggleConnectorArrow = (type: 'start' | 'end') => {
      selectedIds.forEach(id => {
          const el = elements.find(e => e.id === id);
          if (el && (el.type === 'connector' || el.type === 'arrow')) {
              const element = el as any; 
              const currentMarkers = element.markers || { start: false, end: true };
              const newMarkers = { ...currentMarkers, [type]: !currentMarkers[type] };
              updateElement(id, { markers: newMarkers } as any);
          }
      });
  };

  const selectedConnector = selectedIds.length === 1 && (() => {
      const el = elements.find(e => e.id === selectedIds[0]);
      return el?.type === 'connector' || el?.type === 'arrow';
  })();


  const handleNew = () => {
    if (confirm('Create new board? Unsaved changes will be lost.')) {
        resetBoard();
    }
  };

  const handleExportJson = () => {
    const data = useBoardStore.getState();
    const exportData = {
        schemaVersion: 1,
        meta: data.meta,
        viewport: data.viewport,
        page: data.page,
        elements: data.elements
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {type: "application/json"});
    saveAs(blob, `${meta.title || 'board'}.json`);
  };

  const handleExportPng = () => {
    if (stageRef?.current) {
        const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
        saveAs(uri, `${meta.title || 'board'}.png`);
    }
  };

  const handleExportPdf = () => {
    if (stageRef?.current) {
        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'px',
            format: [stageRef.current.width(), stageRef.current.height()] 
        });
        
        const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
        pdf.addImage(uri, 'PNG', 0, 0, stageRef.current.width(), stageRef.current.height());
        pdf.save(`${meta.title || 'board'}.pdf`);
    }
  };

  const handleOpen = async () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = (e: any) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
              try {
                  const json = JSON.parse(ev.target?.result as string);
                  if (json.schemaVersion === 1) {
                      loadBoard(json);
                  } else {
                      alert('Unknown schema version');
                  }
              } catch (err) {
                  alert('Error parsing file');
              }
          };
          reader.readAsText(file);
      };
      input.click();
  };

  const handleImportImage = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: any) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
              const src = ev.target?.result as string;
              const img = new Image();
              img.src = src;
              img.onload = () => {
                  let w = img.width;
                  let h = img.height;
                  const max = 500;
                  if (w > max || h > max) {
                      const ratio = w / h;
                      if (w > h) { w = max; h = max / ratio; }
                      else { h = max; w = max * ratio; }
                  }
                  
                  addElement({
                      id: uuidv4(),
                      type: 'image',
                      x: -viewport.x + 100,
                      y: -viewport.y + 100,
                      width: w,
                      height: h,
                      rotation: 0,
                      src: src,
                      style: {
                          stroke: { color: 'transparent', width: 0 },
                          fill: { color: 'transparent' }
                      },
                      zIndex: elements.length + 1
                  });
              }
          };
          reader.readAsDataURL(file);
      };
      input.click();
  };

  const btnStyle: React.CSSProperties = {
      background: 'transparent',
      border: 'none',
      padding: '8px 12px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '14px',
      color: '#333'
  };

  return (
    <div style={{ 
        height: '40px', 
        borderBottom: '1px solid #e5e7eb', 
        display: 'flex', 
        alignItems: 'center', 
        padding: '0 16px',
        background: '#fff',
        zIndex: 10
    }}>
      <div style={{ fontWeight: 'bold', marginRight: '20px' }}>Doska</div>
      
      <button style={btnStyle} onClick={handleNew} title="New Board">
          <FilePlus size={16} /> New
      </button>
      <button style={btnStyle} onClick={handleOpen} title="Open JSON">
          <FileUp size={16} /> Open
      </button>
      <button style={btnStyle} onClick={handleExportJson} title="Save JSON">
          <Save size={16} /> Save
      </button>
      
      <div style={{ width: '1px', height: '20px', background: '#e5e7eb', margin: '0 8px' }} />

      <button style={btnStyle} onClick={handleImportImage} title="Import Image">
          <ImageIcon size={16} /> Image
      </button>

      <div style={{ width: '1px', height: '20px', background: '#e5e7eb', margin: '0 8px' }} />

      <button style={btnStyle} onClick={handleExportPng} title="Export PNG">
          <FileDown size={16} /> PNG
      </button>
      <button style={btnStyle} onClick={handleExportPdf} title="Export PDF">
          <FileText size={16} /> PDF
      </button>

      <div style={{ width: '1px', height: '20px', background: '#e5e7eb', margin: '0 8px' }} />
      
      {selectedConnector && (
          <>
            <button style={btnStyle} onClick={() => toggleConnectorArrow('start')} title="Toggle Start Arrow">
                Start Arrow
            </button>
            <button style={btnStyle} onClick={() => toggleConnectorArrow('end')} title="Toggle End Arrow">
                End Arrow
            </button>
            <div style={{ width: '1px', height: '20px', background: '#e5e7eb', margin: '0 8px' }} />
          </>
      )}

      <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
          <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              cursor: 'pointer', 
              padding: '6px 12px', 
              borderRadius: '6px', 
              border: '1px solid #e5e7eb',
              backgroundColor: '#fff',
              fontSize: '14px',
              fontWeight: 500
          }}>
             <span style={{ 
                 width: 16, 
                 height: 16, 
                 borderRadius: '50%', 
                 backgroundColor: currentColor, 
                 marginRight: 8,
                 border: '1px solid #ddd' 
             }}></span>
             RGB
             <input 
                type="color" 
                value={currentColor} 
                onChange={handleColorChange}
                style={{ 
                    position: 'absolute', 
                    opacity: 0, 
                    left: 0, 
                    top: 0, 
                    width: '100%', 
                    height: '100%',
                    cursor: 'pointer'
                }}
             />
          </label>
      </div>
    </div>
  );
};
