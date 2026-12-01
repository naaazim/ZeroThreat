import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom';
import AuthLayout, { Cell, FieldGroup, FormError, PasswordToggle } from '../components/AuthLayout';
import { authAPI, getAuthError, saveSession } from '../services/api';
import { forgetOAuth, linkIntent, oauthAPI, providerName } from '../services/oauth';

const OAUTH_ERRORS = {
    refused: 'Vous avez refusé l’accès, la connexion est annulée',
    unverified: 'Ce compte n’a pas d’email vérifié, choisissez une autre méthode',
    error: 'La connexion externe a échoué, réessayez',
};

function Login({ setIsAuthenticated }) {
    const [formData, setFormData] = useState({ username: '', password: '' });
    const location = useLocation();
    const [params] = useSearchParams();
    // Compte existant avec le même email : le mot de passe confirme la liaison
    const link = location.state?.link;
    const [error, setError] = useState(OAUTH_ERRORS[params.get('oauth')] || '');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await authAPI.login(formData);
            saveSession(response.data);
            let notice;
            if (link) {
                notice = await oauthAPI.link(link.code)
                    .then(() => `${providerName(link.provider)} est maintenant lié à votre compte`)
                    .catch(() => `Vous êtes connecté, mais ${providerName(link.provider)} n’a pas pu être lié`);
                forgetOAuth();
            }
            setIsAuthenticated(true);
            navigate('/dashboard', { state: { notice } });
        } catch (err) {
            setError(getAuthError(err, 'Erreur de connexion'));
        } finally {
            setLoading(false);
        }
    };

    // Refus ou échec pendant une liaison : retour au profil, la session est toujours ouverte
    const outcome = OAUTH_ERRORS[params.get('oauth')];
    if (outcome && linkIntent()) {
        return <Navigate to="/profil" replace state={{ notice: outcome }} />;
    }

    return (
        <AuthLayout
            title={link ? `Lier ${providerName(link.provider)}` : 'Connexion'}
            text={link
                ? 'Un compte existe déjà avec cet email. Connectez-vous avec votre mot de passe pour les lier.'
                : 'Accédez au tableau de bord, lancez un scan ou consultez l’historique'}
            social={!link}
            footer={<>Pas encore de compte ? <Link to="/register">S’inscrire</Link></>}
        >
            <form className="form" onSubmit={handleSubmit}>
                <FormError>{error}</FormError>
                <FieldGroup>
                    <Cell
                        id="username"
                        label="Nom d’utilisateur"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                        autoComplete="username"
                        autoCapitalize="none"
                    />
                    <Cell
                        id="password"
                        label="Mot de passe"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={handleChange}
                        required
                        autoComplete="current-password"
                        action={<PasswordToggle visible={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
                    />
                </FieldGroup>
                <button type="submit" className="button button-main" disabled={loading}>
                    {loading ? 'Connexion en cours' : 'Se connecter'}
                </button>
            </form>
        </AuthLayout>
    );
}

export default Login;
