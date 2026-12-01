import NetworkField from '../NetworkField';

// Deux courbes qui partent des coins du haut et tombent vers le centre, de plus en plus raides.
// Le même tracé sert de masque dans main.css (.cascade-body).
// pathLength=1 permet de les dessiner une fois à l'arrivée.
/** rising : la cascade est retournée, elle s'ouvre vers les coins du bas */
function Cascade({ rising = false }) {
    const fade = rising ? 'cascade-fade-rising' : 'cascade-fade';
    return (
        <div className={rising ? 'cascade is-rising' : 'cascade'} aria-hidden="true">
            <div className="cascade-body">
                <div className="cascade-grid" />
                <NetworkField />
            </div>
            <svg className="cascade-lines" viewBox="0 0 2000 720" preserveAspectRatio="none" fill="none">
                <defs>
                    <linearGradient id={fade} x1="0" y1="0" x2="0" y2="720" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stopColor="var(--accent)" stopOpacity="0.9" />
                        <stop offset="0.6" stopColor="var(--accent)" stopOpacity="0.55" />
                        <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path pathLength="1" stroke={`url(#${fade})`} vectorEffect="non-scaling-stroke" d="M0 0C95 33 215 105 290 188C365 271 510 540 620 720" />
                <path pathLength="1" stroke={`url(#${fade})`} vectorEffect="non-scaling-stroke" d="M2000 0C1905 33 1785 105 1710 188C1635 271 1490 540 1380 720" />
            </svg>
        </div>
    );
}

export default Cascade;
