// Graduations rondes : 0, la moitié et le maximum, toujours entières
function niceMax(value) {
    if (value <= 2) return 2;
    const power = 10 ** Math.floor(Math.log10(value));
    const step = [1, 2, 4, 5, 6, 8, 10].find((s) => s * power >= value);
    const max = step * power;
    return max % 2 ? max + 1 : max;
}

/**
 * Colonnes, empilées s'il y a plusieurs séries.
 * series : [{ key, label, fill }]  data : [{ id, label, title, values: { [key]: nombre } }]
 */
function ColumnChart({ title, subtitle, series, data, empty, hideZero }) {
    const totals = data.map((d) => series.reduce((sum, s) => sum + (d.values[s.key] || 0), 0));
    const max = niceMax(Math.max(0, ...totals));
    const hasData = totals.some((t) => t > 0);

    return (
        <figure className="chart">
            <figcaption>
                <p className="chart-title">{title}</p>
                {subtitle && <p className="chart-sub">{subtitle}</p>}
            </figcaption>
            {series.length > 1 && hasData && (
                <ul className="legend">
                    {series.map((s) => (
                        <li key={s.key}><span className={`fill fill-${s.fill}`} aria-hidden="true" />{s.label}</li>
                    ))}
                </ul>
            )}
            {!hasData ? (
                <p className="empty">{empty}</p>
            ) : (
                <>
                    <div className="columns-plot">
                        {[max, max / 2, 0].map((tick) => (
                            <div key={tick} className="grid-line" style={{ bottom: `${(tick / max) * 100}%`, borderTopWidth: tick ? 1 : 0 }}>
                                <span>{tick}</span>
                            </div>
                        ))}
                        <div className="columns">
                            {data.map((d, i) => (
                                <div
                                    key={d.id}
                                    className="column has-tip"
                                    tabIndex={0}
                                    role="img"
                                    aria-label={`${d.title} : ${series.map((s) => `${s.label} ${d.values[s.key] || 0}`).join(', ')}`}
                                >
                                    {(totals[i] > 0 || !hideZero) && <span className="column-value">{totals[i]}</span>}
                                    {[...series].reverse().map((s) => d.values[s.key] > 0 && (
                                        <span
                                            key={s.key}
                                            className={`fill fill-${s.fill}`}
                                            style={{ height: `${(d.values[s.key] / max) * 100}%` }}
                                        />
                                    ))}
                                    <span className={i > data.length / 2 ? 'tip tip-end' : 'tip'} style={{ bottom: `calc(${(totals[i] / max) * 100}% + 24px)` }}>
                                        <b>{d.title}</b>
                                        {series.map((s) => <span key={s.key} style={{ display: 'block' }}>{s.label} {d.values[s.key] || 0}</span>)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="column-labels" aria-hidden="true">
                        {data.map((d) => <span key={d.id}>{d.label}</span>)}
                    </div>
                </>
            )}
        </figure>
    );
}

export default ColumnChart;
