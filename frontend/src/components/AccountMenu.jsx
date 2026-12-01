import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { logout, nameOf, useProfile } from '../services/profile';
import Avatar from './Avatar';

// Le menu se déploie depuis la photo. Il vit hors de la barre, qui rogne son contenu.
function AccountMenu() {
    const profile = useProfile();
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);
    const [place, setPlace] = useState({ top: 0, right: 0 });
    const buttonRef = useRef(null);
    const menuRef = useRef(null);

    const close = useCallback(() => setOpen(false), []);

    const toggle = () => {
        const box = buttonRef.current.getBoundingClientRect();
        const bar = buttonRef.current.closest('.bar-glass').getBoundingClientRect();
        setPlace({ top: bar.bottom + 8, right: Math.max(12, window.innerWidth - box.right) });
        setOpen((previous) => !previous);
    };

    useEffect(close, [pathname, close]);

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!menuRef.current.contains(e.target) && !buttonRef.current.contains(e.target)) close();
        };
        const onKeyDown = (e) => {
            if (e.key !== 'Escape') return;
            close();
            buttonRef.current.focus();
        };
        const onFocusOut = (e) => {
            if (e.relatedTarget && !menuRef.current.contains(e.relatedTarget) && e.relatedTarget !== buttonRef.current) close();
        };
        const menu = menuRef.current;
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        menu.addEventListener('focusout', onFocusOut);
        // La barre bouge au défilement : le menu ne resterait pas sous la photo
        window.addEventListener('scroll', close, { passive: true });
        window.addEventListener('resize', close);
        menu.querySelector('a')?.focus({ preventScroll: true, focusVisible: false });
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
            menu.removeEventListener('focusout', onFocusOut);
            window.removeEventListener('scroll', close);
            window.removeEventListener('resize', close);
        };
    }, [open, close]);

    return (
        <>
            <button
                ref={buttonRef}
                type="button"
                className="account-button"
                onClick={toggle}
                aria-expanded={open}
                aria-controls="account-menu"
                aria-label={`Compte de ${nameOf(profile)}`}
            >
                <Avatar profile={profile} />
                <span className="bar-fold account-name">{nameOf(profile)}</span>
            </button>
            {createPortal(
                <div
                    id="account-menu"
                    ref={menuRef}
                    className={`account-menu glass glass-thick${open ? ' is-open' : ''}`}
                    style={{ top: place.top, right: place.right }}
                    inert={open ? undefined : ''}
                >
                    <div className="account-head">
                        <Avatar profile={profile} className="avatar-medium" />
                        <div>
                            <strong>{nameOf(profile)}</strong>
                            <span>{profile?.email}</span>
                        </div>
                    </div>
                    <nav aria-label="Compte">
                        <Link to="/dashboard" aria-current={pathname === '/dashboard' ? 'page' : undefined}>Vos scans</Link>
                        <Link to="/profil" aria-current={pathname === '/profil' ? 'page' : undefined}>Profil et sécurité</Link>
                    </nav>
                    <button type="button" className="account-logout" onClick={logout}>Déconnexion</button>
                </div>,
                document.body
            )}
        </>
    );
}

export default AccountMenu;
