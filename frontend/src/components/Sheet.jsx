import { useCallback, useEffect, useRef } from 'react';
import { createSpring, prefersReducedMotion, project, rubberband } from '../motion/spring';

const isPhone = () => window.matchMedia('(max-width: 700px)').matches;

/**
 * Feuille de verre. Sur ordinateur, elle se matérialise depuis le bouton qui l'a ouverte.
 * Sur téléphone, elle monte du bas et se referme en la glissant, à tout moment.
 */
function Sheet({ open, onClose, labelledBy, title, children }) {
    const dialogRef = useRef(null);
    const springRef = useRef(null);
    const dragRef = useRef(null);

    const spring = useCallback(() => {
        if (!springRef.current) {
            springRef.current = createSpring({
                value: 0,
                onUpdate: (p) => {
                    const dialog = dialogRef.current;
                    if (!dialog) return;
                    dialog.style.setProperty('--p', Math.max(0, p).toFixed(4));
                    dialog.style.setProperty('--shift', (1 - p).toFixed(4));
                },
            });
        }
        return springRef.current;
    }, []);

    const closeDialog = useCallback(() => dialogRef.current?.open && dialogRef.current.close(), []);

    useEffect(() => {
        const dialog = dialogRef.current;
        const immediate = prefersReducedMotion();
        if (open) {
            if (!dialog.open) {
                const trigger = document.activeElement?.getBoundingClientRect();
                dialog.showModal();
                const panel = dialog.getBoundingClientRect();
                if (trigger?.width) {
                    dialog.style.setProperty('--ox', `${trigger.left + trigger.width / 2 - panel.left}px`);
                    dialog.style.setProperty('--oy', `${trigger.top + trigger.height / 2 - panel.top}px`);
                }
                dialog.querySelector('[data-autofocus]')?.focus();
            }
            spring().to(1, { immediate });
        } else if (dialog.open) {
            spring().to(0, { immediate, rest: closeDialog });
        }
    }, [open, spring, closeDialog]);

    useEffect(() => () => springRef.current?.stop(), []);

    const onPointerDown = (e) => {
        if (!isPhone() || e.button !== 0 || e.target.closest('button')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const height = dialogRef.current.offsetHeight;
        // Le décalage de départ tient compte d'une animation en cours
        dragRef.current = {
            startY: e.clientY, base: (1 - spring().value) * height, height, active: false,
            history: [{ y: e.clientY, t: e.timeStamp }],
        };
    };

    const onPointerMove = (e) => {
        const drag = dragRef.current;
        if (!drag) return;
        const moved = e.clientY - drag.startY;
        if (!drag.active && Math.abs(moved) < 10) return;
        drag.active = true;
        drag.history.push({ y: e.clientY, t: e.timeStamp });
        if (drag.history.length > 6) drag.history.shift();
        const offset = drag.base + moved;
        const y = offset < 0 ? rubberband(offset, drag.height) : offset;
        spring().follow(1 - y / drag.height);
    };

    const onPointerUp = () => {
        const drag = dragRef.current;
        dragRef.current = null;
        if (!drag?.active) return;
        const first = drag.history[0];
        const lastPoint = drag.history[drag.history.length - 1];
        const elapsed = Math.max(1, lastPoint.t - first.t);
        const velocity = ((lastPoint.y - first.y) / elapsed) * 1000;
        const y = (1 - spring().value) * drag.height;
        const closing = y + project(velocity) > drag.height / 2;
        spring().to(closing ? 0 : 1, {
            velocity: -velocity / drag.height,
            damping: 0.8,
            response: 0.3,
            immediate: prefersReducedMotion(),
            rest: closing ? closeDialog : null,
        });
        if (closing) onClose();
    };

    return (
        <dialog
            ref={dialogRef}
            className="sheet"
            aria-labelledby={labelledBy}
            onCancel={(e) => { e.preventDefault(); onClose(); }}
            onClick={(e) => e.target === dialogRef.current && onClose()}
        >
            <div className="sheet-panel glass glass-thick">
                <div
                    className="sheet-head"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                >
                    <span className="sheet-grip" aria-hidden="true" />
                    <h2 id={labelledBy}>{title}</h2>
                    <button type="button" className="sheet-close" onClick={onClose} aria-label="Fermer">
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}

export default Sheet;
