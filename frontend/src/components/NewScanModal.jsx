import { useState } from 'react';
import { scanAPI } from '../services/api';
import Sheet from './Sheet';

function NewScanModal({ open, onClose, onScanStarted, onScanLaunched }) {
    const [target, setTarget] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await scanAPI.launchScan(target);
            if (onScanLaunched) {
                onScanLaunched();
            }
            onScanStarted();
            onClose();
            setTarget('');
        } catch (err) {
            setError(err.response?.data?.message || 'Erreur lors du lancement du scan');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setError('');
        onClose();
    };

    return (
        <Sheet open={open} onClose={handleClose} labelledBy="new-scan-title" title="Nouveau scan">
            <form className="form" onSubmit={handleSubmit}>
                <p className="sheet-text">Une IP, un domaine ou une URL. Gardez les paramètres de l’URL, SQLMap les teste.</p>
                {error && <p className="alert" role="alert">{error}</p>}
                <div className="field">
                    <div className="field-top"><label htmlFor="scan-target">Cible</label></div>
                    <input
                        id="scan-target"
                        className="input code"
                        placeholder="http://site.local/page?id=1"
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                        maxLength={240}
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        data-autofocus
                        required
                    />
                    <p className="note">Uniquement vos systèmes, ou ceux pour lesquels vous avez une autorisation écrite</p>
                </div>
                <div className="sheet-actions">
                    <button type="button" className="button button-quiet" onClick={handleClose}>Annuler</button>
                    <button type="submit" className="button button-main" disabled={loading}>
                        {loading ? 'Lancement en cours' : 'Lancer le scan'}
                    </button>
                </div>
            </form>
        </Sheet>
    );
}

export default NewScanModal;
