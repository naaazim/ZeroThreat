import AccountMenu from './AccountMenu';
import AppHeader from './AppHeader';

const LINKS = [
    { to: '/dashboard', label: 'Vos scans' },
    { to: '/profil', label: 'Profil' },
];

/** Barre des pages connectées */
function MemberHeader({ children }) {
    return (
        <AppHeader home="/dashboard" links={LINKS}>
            {children}
            <AccountMenu />
        </AppHeader>
    );
}

export default MemberHeader;
