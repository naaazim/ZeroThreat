// Ressort à la manière d'Apple : amortissement (1 = sans rebond) et réponse en secondes.
// Il repart toujours de la valeur affichée et garde sa vitesse quand on change de cible,
// donc une animation peut être interrompue ou inversée à tout moment.
export function createSpring({ value = 0, response = 0.35, damping = 1, precision = 0.001, onUpdate }) {
    let x = value;
    let v = 0;
    let target = value;
    let options = { response, damping };
    let onRest = null;
    let frame = 0;
    let last = 0;

    const tick = (now) => {
        // Suit le temps réel même à faible cadence, par petits pas pour rester stable
        const elapsed = Math.min(Math.max(0, (now - last) / 1000), 0.5);
        last = now;
        const omega = (2 * Math.PI) / options.response;
        const steps = Math.max(1, Math.ceil(elapsed / 0.004));
        const dt = elapsed / steps;
        for (let i = 0; i < steps; i += 1) {
            v += (-omega * omega * (x - target) - 2 * options.damping * omega * v) * dt;
            x += v * dt;
        }
        if (Math.abs(x - target) < precision && Math.abs(v) < precision * 10) {
            x = target;
            v = 0;
            frame = 0;
            onUpdate(x);
            const done = onRest;
            onRest = null;
            if (done) done();
            return;
        }
        onUpdate(x);
        frame = requestAnimationFrame(tick);
    };

    return {
        get value() { return x; },
        get target() { return target; },
        to(next, { velocity = v, rest = null, immediate = false, ...rules } = {}) {
            target = next;
            options = { response, damping, ...rules };
            onRest = rest;
            if (immediate) {
                cancelAnimationFrame(frame);
                frame = 0;
                x = next;
                v = 0;
                onUpdate(x);
                if (rest) rest();
                return;
            }
            v = velocity;
            if (!frame) {
                last = performance.now();
                frame = requestAnimationFrame(tick);
            }
        },
        // Suit le doigt : arrête l'animation en cours et prend la valeur telle quelle
        follow(next) {
            cancelAnimationFrame(frame);
            frame = 0;
            onRest = null;
            x = next;
            v = 0;
            target = next;
            onUpdate(x);
        },
        stop() {
            cancelAnimationFrame(frame);
            frame = 0;
            onRest = null;
        },
    };
}

// Point d'arrêt naturel d'un geste lancé (px et px/s)
export const project = (velocity, rate = 0.998) => ((velocity / 1000) * rate) / (1 - rate);

// Résistance progressive au-delà d'une limite
export const rubberband = (overshoot, dimension, constant = 0.55) =>
    (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
