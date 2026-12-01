import { useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { createSpring, prefersReducedMotion } from '../motion/spring';
import { useLiquidGlass } from '../motion/useLiquidGlass';
import ThemeToggle from './ThemeToggle';

const START = 96; // au-dessus, la barre reste entière
const TURN = 24; // distance à parcourir avant de changer d'état, pour ignorer les tremblements

/**
 * Barre flottante. En descendant, elle se rétrécit vers la droite ; en remontant, elle se redéploie.
 * Les éléments .bar-fold disparaissent dans la version courte.
 */
function AppHeader({ home = '/', links, children }) {
    const glassRef = useLiquidGlass();
    const barRef = useRef(null);
    const edgeRef = useRef(null);

    useEffect(() => {
        const bar = barRef.current;
        const glass = glassRef.current;

        const spring = createSpring({
            value: 0,
            response: 0.45,
            onUpdate: (c) => glass.style.setProperty('--c', c.toFixed(4)),
        });

        const measure = () => {
            const previous = glass.style.getPropertyValue('--c') || '0';
            const styles = getComputedStyle(bar);
            const room = bar.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
            glass.style.setProperty('--c', '1');
            glass.style.width = 'max-content';
            const compact = Math.ceil(glass.getBoundingClientRect().width);
            glass.style.width = '';
            glass.style.setProperty('--c', previous);
            const full = Math.min(room, 80 * parseFloat(getComputedStyle(document.documentElement).fontSize));
            glass.style.setProperty('--full', `${full}px`);
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
            const roomy = bar.clientWidth >= 700 ? 26 * rem : 0;
            glass.style.setProperty('--compact', `${Math.min(Math.max(compact, roomy), full)}px`);
            glass.style.setProperty('--side', `${(room - full) / 2}px`);
        };

        const go = (compact) => {
            const target = compact ? 1 : 0;
            if (spring.target === target) return;
            glass.classList.toggle('is-compact', compact);
            spring.to(target, { immediate: prefersReducedMotion() });
        };

        let last = window.scrollY;
        let travelled = 0;
        const onScroll = () => {
            const y = Math.max(0, window.scrollY);
            const delta = y - last;
            // Le flou du haut n'apparaît que si du contenu passe sous la barre
            edgeRef.current.style.opacity = Math.min(1, y / 80);
            last = y;
            if (Math.sign(delta) !== Math.sign(travelled)) travelled = 0;
            travelled += delta;
            if (y < START) go(false);
            else if (travelled > TURN) go(true);
            else if (travelled < -TURN) go(false);
        };
        // Au clavier, la barre se redéploie pour montrer tous les liens
        const onFocus = (e) => e.target.matches(':focus-visible') && go(false);

        onScroll();
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(bar);
        document.fonts?.ready.then(measure);
        window.addEventListener('scroll', onScroll, { passive: true });
        glass.addEventListener('focusin', onFocus);
        return () => {
            spring.stop();
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
            glass.removeEventListener('focusin', onFocus);
        };
    }, [glassRef]);

    return (
        <>
            <div className="scroll-edge" ref={edgeRef} aria-hidden="true" />
            <header className="bar" ref={barRef}>
                <div className="bar-glass glass" ref={glassRef}>
                    <Link to={home} className="brand" aria-label={home === '/' ? 'ZeroThreat, accueil' : 'ZeroThreat, vos scans'}>
                        <span className="brand-mark" aria-hidden="true"><img src="/logo.png" alt="" /></span>
                        <span className="brand-name">ZeroThreat</span>
                    </Link>
                    {links && (
                        <nav className="bar-links" aria-label="Sections">
                            {links.map(({ href, to, label }) => (
                                to ? <NavLink key={to} to={to}>{label}</NavLink> : <a key={href} href={href}>{label}</a>
                            ))}
                        </nav>
                    )}
                    <div className="bar-space" />
                    <div className="bar-actions">
                        {children}
                        <ThemeToggle />
                    </div>
                </div>
            </header>
        </>
    );
}

export default AppHeader;
