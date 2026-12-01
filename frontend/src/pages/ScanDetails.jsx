import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { scanAPI } from '../services/api';
import MemberHeader from '../components/MemberHeader';
import ColumnChart from '../components/charts/ColumnChart';
import PortMap, { TOP_PORTS } from '../components/charts/PortMap';
import SeverityBars from '../components/charts/SeverityBars';
import { levelOf } from '../components/charts/severity';
import { Score, Severity, Status } from '../components/Severity';
import TextLoader from '../components/TextLoader';

const PAGE = 15;

// heads : [libellé, classe], rows : lignes <tr>
function ResultTable({ title, heads, rows, empty }) {
    const [all, setAll] = useState(false);
    const visible = all ? rows : rows.slice(0, PAGE);
    return (
        <section>
            <div className="block-head">
                <h2>{title}</h2>
                {rows.length > 0 && <span className="note">{rows.length} {rows.length > 1 ? 'résultats' : 'résultat'}</span>}
            </div>
            {rows.length === 0 ? (
                <p className="empty">{empty}</p>
            ) : (
                <div className="table-scroll">
                    <table className="table table-wide">
                        <thead>
                            <tr>{heads.map(([head, className]) => <th key={head} scope="col" className={className}>{head}</th>)}</tr>
                        </thead>
                        <tbody>{visible}</tbody>
                    </table>
                    {rows.length > PAGE && (
                        <div className="table-more">
                            <button type="button" className="link-button" onClick={() => setAll(!all)}>
                                {all ? 'Réduire' : `Afficher les ${rows.length - PAGE} autres`}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

const BINS = Array.from({ length: 10 }, (_, i) => i);
const SCORE_SERIES = [{ key: 'count', label: 'CVE', fill: 'blue' }];

function ScanDetails() {
    const { id } = useParams();
    const [scan, setScan] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchScanDetails = useCallback(async () => {
        if (!id) {
            setError('Identifiant de scan manquant');
            setLoading(false);
            return;
        }
        try {
            const response = await scanAPI.getById(id);
            setScan(response.data);
        } catch (err) {
            setError('Erreur lors du chargement des détails');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchScanDetails();
    }, [fetchScanDetails]);

    const header = <MemberHeader />;

    if (loading) {
        return <>{header}<main className="wrap page-head"><TextLoader message="Chargement du rapport" /></main></>;
    }

    if (error || !scan) {
        return <>{header}<main className="wrap page-head"><p className="alert" role="alert">{error || 'Scan introuvable'}</p></main></>;
    }

    const nmap = [...(scan.nmapResults || [])].sort((a, b) => a.port - b.port);
    const sqlmap = scan.sqlMapResults || [];
    const nikto = [...(scan.niktoResults || [])].sort((a, b) => (a.uri || '').localeCompare(b.uri || ''));
    const cves = [...(scan.cveResults || [])].sort((a, b) => (b.cvssV3Score || 0) - (a.cvssV3Score || 0));

    const severities = cves.reduce((acc, cve) => {
        const { id: level } = levelOf(cve.cvssV3Severity);
        return { ...acc, [level]: (acc[level] || 0) + 1 };
    }, {});

    // Un score de 10 va dans la dernière tranche
    const scored = cves.filter((cve) => cve.cvssV3Score);
    const histogram = BINS.map((bin) => ({
        id: bin,
        label: `${bin}`,
        title: bin === 9 ? 'CVSS de 9 à 10' : `CVSS de ${bin} à ${bin},9`,
        values: { count: scored.filter((cve) => Math.min(9, Math.floor(cve.cvssV3Score)) === bin).length },
    }));

    const openPorts = new Map(nmap.filter((r) => r.protocol === 'tcp').map((r) => [r.port, r.version || r.service || 'service inconnu']));
    const others = nmap.filter((r) => r.protocol !== 'tcp' || !TOP_PORTS.includes(r.port));

    return (
        <>
            {header}
            <main className="wrap">
                <div className="page-head">
                    <div>
                        <Link to="/dashboard" className="back-link">Tous les scans</Link>
                        <h1>{scan.target}</h1>
                        <p>Scan #{scan.id}, le {new Date(scan.timestamp).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
                    </div>
                    <Status value={scan.status} />
                </div>

                <div className="stack">
                    <dl className="stats">
                        <div><dt>Ports ouverts</dt><dd>{nmap.length}</dd></div>
                        <div><dt>Injections SQL</dt><dd>{sqlmap.length}</dd></div>
                        <div><dt>Failles web</dt><dd>{nikto.length}</dd></div>
                        <div><dt>CVE</dt><dd>{cves.length}</dd></div>
                    </dl>

                    <div className="two">
                        <SeverityBars counts={severities} />
                        <ColumnChart
                            title="Scores CVSS"
                            subtitle={scored.length < cves.length ? `${cves.length - scored.length} CVE sans score, non comptées` : 'Nombre de CVE par tranche de score'}
                            series={SCORE_SERIES}
                            data={histogram}
                            empty="Aucun score CVSS à afficher"
                            hideZero
                        />
                    </div>

                    <section>
                        <div className="block-head">
                            <h2>Carte des ports</h2>
                            <span className="note">Ports ouverts en bleu, sur les 100 testés</span>
                        </div>
                        <div className="ports-card">
                        <PortMap open={openPorts} columns={20} />
                        {others.length > 0 && (
                            <p className="note">Hors de cette carte : {others.map((r) => `${r.port}/${r.protocol}`).join(', ')}</p>
                        )}
                        </div>
                    </section>

                    <ResultTable
                        title="CVE"
                        heads={[['CVE'], ['CVSS', 'number'], ['Gravité'], ['Description'], ['Source', 'number']]}
                        empty="Aucune CVE trouvée"
                        rows={cves.map((r) => (
                            <tr key={r.id}>
                                <td className="code">{r.cveId}</td>
                                <td className="number"><Score value={r.cvssV3Score} /></td>
                                <td><Severity level={r.cvssV3Severity} /></td>
                                <td>{r.description}</td>
                                <td className="number"><a href={`https://nvd.nist.gov/vuln/detail/${r.cveId}`} target="_blank" rel="noreferrer" aria-label={`${r.cveId} sur la NVD`}>NVD</a></td>
                            </tr>
                        ))}
                    />
                    <ResultTable
                        title="Injections SQL"
                        heads={[['Paramètre'], ['Type'], ['Charge utile'], ['Description']]}
                        empty="Aucune injection SQL détectée"
                        rows={sqlmap.map((r) => (
                            <tr key={r.id}>
                                <td className="code">{r.parameter}</td><td>{r.vulnerabilityType}</td><td className="code">{r.payload}</td><td>{r.description}</td>
                            </tr>
                        ))}
                    />
                    <ResultTable
                        title="Failles web"
                        heads={[['URI'], ['Méthode'], ['Référence'], ['Description']]}
                        empty="Aucune faille web détectée"
                        rows={nikto.map((r) => (
                            <tr key={r.id}>
                                <td className="code">{r.uri}</td><td className="code">{r.method}</td><td className="code nowrap">{r.osvdbId || '–'}</td><td>{r.description}</td>
                            </tr>
                        ))}
                    />
                    <ResultTable
                        title="Ports ouverts"
                        heads={[['Port'], ['Service'], ['Version'], ['État']]}
                        empty="Aucun port ouvert"
                        rows={nmap.map((r) => (
                            <tr key={r.id}>
                                <td className="code">{r.port}/{r.protocol}</td><td>{r.service}</td><td className="code">{r.version}</td><td>{r.state === 'open' ? 'Ouvert' : r.state}</td>
                            </tr>
                        ))}
                    />
                </div>
            </main>
        </>
    );
}

export default ScanDetails;
