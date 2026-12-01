import { useEffect, useRef } from 'react';

let counter = 0;

// Seuls les navigateurs Chromium savent déformer l'arrière-plan avec un filtre SVG.
// Les autres gardent le verre dépoli défini en CSS.
const canRefract = () =>
    Boolean(navigator.userAgentData?.brands?.some(({ brand }) => brand === 'Chromium'))
    && !window.matchMedia('(prefers-reduced-transparency: reduce)').matches
    && !window.matchMedia('(prefers-contrast: more)').matches;

// Carte de déplacement : neutre au centre, de plus en plus forte vers les bords
function lensMap(width, height, radius, edge) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<defs><linearGradient id="r" x1="1" y1="0" x2="0" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient></defs>
<rect width="${width}" height="${height}" fill="#000"/>
<rect width="${width}" height="${height}" rx="${radius}" fill="url(#r)"/>
<rect width="${width}" height="${height}" rx="${radius}" fill="url(#b)" style="mix-blend-mode:difference"/>
<rect x="${edge}" y="${edge}" width="${Math.max(0, width - edge * 2)}" height="${Math.max(0, height - edge * 2)}" rx="${Math.max(0, radius - edge)}" fill="hsl(0 0% 50% / 0.94)" style="filter:blur(${edge * 0.7}px)"/>
</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Réfraction des bords d'une surface .glass, à poser avec ref={useLiquidGlass()} */
export function useLiquidGlass({ strength = 60, edge = 10 } = {}) {
    const ref = useRef(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || !canRefract()) return undefined;

        counter += 1;
        const id = `liquid-glass-${counter}`;
        const host = document.createElement('div');
        host.setAttribute('aria-hidden', 'true');
        host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        document.body.appendChild(host);

        const update = () => {
            const width = Math.round(element.offsetWidth);
            const height = Math.round(element.offsetHeight);
            if (!width || !height) return;
            const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2);
            host.innerHTML = `<svg width="0" height="0"><filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feImage href="${lensMap(width, height, radius, edge)}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" result="map"/>
<feDisplacementMap in="SourceGraphic" in2="map" scale="-${strength}" xChannelSelector="R" yChannelSelector="B"/></filter></svg>`;
            element.style.setProperty('--lens', `url(#${id})`);
            element.classList.add('has-lens');
        };

        update();
        // Pendant une animation de taille, on attend la fin pour recalculer la lentille
        let timer = 0;
        const observer = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(update, 140);
        });
        observer.observe(element);
        return () => {
            clearTimeout(timer);
            observer.disconnect();
            host.remove();
            element.classList.remove('has-lens');
        };
    }, [strength, edge]);

    return ref;
}
