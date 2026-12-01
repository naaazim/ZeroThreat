import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { scanAPI } from '../services/api';
import NewScanModal from '../components/NewScanModal';
import MemberHeader from '../components/MemberHeader';
import ColumnChart from '../components/charts/ColumnChart';
import { Status } from '../components/Severity';
import TextLoader from '../components/TextLoader';

const FINDING_SERIES = [
    { key: 'sql', label: 'SQL', fill: 'blue' },
    { key: 'web', label: 'Web', fill: 'orange' },
    { key: 'cve', label: 'CVE', fill: 'teal' },
];

const PORT_SERIES = [{ key: 'ports', label: 'Ports ouverts', fill: 'blue' }];

function Dashboard() {
    const [scans, setScans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [waitingScan, setWaitingScan] = useState(false);
    const [, setKnownCount] = useState(0);
    const { state } = useLocation();

    const fetchScans = useCallback(async () => {
        try {
            const response = await scanAPI.getAll(0, 20);
            const list = response.data.content || [];
            setScans(list);
            const newCount = list.length;
            setKnownCount((prev) => {
                if (waitingScan && newCount > prev) {
                    setWaitingScan(false);
                }
                return newCount;
            });
        } catch (err) {
            setError('Erreur lors du chargement des scans');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [waitingScan]);

    useEffect(() => {
        fetchScans();
        const intervalId = setInterval(fetchScans, 5000);
        return () => clearInterval(intervalId);
    }, [fetchScans]);

    const findings = ({ summary = {} }) => ({
        ports: summary?.totalOpenPorts || 0,
        sql: summary?.sqlVulnerabilities || 0,
        web: summary?.webVulnerabilities || 0,
        cve: summary?.totalCves || 0,
    });
    const total = (key) => scans.reduce((sum, scan) => sum + findings(scan)[key], 0);

    // Du plus ancien au plus récent, 12 scans au plus pour rester lisible
    const chartData = scans.slice(0, 12).reverse().map((scan) => ({
        id: scan.id,
        label: `#${scan.id}`,
        title: `Scan #${scan.id}, ${scan.target}`,
        values: findings(scan),
    }));

    return (
        <>
            <MemberHeader />

            <main className="wrap">
                <div className="page-head">
                    <div>
                        <h1>Vos scans</h1>
                        <p>Mise à jour toutes les 5 secondes</p>
                    </div>
                    <button type="button" className="button button-main" onClick={() => setShowModal(true)}>Nouveau scan</button>
                </div>

                <div className="stack">
                    {state?.notice && <p className="notice" role="status">{state.notice}</p>}
                    {waitingScan && (
                        <TextLoader message="Scan en cours, les résultats s’affichent dès qu’ils sont reçus" />
                    )}

                    {loading ? (
                        <TextLoader message="Chargement des scans" />
                    ) : error ? (
                        <p className="alert" role="alert">{error}</p>
                    ) : scans.length === 0 ? (
                        <div className="empty">
                            <p>Aucun scan pour l’instant. Lancez le premier sur une machine dont vous avez la charge.</p>
                        </div>
                    ) : (
                        <>
                            <dl className="stats">
                                <div><dt>Scans</dt><dd>{scans.length}</dd></div>
                                <div><dt>Ports ouverts</dt><dd>{total('ports')}</dd></div>
                                <div><dt>Failles SQL et web</dt><dd>{total('sql') + total('web')}</dd></div>
                                <div><dt>CVE</dt><dd>{total('cve')}</dd></div>
                            </dl>

                            <div className="two">
                                <ColumnChart
                                    title="Vulnérabilités par scan"
                                    subtitle={`${chartData.length} derniers scans`}
                                    series={FINDING_SERIES}
                                    data={chartData}
                                    empty="Aucune vulnérabilité sur ces scans"
                                />
                                <ColumnChart
                                    title="Ports ouverts par scan"
                                    subtitle="Sur 100 ports testés"
                                    series={PORT_SERIES}
                                    data={chartData}
                                    empty="Aucun port ouvert sur ces scans"
                                />
                            </div>

                            <section>
                                <div className="block-head"><h2>Historique</h2></div>
                                <div className="table-scroll">
                                    <table className="table table-wide">
                                        <thead>
                                            <tr>
                                                <th scope="col">Scan</th>
                                                <th scope="col">Cible</th>
                                                <th scope="col">Date</th>
                                                <th scope="col">Statut</th>
                                                <th scope="col" className="number">Ports</th>
                                                <th scope="col" className="number">SQL</th>
                                                <th scope="col" className="number">Web</th>
                                                <th scope="col" className="number">CVE</th>
                                                <th scope="col" className="number">Détail</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {scans.map((scan) => {
                                                const values = findings(scan);
                                                return (
                                                    <tr key={scan.id}>
                                                        <td className="code">#{scan.id}</td>
                                                        <td className="code">{scan.target}</td>
                                                        <td className="nowrap">{new Date(scan.timestamp).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                                                        <td><Status value={scan.status} /></td>
                                                        <td className="number">{values.ports}</td>
                                                        <td className="number">{values.sql}</td>
                                                        <td className="number">{values.web}</td>
                                                        <td className="number">{values.cve}</td>
                                                        <td className="number"><Link to={`/scan/${scan.id}`} aria-label={`Rapport du scan ${scan.id}`}>Rapport</Link></td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        </>
                    )}
                </div>
            </main>

            <NewScanModal
                open={showModal}
                onClose={() => setShowModal(false)}
                onScanStarted={fetchScans}
                onScanLaunched={() => {
                    setWaitingScan(true);
                    setKnownCount(scans.length);
                }}
            />
        </>
    );
}

export default Dashboard;
