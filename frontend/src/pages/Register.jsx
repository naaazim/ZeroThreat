import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthLayout, { Cell, FieldGroup, FormError, PasswordToggle } from '../components/AuthLayout';
import { authAPI, getAuthError, saveSession } from '../services/api';

function Register({ setIsAuthenticated }) {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    // Un champ n'est signalé qu'une fois quitté, pour ne pas reprocher une saisie en cours
    const [left, setLeft] = useState({});
    const handleBlur = (e) => setLeft((previous) => ({ ...previous, [e.target.name]: e.target.value !== '' }));

    const problems = {
        username: left.username && formData.username.length < 3 && 'Nom d’utilisateur : 3 caractères minimum',
        email: left.email && !/^\S+@\S+$/.test(formData.email) && 'Cet email semble incomplet',
        password: left.password && formData.password.length < 6 && 'Mot de passe : 6 caractères minimum',
        confirmPassword: left.confirmPassword && formData.confirmPassword !== formData.password
            && 'Les mots de passe ne correspondent pas',
    };
    const problem = Object.values(problems).find(Boolean);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Les mots de passe ne correspondent pas');
            return;
        }

        setLoading(true);

        try {
            const response = await authAPI.register({
                username: formData.username,
                email: formData.email,
                password: formData.password,
            });
            saveSession(response.data);
            setIsAuthenticated(true);
            navigate('/dashboard');
        } catch (err) {
            setError(getAuthError(err, "Erreur lors de l'inscription"));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            wide
            title="Créer votre compte"
            text="Lancez des scans et suivez les vulnérabilités de vos serveurs"
            legal="Scannez uniquement vos systèmes, ou ceux pour lesquels vous avez une autorisation écrite."
            footer={<>Déjà un compte ? <Link to="/login">Se connecter</Link></>}
        >
            <form className="form" onSubmit={handleSubmit}>
                <FormError>{error}</FormError>
                <div>
                    <FieldGroup columns={2}>
                        <Cell
                            id="username"
                            label="Nom d’utilisateur"
                            name="username"
                            value={formData.username}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            invalid={Boolean(problems.username)}
                            hintId="register-hint"
                            required
                            autoComplete="username"
                            autoCapitalize="none"
                        />
                        <Cell
                            id="email"
                            label="Email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            invalid={Boolean(problems.email)}
                            hintId="register-hint"
                            required
                            autoComplete="email"
                        />
                        <Cell
                            id="password"
                            label="Mot de passe"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            value={formData.password}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            invalid={Boolean(problems.password)}
                            hintId="register-hint"
                            required
                            autoComplete="new-password"
                            action={<PasswordToggle visible={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
                        />
                        <Cell
                            id="confirmPassword"
                            label="Confirmer"
                            name="confirmPassword"
                            type={showPassword ? 'text' : 'password'}
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            invalid={Boolean(problems.confirmPassword)}
                            hintId="register-hint"
                            required
                            autoComplete="new-password"
                        />
                    </FieldGroup>
                    <p id="register-hint" className={problem ? 'field-hint is-error' : 'field-hint'} aria-live="polite">
                        {problem || '3 caractères minimum pour le nom, 6 pour le mot de passe'}
                    </p>
                </div>
                <button type="submit" className="button button-main" disabled={loading}>
                    {loading ? 'Inscription en cours' : 'S’inscrire'}
                </button>
            </form>
        </AuthLayout>
    );
}

export default Register;
