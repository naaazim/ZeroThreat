import { Link } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import Footer from '../components/Footer';
import Cascade from '../components/landing/Cascade';
import ReportPreview from '../components/landing/ReportPreview';
import WordReveal from '../components/landing/WordReveal';
import { useLiquidGlass } from '../motion/useLiquidGlass';

const STEPS = [
    { tool: 'Nmap', title: 'Découverte réseau', text: 'Ports ouverts, services et versions' },
    { tool: 'SQLMap', title: 'Tests d’injection', text: 'Injections SQL sur l’URL indiquée' },
    { tool: 'Nikto', title: 'Surface web', text: 'Fichiers sensibles et configurations par défaut' },
    { tool: 'NVD', title: 'Vulnérabilités connues', text: 'CVE et score CVSS des services trouvés' },
];

const FEATURES = [
    {
        title: 'Tout dans une même page',
        text: 'Ports ouverts, injections SQL, failles web et CVE sont réunis par scan.',
    },
    {
        title: 'Un tableau de bord à jour',
        text: 'La liste des scans s’actualise toutes les 5 secondes. Un scan y apparaît avec ses résultats.',
    },
    {
        title: 'La cible que vous choisissez',
        text: 'Une IP interne, un domaine public ou une URL précise.',
    },
];

const SECTIONS = [
    { href: '#outils', label: 'Outils' },
    { href: '#rapport', label: 'Rapport' },
    { href: '#limites', label: 'Limites' },
];

const LIMITS = [
    { tool: 'Nmap', scope: '100 ports les plus courants', minutes: 5 },
    { tool: 'SQLMap', scope: 'Niveau 1, risque 1', minutes: 10 },
    { tool: 'Nikto', scope: 'Serveur web de la cible', minutes: 10 },
];

function LandingPage() {
    const findingRef = useLiquidGlass({ strength: 60, edge: 12 });

    return (
        <>
            <AppHeader links={SECTIONS}>
                <span className="bar-fold"><Link to="/login" className="button button-quiet button-small">Connexion</Link></span>
                <Link to="/register" className="button button-main button-small">Commencer</Link>
            </AppHeader>

            <main>
                <section className="hero">
                    <Cascade />
                    <div className="wrap hero-content">
                        <div className="hero-text">
                            <h1><WordReveal text="Voyez ce que vos serveurs exposent" /></h1>
                            <div className="actions">
                                <Link to="/register" className="button button-main">Lancer un scan</Link>
                                <a href="#rapport" className="button">Voir le rapport</a>
                            </div>
                        </div>
                        <div className="hero-finding">
                            <div className="finding glass" ref={findingRef}>
                                <strong>La faille que vous redoutez a déjà un numéro de CVE</strong>
                                <p>Reste à savoir sur lequel de vos ports elle écoute</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="outils" className="wrap" aria-label="Déroulé d’un scan">
                    <ol className="steps">
                        {STEPS.map((step) => (
                            <li key={step.tool}>
                                <h2>{step.tool}</h2>
                                <h3>{step.title}</h3>
                                <p>{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                <section id="rapport" className="section">
                    <div className="wrap">
                        <div className="section-head">
                            <h2>Du port ouvert à la CVE, dans un seul rapport</h2>
                        </div>
                        <div className="report-grid">
                            <ReportPreview />
                            <ul className="feature-list">
                                {FEATURES.map((feature) => (
                                    <li key={feature.title}>
                                        <h3>{feature.title}</h3>
                                        <p>{feature.text}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </section>

                <section id="limites" className="section">
                    <div className="wrap">
                        <div className="section-head">
                            <h2>Des limites connues avant de lancer</h2>
                            <p>
                                Chaque outil s’arrête après une durée fixée. La recherche de CVE garde les 20 plus
                                graves par service, à raison d’une requête toutes les 6 secondes.
                            </p>
                        </div>
                        <div className="table-scroll">
                            <table className="table limits">
                                <thead>
                                    <tr>
                                        <th scope="col">Outil</th>
                                        <th scope="col">Périmètre</th>
                                        <th scope="col" className="bar-cell">Durée maximale</th>
                                        <th scope="col" className="number">Minutes</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {LIMITS.map((row) => (
                                        <tr key={row.tool}>
                                            <td className="code">{row.tool}</td>
                                            <td>{row.scope}</td>
                                            <td className="bar-cell" aria-hidden="true">
                                                <div className="bar-track">
                                                    <div className="fill fill-blue" style={{ width: `${row.minutes * 10}%` }} />
                                                </div>
                                            </td>
                                            <td className="number">{row.minutes}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

            </main>

            <div className="finale">
                <Cascade rising />
                <section className="closing wrap">
                    <h2>Commencez par une machine dont vous avez la charge</h2>
                    <p>
                        Scannez uniquement vos propres systèmes, ou ceux pour lesquels vous avez une autorisation
                        écrite.
                    </p>
                    <Link to="/register" className="button button-main">Créer un compte</Link>
                </section>
                <Footer />
            </div>
        </>
    );
}

export default LandingPage;
