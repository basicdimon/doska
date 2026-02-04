import { ShapeElement } from '../model/types';

export interface Port {
    id: string; // 'top', 'right', 'bottom', 'left'
    x: number;
    y: number;
}

export const getPorts = (element: ShapeElement): Port[] => {
    const { x, y, width, height, rotation = 0 } = element;
    
    // Relative positions (0..1)
    let relativePorts = [
        { id: 'top', x: 0.5, y: 0 },
        { id: 'right', x: 1, y: 0.5 },
        { id: 'bottom', x: 0.5, y: 1 },
        { id: 'left', x: 0, y: 0.5 }
    ];

    if (element.type === 'diamond') {
        relativePorts = [
            { id: 'd-top', x: 0.5, y: 0 },
            { id: 'd-right', x: 1, y: 0.5 },
            { id: 'd-bottom', x: 0.5, y: 1 },
            { id: 'd-left', x: 0, y: 0.5 }
        ];
    }
    
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    
    return relativePorts.map(p => {
        const localX = p.x * width;
        const localY = p.y * height;
        
        // Konva rotation without offset is around (x,y)
        return {
            id: p.id,
            x: x + localX * cos - localY * sin,
            y: y + localX * sin + localY * cos
        };
    });
};

// Helper to transform point to local space of an element
const toLocalSpace = (px: number, py: number, element: ShapeElement) => {
    const { x, y, rotation = 0 } = element;
    const rad = (-rotation * Math.PI) / 180; // Inverse rotation
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    
    const dx = px - x;
    const dy = py - y;
    
    return {
        x: dx * cos - dy * sin,
        y: dx * sin + dy * cos
    };
};

// Helper to transform local point to world space
export const toWorldSpace = (lx: number, ly: number, element: ShapeElement) => {
    const { x, y, rotation = 0 } = element;
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    
    return {
        x: x + lx * cos - ly * sin,
        y: y + lx * sin + ly * cos
    };
};

