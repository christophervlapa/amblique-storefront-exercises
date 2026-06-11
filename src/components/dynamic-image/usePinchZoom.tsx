import { useEffect, useState, useRef, type RefObject } from "react";

// Custom hook for pinch zoom and pan functionality
export const usePinchZoom = (containerRef: RefObject<HTMLDivElement | null>, isMobile: boolean) => {
    const [scale, setScale] = useState(1);
    const [startDistance, setStartDistance] = useState(0);
    const [initialScale, setInitialScale] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const lastTouchRef = useRef({ x: 0, y: 0 });

    const getDistance = (touches: TouchList) => {
        if (touches.length < 2) return 0;
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    };

    useEffect(() => {
        const container = containerRef.current;
        if (!container || !isMobile) return;

        const handleTouchStart = (e: TouchEvent) => {
            console.log('handleTouchStart ', e.touches.length);
            if (e.touches.length === 2) {
                e.preventDefault();
                const dist = getDistance(e.touches);
                setStartDistance(dist);
                setInitialScale(scale);
            } else if (e.touches.length === 1) {
                lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.touches.length === 2 && startDistance > 0) {
                e.preventDefault();
                const currentDistance = getDistance(e.touches);
                const factor = currentDistance / startDistance;
                const newScale = Math.min(Math.max(initialScale * factor, 1), 4);
                setScale(newScale);
            } else if (e.touches.length === 1 && scale > 1) {
                e.preventDefault();
                const touch = e.touches[0];
                const deltaX = touch.clientX - lastTouchRef.current.x;
                const deltaY = touch.clientY - lastTouchRef.current.y;
                
                setPan(prev => ({
                    x: prev.x + deltaX,
                    y: prev.y + deltaY,
                }));
                
                lastTouchRef.current = { x: touch.clientX, y: touch.clientY };
            }
        };

        const handleTouchEnd = (e: TouchEvent) => {
            console.log('handleTouchEnd ', e.touches.length);
            if (e.touches.length < 2) {
                setStartDistance(0);
            }
        };

        const handleDocumentTouchStart = (e: TouchEvent) => {
            if (!container || e.touches.length === 0) return;
            
            const touch = e.touches[0];
            const rect = container.getBoundingClientRect();
            
            const isOutside =
                touch.clientX < rect.left ||
                touch.clientX > rect.right ||
                touch.clientY < rect.top ||
                touch.clientY > rect.bottom;
            
            if (isOutside) {
                setScale(1);
                setPan({ x: 0, y: 0 });
                setStartDistance(0);
            }
        };

        container.addEventListener('touchstart', handleTouchStart, { passive: false });
        container.addEventListener('touchmove', handleTouchMove, { passive: false });
        container.addEventListener('touchend', handleTouchEnd, { passive: false });
        document.addEventListener('touchstart', handleDocumentTouchStart, { passive: true });

        return () => {
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
            document.removeEventListener('touchstart', handleDocumentTouchStart);
        };
    }, [startDistance, initialScale, scale, isMobile, containerRef]);

    return { scale, pan };
};