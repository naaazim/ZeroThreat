import { LEVELS } from './severity';

// counts : { CRITICAL: 3, HIGH: 7, ... }
export function SeverityRows({ counts }) {
    const rows = LEVELS.filter((level) => level.id !== 'UNKNOWN' || counts.UNKNOWN > 0);
    const max = Math.max(1, ...rows.map((level) => counts[level.id] || 0));
    return (
        <div className="bars">
            {rows.map((level) => {
                const count = counts[level.id] || 0;
                return (
                    <div className="bar-row" key={level.id}>
                        <span>{level.label}</span>
                        <div className="bar-track">
                            {count > 0 && <div className={`fill fill-${level.fill}`} style={{ width: `${(count / max) * 100}%` }} />}
                        </div>
                        <b>{count}</b>
                    </div>
                );
            })}
        </div>
    );
}

function SeverityBars({ counts }) {
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return (
        <figure className="chart">
            <figcaption>
                <p className="chart-title">Gravité des CVE</p>
                <p className="chart-sub">Nombre de CVE par niveau</p>
            </figcaption>
            {total ? <SeverityRows counts={counts} /> : <p className="empty">Aucune CVE détectée</p>}
        </figure>
    );
}

export default SeverityBars;
