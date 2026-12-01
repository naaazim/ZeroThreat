// Ordre de gravité fixe : la couleur suit le niveau, jamais son rang dans les données.
export const LEVELS = [
    { id: 'CRITICAL', label: 'Critique', fill: 'critical' },
    { id: 'HIGH', label: 'Élevée', fill: 'high' },
    { id: 'MEDIUM', label: 'Moyenne', fill: 'medium' },
    { id: 'LOW', label: 'Faible', fill: 'low' },
    { id: 'UNKNOWN', label: 'Inconnue', fill: 'unknown' },
];

export const levelOf = (id) => LEVELS.find((level) => level.id === id) || LEVELS[LEVELS.length - 1];
