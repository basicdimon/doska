import React from 'react';
import { useBoardStore } from '../../store/useBoardStore';
import { 
    Group, Ungroup, 
    AlignLeft, AlignCenter, AlignRight, 
    AlignStartVertical, AlignCenterVertical, AlignEndVertical,
    AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal,
    Bold, Italic, Underline
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { TextElement } from '../../model/types';

export const SelectionControls = () => {
    const { selectedIds, elements, updateElement, alignSelected, 
        currentFontSize, setCurrentFontSize, currentFontFamily, setCurrentFontFamily, 
        currentFontStyle, setCurrentFontStyle, currentTextDecoration, setCurrentTextDecoration } = useBoardStore();

    // Logic to determine state
    const selectedElements = elements.filter(e => selectedIds.includes(e.id));
    
    // Check if we have anything to work with
    if (selectedElements.length === 0) return null;

    // Check if all selected are in the SAME group
    const firstGroupId = selectedElements[0]?.groupId;
    const allSameGroup = firstGroupId && selectedElements.every(e => e.groupId === firstGroupId);
    
    const canGroup = selectedElements.length > 1 && !allSameGroup;
    const canUngroup = selectedElements.every(e => e.groupId); 
    const canAlign = selectedElements.length > 1;
    
    const textElements = selectedElements.filter(e => e.type === 'text') as TextElement[];
    const hasText = textElements.length > 0;

    const handleGroup = () => {
        const newGroupId = uuidv4();
        selectedIds.forEach(id => {
            updateElement(id, { groupId: newGroupId } as any);
        });
    };

    const handleUngroup = () => {
        selectedIds.forEach(id => {
            updateElement(id, { groupId: undefined } as any);
        });
    };

    const handleAlign = (align: 'left' | 'center' | 'right') => {
        textElements.forEach(el => {
            updateElement(el.id, { align } as any);
        });
    };

    const handleFontSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const size = parseInt(e.target.value);
        if (isNaN(size) || size <= 0) return;
        setCurrentFontSize(size);
        textElements.forEach(el => updateElement(el.id, { fontSize: size } as any));
    };

    const handleFontFamilyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const family = e.target.value;
        setCurrentFontFamily(family);
        textElements.forEach(el => updateElement(el.id, { fontFamily: family } as any));
    };

    const toggleBold = () => {
        let newStyle = currentFontStyle;
        if (newStyle.includes('bold')) newStyle = newStyle.replace('bold', '').trim();
        else newStyle = `${newStyle} bold`.trim();
        if (newStyle === '') newStyle = 'normal';
        setCurrentFontStyle(newStyle);
        textElements.forEach(el => {
            const existing = (el as any).fontStyle || 'normal';
            let style = existing.includes('bold') ? existing.replace('bold', '').trim() : `${existing} bold`.trim();
            if (style === '') style = 'normal';
            updateElement(el.id, { fontStyle: style } as any);
        });
    };

    const toggleItalic = () => {
        let newStyle = currentFontStyle;
        if (newStyle.includes('italic')) newStyle = newStyle.replace('italic', '').trim();
        else newStyle = `${newStyle} italic`.trim();
        if (newStyle === '') newStyle = 'normal';
        setCurrentFontStyle(newStyle);
        textElements.forEach(el => {
            const existing = (el as any).fontStyle || 'normal';
            let style = existing.includes('italic') ? existing.replace('italic', '').trim() : `${existing} italic`.trim();
            if (style === '') style = 'normal';
            updateElement(el.id, { fontStyle: style } as any);
        });
    };

    const toggleUnderline = () => {
        let newDec = currentTextDecoration;
        if (newDec.includes('underline')) newDec = newDec.replace('underline', '').trim();
        else newDec = `${newDec} underline`.trim();
        if (newDec === '') newDec = 'none';
        setCurrentTextDecoration(newDec);
        textElements.forEach(el => {
            const existing = (el as any).textDecoration || 'none';
            let dec = existing.includes('underline') ? existing.replace('underline', '').trim() : `${existing} underline`.trim();
            if (dec === '') dec = 'none';
            updateElement(el.id, { textDecoration: dec } as any);
        });
    };

    if (!canGroup && !canUngroup && !hasText && !canAlign) return null;

    const btnStyle: React.CSSProperties = {
        padding: '8px 12px',
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        color: '#4b5563',
        gap: '8px',
        fontSize: '14px',
        fontWeight: 500
    };

    const iconBtnStyle: React.CSSProperties = {
        padding: '8px',
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        color: '#4b5563'
    };

    return (
        <div style={{
            position: 'absolute',
            bottom: '80px', 
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'white',
            padding: '4px',
            borderRadius: '8px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
            display: 'flex',
            gap: '4px',
            zIndex: 100
        }}>
            {canGroup && (
                <button 
                    onClick={handleGroup} 
                    style={btnStyle}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    title="Group Selection"
                >
                    <Group size={18} /> Group
                </button>
            )}
            {canUngroup && (
                <>
                    {canGroup && <div style={{ width: '1px', backgroundColor: '#e5e7eb', margin: '4px 0' }} />}
                    <button 
                        onClick={handleUngroup} 
                        style={btnStyle}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        title="Ungroup Selection"
                    >
                        <Ungroup size={18} /> Ungroup
                    </button>
                </>
            )}

            {canAlign && (
                <>
                    <div style={{ width: '1px', height: '24px', backgroundColor: '#e5e7eb', margin: '0 4px' }} />
                    
                    {/* Vertical Alignment - Align Top/Middle/Bottom (Relative to Horizontal Axis) */}
                    <button onClick={() => alignSelected('top')} style={iconBtnStyle} title="Align Top">
                        <AlignStartHorizontal size={18} />
                    </button>
                    <button onClick={() => alignSelected('middle')} style={iconBtnStyle} title="Align Middle">
                        <AlignCenterHorizontal size={18} />
                    </button>
                    <button onClick={() => alignSelected('bottom')} style={iconBtnStyle} title="Align Bottom">
                        <AlignEndHorizontal size={18} />
                    </button>

                    <div style={{ width: '1px', height: '24px', backgroundColor: '#e5e7eb', margin: '0 4px' }} />

                     {/* Horizontal Alignment - Align Left/Center/Right (Relative to Vertical Axis) */}
                    <button onClick={() => alignSelected('left')} style={iconBtnStyle} title="Align Left">
                        <AlignStartVertical size={18} />
                    </button>
                    <button onClick={() => alignSelected('center')} style={iconBtnStyle} title="Align Center">
                        <AlignCenterVertical size={18} />
                    </button>
                    <button onClick={() => alignSelected('right')} style={iconBtnStyle} title="Align Right">
                        <AlignEndVertical size={18} />
                    </button>
                </>
            )}
            {hasText && (
                <>
                    <div style={{ width: '1px', height: '24px', backgroundColor: '#e5e7eb', margin: '0 4px' }} />
                    <button onClick={() => handleAlign('left')} style={iconBtnStyle} title="Align Text Left">
                        <AlignLeft size={18} />
                    </button>
                    <button 
                        onClick={() => handleAlign('center')} 
                        style={iconBtnStyle}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        title="Align Center"
                    >
                        <AlignCenter size={18} />
                    </button>
                    <button 
                        onClick={() => handleAlign('right')} 
                        style={iconBtnStyle}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        title="Align Right"
                    >
                        <AlignRight size={18} />
                    </button>
                    
                    <div style={{ width: '1px', height: '24px', backgroundColor: '#e5e7eb', margin: '0 4px' }} />
                    
                    <select 
                        value={currentFontFamily} 
                        onChange={handleFontFamilyChange}
                        style={{
                            padding: '0 6px',
                            borderRadius: '4px',
                            border: '1px solid #e5e7eb',
                            fontSize: '13px',
                            height: '28px',
                            cursor: 'pointer'
                        }}
                        title="Font Family"
                    >
                        <option value="Arial">Arial</option>
                        <option value="Times New Roman">Times New Roman</option>
                        <option value="Courier New">Courier New</option>
                        <option value="Verdana">Verdana</option>
                        <option value="Georgia">Georgia</option>
                    </select>

                    <input 
                        type="number" 
                        value={currentFontSize} 
                        onChange={handleFontSizeChange}
                        style={{
                            width: '50px',
                            padding: '0 6px',
                            borderRadius: '4px',
                            border: '1px solid #e5e7eb',
                            fontSize: '13px',
                            height: '26px',
                            marginLeft: '4px'
                        }}
                        min="8"
                        max="100"
                        title="Font Size"
                    />

                    <button 
                        onClick={toggleBold}
                        style={{ ...iconBtnStyle, padding: '6px', backgroundColor: currentFontStyle.includes('bold') ? '#e0e7ff' : 'transparent', color: currentFontStyle.includes('bold') ? '#4f46e5' : '#4b5563' }}
                        title="Bold"
                    >
                        <Bold size={16} />
                    </button>
                    <button 
                        onClick={toggleItalic}
                        style={{ ...iconBtnStyle, padding: '6px', backgroundColor: currentFontStyle.includes('italic') ? '#e0e7ff' : 'transparent', color: currentFontStyle.includes('italic') ? '#4f46e5' : '#4b5563' }}
                        title="Italic"
                    >
                        <Italic size={16} />
                    </button>
                    <button 
                        onClick={toggleUnderline}
                        style={{ ...iconBtnStyle, padding: '6px', backgroundColor: currentTextDecoration.includes('underline') ? '#e0e7ff' : 'transparent', color: currentTextDecoration.includes('underline') ? '#4f46e5' : '#4b5563' }}
                        title="Underline"
                    >
                        <Underline size={16} />
                    </button>
                </>
            )}
        </div>
    );
};
