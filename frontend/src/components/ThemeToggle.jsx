import { useEffect, useState } from 'react';
import { currentTheme, toggleTheme } from '../theme';

function ThemeToggle({ className = '' }) {
    const [theme, setTheme] = useState(currentTheme);

    useEffect(() => {
        const observer = new MutationObserver(() => setTheme(currentTheme()));
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        return () => observer.disconnect();
    }, []);

    const handleClick = (e) => {
        const box = e.currentTarget.getBoundingClientRect();
        toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
    };

    return (
        <button
            type="button"
            role="switch"
            aria-checked={theme === 'dark'}
            aria-label="Thème noir"
            className={`theme-switch ${className}`}
            onClick={handleClick}
        >
            <span className="theme-thumb" aria-hidden="true" />
            <svg className="theme-sun" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <circle cx="9" cy="9" r="3.4" fill="currentColor" />
                <path d="M9 1.4v1.7M9 14.9v1.7M1.4 9h1.7M14.9 9h1.7M3.63 3.63l1.2 1.2M13.17 13.17l1.2 1.2M3.63 14.37l1.2-1.2M13.17 4.83l1.2-1.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <svg className="theme-moon" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M15.2 10.9A6.6 6.6 0 0 1 7.1 2.8a6.6 6.6 0 1 0 8.1 8.1z" fill="currentColor" />
            </svg>
        </button>
    );
}

export default ThemeToggle;
