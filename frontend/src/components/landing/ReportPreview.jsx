import { SeverityRows } from '../charts/SeverityBars';
import { Score, Severity } from '../Severity';

const SUMMARY = [
    { label: 'Ports', value: 18 },
    { label: 'SQL', value: 1 },
    { label: 'Web', value: 12 },
    { label: 'CVE', value: 43 },
];

const SEVERITIES = { CRITICAL: 9, HIGH: 17, MEDIUM: 12, LOW: 1, UNKNOWN: 4 };

const CVES = [
    { id: 'CVE-2011-2523', service: 'vsftpd 2.3.4', score: 9.8, level: 'CRITICAL' },
    { id: 'CVE-2019-12815', service: 'ProFTPD 1.3.1', score: 9.8, level: 'CRITICAL' },
    { id: 'CVE-2026-63090', service: 'ProFTPD 1.3.1', score: 8.8, level: 'HIGH' },
];

function ReportPreview() {
    return (
        <div className="report">
            <div className="report-head">
                <strong>192.168.56.101</strong>
                <span>Exemple de rapport</span>
            </div>
            <dl className="stats">
                {SUMMARY.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
            </dl>
            <SeverityRows counts={SEVERITIES} />
            <div className="table-scroll">
                <table className="table">
                    <thead>
                        <tr><th scope="col">CVE</th><th scope="col">Service</th><th scope="col">Gravité</th><th scope="col" className="number">CVSS</th></tr>
                    </thead>
                    <tbody>
                        {CVES.map((row) => (
                            <tr key={row.id}>
                                <td className="code">{row.id}</td>
                                <td className="nowrap">{row.service}</td>
                                <td><Severity level={row.level} /></td>
                                <td className="number"><Score value={row.score} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default ReportPreview;
