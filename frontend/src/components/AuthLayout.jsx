import { Link } from 'react-router-dom';
import { useLiquidGlass } from '../motion/useLiquidGlass';
import NetworkField from './NetworkField';
import SocialLogin from './SocialLogin';
import ThemeToggle from './ThemeToggle';

function AuthLayout({ title, text, legal, children, footer, social = true, wide = false }) {
    const brandRef = useLiquidGlass({ strength: 40, edge: 8 });

    return (
        <div className="auth">
            <NetworkField className="auth-field" />
            <header className="auth-top">
                <Link to="/" className="brand auth-brand glass" ref={brandRef}>
                    <span className="brand-mark" aria-hidden="true"><img src="/logo.png" alt="" /></span>
                    ZeroThreat
                </Link>
                <ThemeToggle className="glass" />
            </header>
            <main className={`auth-card glass glass-thick${wide ? ' is-wide' : ''}`}>
                <h1>{title}</h1>
                <p>{text}</p>
                {social && (
                    <>
                        <SocialLogin />
                        <div className="or">ou</div>
                    </>
                )}
                <div className={social ? undefined : 'auth-alone'}>{children}</div>
                <p className="auth-switch">{footer}</p>
                {legal && <p className="note auth-legal">{legal}</p>}
            </main>
        </div>
    );
}

/** Champs réunis dans un même bloc, sur une ou deux colonnes */
export function FieldGroup({ columns = 1, children }) {
    return <div className={`field-group${columns === 2 ? ' is-double' : ''}`}>{children}</div>;
}

// Le libellé occupe le champ, puis remonte dès qu'on écrit
export function Cell({ label, action, id, invalid, hintId, ...input }) {
    return (
        <div className={`cell${invalid ? ' is-invalid' : ''}${action ? ' has-action' : ''}`}>
            <input
                id={id}
                placeholder=" "
                aria-invalid={invalid || undefined}
                aria-describedby={hintId}
                {...input}
            />
            <label htmlFor={id}>{label}</label>
            {action}
        </div>
    );
}

export function PasswordToggle({ visible, onToggle }) {
    return (
        <button
            type="button"
            className="link-button"
            onClick={onToggle}
            aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        >
            {visible ? 'Masquer' : 'Afficher'}
        </button>
    );
}

export function FormError({ children }) {
    return children ? <p className="alert" role="alert">{children}</p> : null;
}

export default AuthLayout;
