import { Link } from 'react-router-dom';

const GROUPS = [
    {
        title: 'Découvrir',
        links: [
            { href: '#outils', label: 'Outils' },
            { href: '#rapport', label: 'Rapport' },
            { href: '#limites', label: 'Limites' },
        ],
    },
    {
        title: 'Compte',
        links: [
            { to: '/register', label: 'Créer un compte' },
            { to: '/login', label: 'Connexion' },
        ],
    },
    {
        title: 'Sous le capot',
        links: [
            { href: 'https://nmap.org', label: 'Nmap' },
            { href: 'https://sqlmap.org', label: 'SQLMap' },
            { href: 'https://github.com/sullo/nikto', label: 'Nikto' },
            { href: 'https://nvd.nist.gov', label: 'Base NVD' },
        ],
    },
];

function FooterLink({ href, to, label }) {
    if (to) return <Link to={to}>{label}</Link>;
    const external = href.startsWith('http');
    return <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>{label}</a>;
}

function Footer() {
    return (
        <footer className="footer">
            <div className="footer-panel glass">
                <div className="footer-grid">
                    <div className="footer-brand">
                        <span className="brand">
                            <span className="brand-mark" aria-hidden="true"><img src="/logo.png" alt="" /></span>
                            <span className="brand-name">ZeroThreat</span>
                        </span>
                        <p>Scan de vulnérabilités réseau, SQL et web</p>
                    </div>
                    {GROUPS.map((group) => (
                        <nav key={group.title} aria-label={group.title}>
                            <h3>{group.title}</h3>
                            <ul>
                                {group.links.map((link) => <li key={link.label}><FooterLink {...link} /></li>)}
                            </ul>
                        </nav>
                    ))}
                </div>
                <div className="footer-end">
                    <p>&copy; {new Date().getFullYear()} ZeroThreat Security</p>
                    <a href="https://github.com/naaazim/ZeroThreat" target="_blank" rel="noreferrer">Code source</a>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
