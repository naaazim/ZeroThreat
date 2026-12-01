const KEY = 'zerothreat-theme';

const systemTheme = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function savedTheme() {
    try {
        const value = localStorage.getItem(KEY);
        return value === 'dark' || value === 'light' ? value : null;
    } catch {
        return null;
    }
}

export const currentTheme = () => document.documentElement.dataset.theme || systemTheme();

function apply(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
}

// Sans choix enregistré, le site suit le réglage du système
export function watchSystemTheme() {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => { if (!savedTheme()) apply(systemTheme()); };
    update();
    media.addEventListener('change', update);
}

/** Bascule le thème ; le nouveau se dévoile dans un cercle (clip-path) parti du point donné. */
export function toggleTheme({ x, y }) {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    const change = () => {
        apply(next);
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // Navigation privée : le choix vaut pour cette visite
        }
    };

    const root = document.documentElement;
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        change();
        return;
    }
    // Rayon jusqu'au coin le plus éloigné
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty('--reveal-x', `${x}px`);
    root.style.setProperty('--reveal-y', `${y}px`);
    root.style.setProperty('--reveal-r', `${radius}px`);
    // Un second clic pendant l'animation l'interrompt : le navigateur passe la première
    document.startViewTransition(change).ready.catch(() => {});
}
