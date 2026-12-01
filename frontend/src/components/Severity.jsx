import { levelOf } from './charts/severity';

export function Severity({ level }) {
    const { id, label, fill } = levelOf(level);
    return (
        <span className={`level is-${id.toLowerCase()}`}>
            <span className={`fill fill-${fill}`} aria-hidden="true" />{label}
        </span>
    );
}

export function Score({ value }) {
    return <span className={value >= 9 ? 'critical' : undefined}>{value ? value.toFixed(1).replace('.', ',') : 'N/A'}</span>;
}

const STATUS = { COMPLETED: 'Terminé', RUNNING: 'En cours', PENDING: 'En attente', FAILED: 'Échoué' };

export function Status({ value }) {
    const id = STATUS[value] ? value : 'PENDING';
    return <span className={`status is-${id.toLowerCase()}`}>{STATUS[id]}</span>;
}