export const getNearestPort = (x: number, y: number, elements: ShapeElement[]): { elementId: string, portId?: string, anchor?: {x: number, y: number}, x: number, y: number, distance: number } | null => {
    let nearest: { elementId: string, portId?: string, anchor?: {x: number, y: number}, x: number, y: number, distance: number } | null = null;
    const SNAP_RADIUS = 40; 
    const MAGNET_RADIUS = 20; // Strong snap radius for discrete ports

    elements.forEach(el => {
        // 1. Check discrete ports first (priority for perfect centers)
        const ports = getPorts(el);
        let bestPortDist = Infinity;
        let bestPort: Port | null = null;
        
        ports.forEach(port => {
            const dx = port.x - x;
            const dy = port.y - y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < bestPortDist) {
                bestPortDist = dist;
                bestPort = port;
            }
        });

        // 1.5 Check corners (magnetic but returned as anchors)
        // Only for shapes where bounding box corners are visual corners
        let bestCornerDist = Infinity;
        let bestCorner: { x: number, y: number, anchor: { x: number, y: number } } | null = null;

        if (['rect', 'image', 'text'].includes(el.type)) {
            const corners = [
                { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }
            ];

            corners.forEach(c => {
                const world = toWorldSpace(c.x * el.width, c.y * el.height, el);
                const dx = world.x - x;
                const dy = world.y - y;
                const dist = Math.sqrt(dx*dx + dy*dy);

                if (dist < bestCornerDist) {
                    bestCornerDist = dist;
                    bestCorner = { ...world, anchor: c };
                }
            });
        }

        // 2. Continuous boundary
        const local = toLocalSpace(x, y, el);
        let closestLocal = { x: 0, y: 0 };
        let anchor = { x: 0, y: 0 };
        
        // Shape-specific boundary logic
        if (el.type === 'ellipse' || el.type === 'cylinder') {
            // Radial projection for ellipse
            const cx = el.width / 2;
            const cy = el.height / 2;
            const dx = local.x - cx;
            const dy = local.y - cy;
            const angle = Math.atan2(dy, dx);
            
            closestLocal.x = cx + (el.width / 2) * Math.cos(angle);
            closestLocal.y = cy + (el.height / 2) * Math.sin(angle);
            
            anchor.x = closestLocal.x / el.width;
            anchor.y = closestLocal.y / el.height;
        } else if (el.type === 'diamond') {
             // 4 segments: (w/2,0)-(w,h/2), (w,h/2)-(w/2,h), (w/2,h)-(0,h/2), (0,h/2)-(w/2,0)
             const pts = [
                 {x: el.width/2, y: 0},
                 {x: el.width, y: el.height/2},
                 {x: el.width/2, y: el.height},
                 {x: 0, y: el.height/2}
             ];
             let minDist = Infinity;
             
             for (let i = 0; i < 4; i++) {
                 const p1 = pts[i];
                 const p2 = pts[(i + 1) % 4];
                 const proj = projectToSegment(local, p1, p2);
                 const d = dist(local, proj);
                 if (d < minDist) {
                     minDist = d;
                     closestLocal = proj;
                 }
             }
             anchor.x = closestLocal.x / el.width;
             anchor.y = closestLocal.y / el.height;
        } else {
            // Default Rect logic (also for image, text, etc)
            const w = el.width;
            const h = el.height;
            
            // Distances to 4 edges
            const dl = Math.abs(local.x); // Left
            const dr = Math.abs(local.x - w); // Right
            const dt = Math.abs(local.y); // Top
            const db = Math.abs(local.y - h); // Bottom
            
            const min = Math.min(dl, dr, dt, db);
            
            if (min === dt) { closestLocal = { x: local.x, y: 0 }; }
            else if (min === db) { closestLocal = { x: local.x, y: h }; }
            else if (min === dl) { closestLocal = { x: 0, y: local.y }; }
            else { closestLocal = { x: w, y: local.y }; }
            
            // Clamp within segments
            closestLocal.x = Math.max(0, Math.min(w, closestLocal.x));
            closestLocal.y = Math.max(0, Math.min(h, closestLocal.y));
            
            anchor.x = closestLocal.x / w;
            anchor.y = closestLocal.y / h;
        }

        const worldPos = toWorldSpace(closestLocal.x, closestLocal.y, el);
        const distToCursor = Math.sqrt(Math.pow(worldPos.x - x, 2) + Math.pow(worldPos.y - y, 2));

        // Decision: Port vs Corner vs Continuous
        
        type SnapCandidate = {
            elementId: string;
            portId?: string;
            anchor?: {x: number, y: number};
            x: number;
            y: number;
            distance: number;
        };
        
        let candidate: SnapCandidate | null = null;
        let score = Infinity;

        // Check Port
        if (bestPort && bestPortDist < MAGNET_RADIUS) {
            candidate = {
                elementId: el.id,
                portId: (bestPort as Port).id,
                x: (bestPort as Port).x,
                y: (bestPort as Port).y,
                distance: bestPortDist
            };
            score = bestPortDist - 1000; 
        } 
        
        // Check Corner (if better than port)
        if (bestCorner && bestCornerDist < MAGNET_RADIUS) {
            const cornerScore = bestCornerDist - 1000;
            if (cornerScore < score) {
                 candidate = {
                    elementId: el.id,
                    anchor: (bestCorner as any).anchor, // No portId for corners
                    x: (bestCorner as any).x,
                    y: (bestCorner as any).y,
                    distance: bestCornerDist
                };
                score = cornerScore;
            }
        }

        // Check Continuous
        if (distToCursor < SNAP_RADIUS && distToCursor < score) {
            candidate = {
                elementId: el.id,
                x: worldPos.x,
                y: worldPos.y,
                distance: distToCursor,
                anchor: anchor
            };
            score = distToCursor;
        }

        // Compare with global nearest
        if (candidate) {
            const isMagnetic = score < 0;
            const currentNearestIsMagnetic = nearest && (nearest as any).isMagnetic;

            if (!nearest) {
                nearest = { ...candidate, isMagnetic } as any;
            } else {
                if (isMagnetic && !currentNearestIsMagnetic) {
                    nearest = { ...candidate, isMagnetic } as any;
                } else if (isMagnetic && currentNearestIsMagnetic) {
                    if (candidate.distance < nearest.distance) {
                        nearest = { ...candidate, isMagnetic } as any;
                    }
                } else if (!isMagnetic && !currentNearestIsMagnetic) {
                    if (candidate.distance < nearest.distance) {
                        nearest = { ...candidate, isMagnetic } as any;
                    }
                }
            }
        }
    });

    return nearest;
};

