import api, { API_BASE_URL } from './api';

const VERIFIER_KEY = 'zerothreat-oauth-verifier';
const INTENT_KEY = 'zerothreat-oauth-intent';
const PROVIDER_NAMES = { google: 'Google', github: 'GitHub' };

export const providerName = (id) => PROVIDER_NAMES[id] || id;

const base64url = (bytes) =>
    btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Le code reçu au retour ne fonctionne qu'avec ce secret, gardé dans l'onglet qui a lancé la connexion.
export async function startOAuth(provider, { link = false } = {}) {
    const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    sessionStorage.setItem(VERIFIER_KEY, verifier);
    // Depuis le profil, on lie un compte au lieu de se connecter
    if (link) sessionStorage.setItem(INTENT_KEY, provider);
    else sessionStorage.removeItem(INTENT_KEY);
    const origin = API_BASE_URL.replace(/\/api\/?$/, '');
    window.location.assign(`${origin}/oauth2/authorization/${provider}?challenge=${base64url(new Uint8Array(hash))}`);
}

const withVerifier = (code) => ({ code, verifier: sessionStorage.getItem(VERIFIER_KEY) || '' });

export const oauthAPI = {
    providers: () => api.get('/auth/oauth/providers'),
    exchange: (code) => api.post('/auth/oauth/exchange', withVerifier(code)),
    link: (code) => api.post('/auth/oauth/link', withVerifier(code)),
};

/** Fournisseur à lier au compte ouvert, ou null pour une simple connexion */
export const linkIntent = () => (localStorage.getItem('token') ? sessionStorage.getItem(INTENT_KEY) : null);

export const forgetOAuth = () => {
    sessionStorage.removeItem(VERIFIER_KEY);
    sessionStorage.removeItem(INTENT_KEY);
};
