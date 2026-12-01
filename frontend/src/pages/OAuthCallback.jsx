import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import TextLoader from '../components/TextLoader';
import { saveSession } from '../services/api';
import { forgetOAuth, linkIntent, oauthAPI, providerName } from '../services/oauth';

// Retour de Google ou GitHub : échange le code à usage unique contre une session.
function OAuthCallback({ setIsAuthenticated }) {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const started = useRef(false);

    useEffect(() => {
        // Le code ne sert qu'une fois, or React exécute deux fois les effets en développement
        if (started.current) return;
        started.current = true;

        const code = params.get('code') || '';
        const toLink = linkIntent();
        if (toLink) {
            const name = providerName(toLink);
            oauthAPI.link(code)
                .then(() => `${name} est maintenant lié à votre compte`)
                .catch((err) => (err.response?.data?.error === 'link_refused'
                    ? `${name} utilise une autre adresse, ou est déjà lié à un autre compte`
                    : `${name} n’a pas pu être lié, réessayez`))
                .then((notice) => {
                    forgetOAuth();
                    navigate('/profil', { replace: true, state: { notice } });
                });
            return;
        }

        oauthAPI.exchange(code)
            .then((response) => {
                forgetOAuth();
                saveSession(response.data);
                setIsAuthenticated(true);
                navigate('/dashboard', { replace: true });
            })
            .catch((err) => {
                const data = err.response?.data;
                if (data?.error === 'link_required') {
                    navigate('/login', { replace: true, state: { link: { code, provider: data.provider } } });
                } else {
                    forgetOAuth();
                    navigate('/login?oauth=error', { replace: true });
                }
            });
    }, [navigate, params, setIsAuthenticated]);

    return (
        <>
            <AppHeader />
            <main className="wrap page-head"><TextLoader message="Connexion en cours" /></main>
        </>
    );
}

export default OAuthCallback;
