import React, { useEffect, useRef, useState } from 'react';

const CustomCursor = () => {
    const cursorRef = useRef(null);
    const [isPointer, setIsPointer] = useState(false);
    const [isVisible, setIsVisible] = useState(false);

    const isVisibleRef = useRef(false);
    const isPointerRef = useRef(false);
    const lastTargetRef = useRef(null);
    const rafIdRef = useRef(null);
    const posRef = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const updateTransform = () => {
            rafIdRef.current = null;
            if (cursorRef.current) {
                const { x, y } = posRef.current;
                cursorRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            }
        };

        const handleMouseMove = (e) => {
            if (!isVisibleRef.current) {
                isVisibleRef.current = true;
                setIsVisible(true);
            }

            posRef.current.x = e.clientX;
            posRef.current.y = e.clientY;
            if (rafIdRef.current === null) {
                rafIdRef.current = requestAnimationFrame(updateTransform);
            }

            // Use e.target directly (cursor overlay has pointer-events: none) instead of elementFromPoint()
            if (e.target !== lastTargetRef.current) {
                lastTargetRef.current = e.target;
                const el = e.target instanceof Element ? e.target : null;
                const isClickable = Boolean(
                    el && (el.closest('a, button, [role="button"], .cursor-pointer'))
                );
                if (isClickable !== isPointerRef.current) {
                    isPointerRef.current = isClickable;
                    setIsPointer(isClickable);
                }
            }
        };

        const handleMouseLeave = () => {
            if (isVisibleRef.current) {
                isVisibleRef.current = false;
                setIsVisible(false);
            }
        };

        const handleMouseEnter = () => {
            if (!isVisibleRef.current) {
                isVisibleRef.current = true;
                setIsVisible(true);
            }
        };

        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        document.addEventListener('mouseleave', handleMouseLeave);
        document.addEventListener('mouseenter', handleMouseEnter);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseleave', handleMouseLeave);
            document.removeEventListener('mouseenter', handleMouseEnter);
            if (rafIdRef.current !== null) {
                cancelAnimationFrame(rafIdRef.current);
            }
        };
    }, []);

    return (
        <div
            ref={cursorRef}
            aria-hidden="true"
            className={`fixed top-0 left-0 pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2 mix-blend-difference transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
        >
            <div
                className={`bg-white rounded-full transition-all duration-300 ease-out ${isPointer ? 'w-6 h-6 opacity-80' : 'w-3 h-3 opacity-100'}`}
            />
        </div>
    );
};

export default CustomCursor;