// Helpers
const dist = (p1: {x:number, y:number}, p2: {x:number, y:number}) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
}

const projectToSegment = (p: {x:number, y:number}, a: {x:number, y:number}, b: {x:number, y:number}) => {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const apx = p.x - a.x;
    const apy = p.y - a.y;
    
    const len2 = abx*abx + aby*aby;
    if (len2 === 0) return a;
    
    const t = Math.max(0, Math.min(1, (apx*abx + apy*aby) / len2));
    return {
        x: a.x + t * abx,
        y: a.y + t * aby
    };
}

export const getConnectorPath = (
    p1: { x: number, y: number, id?: string, anchor?: {x: number, y: number} },
    p2: { x: number, y: number, id?: string, anchor?: {x: number, y: number} },
    routeOffset?: number
): number[] => {
    const MARGIN = 20;

    const getDirection = (p: { id?: string, anchor?: {x: number, y: number}, x: number, y: number }, other: { x: number, y: number }) => {
        if (p.id) {
            if (p.id.startsWith('d-')) {
                // Smart direction for diamond vertices
                if (p.id === 'd-top') {
                    // Prefer Vertical (Up) only if target is above
                    return other.y < p.y ? 'vertical' : 'horizontal';
                }
                if (p.id === 'd-bottom') {
                    // Prefer Vertical (Down) only if target is below
                    return other.y > p.y ? 'vertical' : 'horizontal';
                }
                if (p.id === 'd-left') {
                    // Prefer Horizontal (Left) only if target is left
                    return other.x < p.x ? 'horizontal' : 'vertical';
                }
                if (p.id === 'd-right') {
                    // Prefer Horizontal (Right) only if target is right
                    return other.x > p.x ? 'horizontal' : 'vertical';
                }
            }

            if (p.id === 'top' || p.id === 'bottom') return 'vertical';
            if (p.id === 'left' || p.id === 'right') return 'horizontal';
        }
        if (p.anchor) {
            const dl = p.anchor.x;
            const dr = 1 - p.anchor.x;
            const dt = p.anchor.y;
            const db = 1 - p.anchor.y;
            const min = Math.min(dl, dr, dt, db);
            if (min === dl || min === dr) return 'horizontal';
            return 'vertical';
        }
        return 'vertical'; 
    };

    const dir1 = getDirection(p1, p2);
    const dir2 = getDirection(p2, p1);

    const getOffsetPoint = (p: { x: number, y: number, id?: string, anchor?: {x: number, y: number} }, dir: 'vertical' | 'horizontal', other: { x: number, y: number }) => {
        if (p.id && p.id.startsWith('d-')) {
            if (dir === 'vertical') {
                // Vertical exit
                if (p.id === 'd-top') return { x: p.x, y: p.y - MARGIN };
                if (p.id === 'd-bottom') return { x: p.x, y: p.y + MARGIN };
                // For left/right vertices going vertical:
                // Go Up or Down depending on target
                return { x: p.x, y: other.y < p.y ? p.y - MARGIN : p.y + MARGIN };
            } else {
                // Horizontal exit
                if (p.id === 'd-left') return { x: p.x - MARGIN, y: p.y };
                if (p.id === 'd-right') return { x: p.x + MARGIN, y: p.y };
                // For top/bottom vertices going horizontal:
                // Go Left or Right depending on target
                return { x: other.x < p.x ? p.x - MARGIN : p.x + MARGIN, y: p.y };
            }
        }

        if (p.id) {
            switch (p.id) {
                case 'top': return { x: p.x, y: p.y - MARGIN };
                case 'bottom': return { x: p.x, y: p.y + MARGIN };
                case 'left': return { x: p.x - MARGIN, y: p.y };
                case 'right': return { x: p.x + MARGIN, y: p.y };
            }
        }
        if (p.anchor) {
            if (dir === 'horizontal') {
                return { x: p.anchor.x < 0.5 ? p.x - MARGIN : p.x + MARGIN, y: p.y };
            } else {
                return { x: p.x, y: p.anchor.y < 0.5 ? p.y - MARGIN : p.y + MARGIN };
            }
        }
        return { x: p.x, y: p.y };
    };

    const p1Out = getOffsetPoint(p1, dir1, p2);
    const p2Out = getOffsetPoint(p2, dir2, p1);

    const points = [p1.x, p1.y, p1Out.x, p1Out.y];

    // Connect p1Out to p2Out
    if (dir1 === dir2) {
        let useZShape = true; 

        if (dir1 === 'horizontal') {
            if (p1.id && p2.id && p1.id === p2.id) useZShape = false;
            // For anchors, check if they are on same side
            else if (p1.anchor && p2.anchor) {
                const sameSide = (p1.anchor.x < 0.5 && p2.anchor.x < 0.5) || (p1.anchor.x > 0.5 && p2.anchor.x > 0.5);
                if (sameSide) useZShape = false;
            }
            
            if (useZShape) {
                const isRight1 = p1Out.x > p1.x;
                const isLeft1 = p1Out.x < p1.x;
                
                if (isRight1 && p2Out.x < p1Out.x) useZShape = false;
                else if (isLeft1 && p2Out.x > p1Out.x) useZShape = false;
            }

            if (useZShape) {
                const midX = routeOffset !== undefined ? routeOffset : (p1Out.x + p2Out.x) / 2;
                points.push(midX, p1Out.y, midX, p2Out.y);
            } else {
                const midY = routeOffset !== undefined ? routeOffset : (p1Out.y + p2Out.y) / 2;
                points.push(p1Out.x, midY, p2Out.x, midY);
            }
        } else {
            if (p1.id && p2.id && p1.id === p2.id) useZShape = false;
            else if (p1.anchor && p2.anchor) {
                 const sameSide = (p1.anchor.y < 0.5 && p2.anchor.y < 0.5) || (p1.anchor.y > 0.5 && p2.anchor.y > 0.5);
                 if (sameSide) useZShape = false;
            }

            if (useZShape) {
                const isBottom1 = p1Out.y > p1.y;
                const isTop1 = p1Out.y < p1.y;

                if (isBottom1 && p2Out.y < p1Out.y) useZShape = false;
                else if (isTop1 && p2Out.y > p1Out.y) useZShape = false;
            }

            if (useZShape) {
                const midY = routeOffset !== undefined ? routeOffset : (p1Out.y + p2Out.y) / 2;
                points.push(p1Out.x, midY, p2Out.x, midY);
            } else {
                const midX = routeOffset !== undefined ? routeOffset : (p1Out.x + p2Out.x) / 2;
                points.push(midX, p1Out.y, midX, p2Out.y);
            }
        }
    } else {
        let useCorner1 = true;
        
        if (dir1 === 'horizontal') {
            const isRight1 = p1Out.x > p1.x;
            const isLeft1 = p1Out.x < p1.x;
            
            if (isRight1 && p2Out.x < p1Out.x) useCorner1 = false;
            else if (isLeft1 && p2Out.x > p1Out.x) useCorner1 = false;
        } else {
            let preferCorner2 = true;
            const isBottom1 = p1Out.y > p1.y;
            const isTop1 = p1Out.y < p1.y;
            
            if (isBottom1 && p2Out.y < p1Out.y) preferCorner2 = false;
            else if (isTop1 && p2Out.y > p1Out.y) preferCorner2 = false;
            
            if (preferCorner2) useCorner1 = false;
        }
        
        if (useCorner1) {
             points.push(p2Out.x, p1Out.y);
        } else {
             points.push(p1Out.x, p2Out.y);
        }
    }

    points.push(p2Out.x, p2Out.y, p2.x, p2.y);
    return points;
};