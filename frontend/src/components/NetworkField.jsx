import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion/spring';

const GAP = 36;
const REACH = 190;
const PUSH = 22;
const PING_SPEED = 620;
const PING_LIFE = 1.3;

/**
 * Fond vivant : une trame de machines. Autour du curseur, elles s'écartent, s'allument et se relient
 * entre elles. Un clic envoie une onde, comme un scan. Rien ne tourne quand rien ne bouge.
 */
function NetworkField({ className = '' }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return undefined;
        const still = prefersReducedMotion();

        let width = 0;
        let height = 0;
        let columns = 0;
        let rows = 0;
        let dots = [];
        let colors = { dot: '#888', accent: '#0071e3' };
        let pointer = null;
        let pings = [];
        let frame = 0;
        let last = 0;
        let visible = true;

        const readColors = () => {
            const styles = getComputedStyle(canvas);
            colors = {
                dot: styles.getPropertyValue('--field-dot').trim() || colors.dot,
                accent: styles.getPropertyValue('--field-accent').trim() || colors.accent,
            };
        };

        const draw = () => {
            context.clearRect(0, 0, width, height);

            context.strokeStyle = colors.accent;
            context.lineWidth = 1;
            for (let i = 0; i < dots.length; i += 1) {
                const a = dots[i];
                if (a.e > 0.08) {
                    const right = (i + 1) % columns ? dots[i + 1] : null;
                    const below = dots[i + columns];
                    const across = right && below ? dots[i + columns + 1] : null;
                    [right, below, (a.row + a.column) % 2 ? across : null].forEach((b) => {
                        if (!b || b.e < 0.08) return;
                        context.globalAlpha = Math.min(a.e, b.e) * 0.55;
                        context.beginPath();
                        context.moveTo(a.x + a.dx, a.y + a.dy);
                        context.lineTo(b.x + b.dx, b.y + b.dy);
                        context.stroke();
                    });
                }
            }

            context.fillStyle = colors.dot;
            context.globalAlpha = 1;
            context.beginPath();
            dots.forEach((d) => {
                if (d.e > 0.04) return;
                context.moveTo(d.x + d.dx + 1.1, d.y + d.dy);
                context.arc(d.x + d.dx, d.y + d.dy, 1.1, 0, Math.PI * 2);
            });
            context.fill();

            context.fillStyle = colors.accent;
            dots.forEach((d) => {
                if (d.e <= 0.04) return;
                context.globalAlpha = 0.3 + Math.min(1, d.e) * 0.7;
                context.beginPath();
                context.arc(d.x + d.dx, d.y + d.dy, 1.1 + Math.min(1, d.e) * 2.6, 0, Math.PI * 2);
                context.fill();
            });
            context.globalAlpha = 1;
        };

        const tick = (now) => {
            const dt = Math.min(Math.max(0, (now - last) / 1000), 0.5);
            // Petits pas : stable même si le navigateur ralentit
            const steps = Math.max(1, Math.ceil(dt * 60));
            const step = dt / steps;
            last = now;
            pings = pings
                .map((ping) => ({ ...ping, age: ping.age + dt }))
                .filter((ping) => ping.age < PING_LIFE);

            let moving = pings.length > 0;
            dots.forEach((d) => {
                let energy = 0;
                let tx = 0;
                let ty = 0;
                if (pointer) {
                    const ox = d.x - pointer.x;
                    const oy = d.y - pointer.y;
                    const distance = Math.hypot(ox, oy);
                    if (distance < REACH) {
                        energy = (1 - distance / REACH) ** 1.5;
                        if (!still && distance > 0.5) {
                            tx = (ox / distance) * energy * PUSH;
                            ty = (oy / distance) * energy * PUSH;
                        }
                    }
                }
                pings.forEach((ping) => {
                    const distance = Math.hypot(d.x - ping.x, d.y - ping.y);
                    const band = 1 - Math.abs(distance - ping.age * PING_SPEED) / 70;
                    if (band > 0) energy = Math.max(energy, band * (1 - ping.age / PING_LIFE));
                });

                // Ressort critique : suit le curseur sans osciller, et garde sa vitesse
                const omega = 14;
                for (let i = 0; i < steps; i += 1) {
                    d.vx += (-omega * omega * (d.dx - tx) - 2 * omega * d.vx) * step;
                    d.vy += (-omega * omega * (d.dy - ty) - 2 * omega * d.vy) * step;
                    d.dx += d.vx * step;
                    d.dy += d.vy * step;
                }
                d.e += (energy - d.e) * Math.min(1, dt * (energy > d.e ? 16 : 5));
                if (Math.abs(d.e - energy) > 0.004 || Math.abs(d.dx - tx) + Math.abs(d.dy - ty) > 0.05
                    || Math.abs(d.vx) + Math.abs(d.vy) > 0.5) moving = true;
            });

            draw();
            frame = moving && visible ? requestAnimationFrame(tick) : 0;
        };

        const wake = () => {
            if (frame || !visible) return;
            last = performance.now();
            frame = requestAnimationFrame(tick);
        };

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            columns = Math.ceil(width / GAP) + 1;
            rows = Math.ceil(height / GAP) + 1;
            const left = (width - (columns - 1) * GAP) / 2;
            dots = Array.from({ length: columns * rows }, (_, i) => {
                const column = i % columns;
                const row = Math.floor(i / columns);
                return { column, row, x: left + column * GAP, y: row * GAP, dx: 0, dy: 0, vx: 0, vy: 0, e: 0 };
            });
            draw();
        };

        const locate = (e) => {
            const box = canvas.getBoundingClientRect();
            return { x: e.clientX - box.left, y: e.clientY - box.top };
        };
        const isNear = ({ x, y }) => x > -REACH && y > -REACH && x < width + REACH && y < height + REACH;
        const onMove = (e) => {
            const point = locate(e);
            const next = isNear(point) ? point : null;
            if (next || pointer) wake();
            pointer = next;
        };
        const onLeave = () => { pointer = null; wake(); };
        const onDown = (e) => {
            const point = locate(e);
            if (still || !isNear(point)) return;
            pings = [...pings.slice(-3), { ...point, age: 0 }];
            wake();
        };
        const onUp = (e) => { if (e.pointerType === 'touch') onLeave(); };

        readColors();
        resize();
        const sizes = new ResizeObserver(resize);
        sizes.observe(canvas);
        const themes = new MutationObserver(() => { readColors(); draw(); });
        themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        const views = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });
        views.observe(canvas);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onDown, { passive: true });
        window.addEventListener('pointerup', onUp, { passive: true });
        window.addEventListener('pointercancel', onLeave, { passive: true });
        document.documentElement.addEventListener('pointerleave', onLeave);
        return () => {
            cancelAnimationFrame(frame);
            sizes.disconnect();
            themes.disconnect();
            views.disconnect();
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onLeave);
            document.documentElement.removeEventListener('pointerleave', onLeave);
        };
    }, []);

    return <canvas ref={canvasRef} className={`net-field ${className}`} aria-hidden="true" />;
}

export default NetworkField;
