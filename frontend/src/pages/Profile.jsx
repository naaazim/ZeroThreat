import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { Cell, FieldGroup, PasswordToggle } from '../components/AuthLayout';
import MemberHeader from '../components/MemberHeader';
import { PROVIDERS } from '../components/SocialLogin';
import TextLoader from '../components/TextLoader';
import { oauthAPI, startOAuth } from '../services/oauth';
import { getProfileError, nameOf, profileAPI, useProfile } from '../services/profile';

// Suit une action : en cours, message de réussite ou d'erreur
function useAction() {
    const [status, setStatus] = useState({});
    const run = async (action, done) => {
        setStatus({ busy: true });
        try {
            await action();
            setStatus({ done });
            return true;
        } catch (err) {
            setStatus({ error: getProfileError(err) });
            return false;
        }
    };
    return [status, run];
}

function Feedback({ status, hint }) {
    const text = status.error || status.done || hint;
    return <p className={`field-hint${status.error ? ' is-error' : ''}`} aria-live="polite">{text}</p>;
}

function PhotoCard({ profile }) {
    const inputRef = useRef(null);
    const [status, run] = useAction();
    const [over, setOver] = useState(false);

    const send = (file) => {
        if (file) run(() => profileAPI.setPhoto(file), 'Photo enregistrée');
    };

    return (
        <section
            className={`panel photo-card${over ? ' is-over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
            onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files[0]); }}
        >
            <button
                type="button"
                className="photo-button"
                onClick={() => inputRef.current.click()}
                disabled={status.busy}
                aria-label="Changer la photo"
            >
                <Avatar profile={profile} className="avatar-large" />
                <span className="photo-edit" aria-hidden="true">{status.busy ? 'Envoi' : 'Modifier'}</span>
            </button>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="visually-hidden"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => { send(e.target.files[0]); e.target.value = ''; }}
            />
            <h2>{nameOf(profile)}</h2>
            <p className="note">Membre depuis le {new Date(profile.createdAt).toLocaleDateString('fr-FR', { dateStyle: 'long' })}</p>
            <div className="actions">
                <button type="button" className="button button-small" onClick={() => inputRef.current.click()} disabled={status.busy}>
                    {profile.photo ? 'Changer la photo' : 'Ajouter une photo'}
                </button>
                {profile.photo && (
                    <button
                        type="button"
                        className="link-button"
                        disabled={status.busy}
                        onClick={() => run(profileAPI.removePhoto, 'Photo retirée')}
                    >
                        Retirer
                    </button>
                )}
            </div>
            <Feedback status={status} hint="Vous pouvez aussi déposer une image ici" />
        </section>
    );
}

function IdentityPanel({ profile }) {
    const [name, setName] = useState(profile.displayName || '');
    const [status, run] = useAction();
    const changed = name.trim() !== (profile.displayName || '');

    const handleSubmit = (e) => {
        e.preventDefault();
        run(() => profileAPI.rename(name), 'Nom enregistré');
    };

    return (
        <section className="panel">
            <h2>Informations</h2>
            <form onSubmit={handleSubmit}>
                <FieldGroup>
                    <Cell
                        id="display-name"
                        label="Nom affiché"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={60}
                        autoComplete="name"
                    />
                </FieldGroup>
                <dl className="facts">
                    <div><dt>Nom d’utilisateur</dt><dd>{profile.username}</dd></div>
                    <div><dt>Email</dt><dd>{profile.email}</dd></div>
                </dl>
                <div className="panel-end">
                    <Feedback status={status} hint="Le nom d’utilisateur sert à vous connecter, il ne change pas" />
                    <button type="submit" className="button button-main button-small" disabled={!changed || status.busy}>Enregistrer</button>
                </div>
            </form>
        </section>
    );
}

function ProvidersPanel({ profile }) {
    const [available, setAvailable] = useState([]);
    const [status, run] = useAction();
    const onlyWayIn = !profile.passwordSet && profile.providers.length === 1;

    useEffect(() => {
        let active = true;
        oauthAPI.providers().then((response) => active && setAvailable(response.data)).catch(() => {});
        return () => { active = false; };
    }, []);

    return (
        <section className="panel">
            <h2>Comptes liés</h2>
            <ul className="rows">
                {PROVIDERS.map(({ id, name, Logo }) => {
                    const linked = profile.providers.includes(id);
                    return (
                        <li key={id}>
                            <Logo />
                            <span className="row-name">{name}<small>{linked ? 'Lié' : 'Non lié'}</small></span>
                            {linked ? (
                                <button
                                    type="button"
                                    className="button button-small"
                                    disabled={onlyWayIn || status.busy}
                                    onClick={() => run(() => profileAPI.unlink(id), `${name} n’est plus lié`)}
                                >
                                    Délier
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="button button-small"
                                    disabled={!available.includes(id) || status.busy}
                                    onClick={() => startOAuth(id, { link: true })}
                                >
                                    Lier
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
            <Feedback
                status={status}
                hint={onlyWayIn ? 'C’est votre seul moyen de connexion, il ne peut pas être retiré' : `Le compte lié doit utiliser l’adresse ${profile.email}`}
            />
        </section>
    );
}

const EMPTY = { current: '', next: '', confirm: '' };

function PasswordPanel({ profile }) {
    const [values, setValues] = useState(EMPTY);
    const [visible, setVisible] = useState(false);
    const [status, run] = useAction();
    const type = visible ? 'text' : 'password';
    const problem = (values.next && values.next.length < 6 && 'Nouveau mot de passe : 6 caractères minimum')
        || (values.confirm && values.confirm !== values.next && 'Les deux nouveaux mots de passe sont différents');
    const ready = values.current && values.next && values.confirm && !problem;

    const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!ready) return;
        const ok = await run(
            () => profileAPI.changePassword(values.current, values.next),
            'Mot de passe changé, vos autres sessions sont fermées'
        );
        if (ok) setValues(EMPTY);
    };

    if (!profile.passwordSet) {
        return (
            <section className="panel">
                <h2>Mot de passe</h2>
                <p className="panel-text">Ce compte a été créé avec un service externe : il n’a pas de mot de passe.</p>
            </section>
        );
    }

    return (
        <section className="panel">
            <h2>Mot de passe</h2>
            <form onSubmit={handleSubmit}>
                <input type="text" name="username" value={profile.username} autoComplete="username" readOnly hidden />
                <FieldGroup>
                    <Cell
                        id="current"
                        name="current"
                        label="Mot de passe actuel"
                        type={type}
                        value={values.current}
                        onChange={handleChange}
                        autoComplete="current-password"
                        action={<PasswordToggle visible={visible} onToggle={() => setVisible(!visible)} />}
                    />
                    <Cell id="next" name="next" label="Nouveau mot de passe" type={type} value={values.next} onChange={handleChange} maxLength={72} autoComplete="new-password" />
                    <Cell id="confirm" name="confirm" label="Confirmer" type={type} value={values.confirm} onChange={handleChange} maxLength={72} autoComplete="new-password" />
                </FieldGroup>
                <div className="panel-end">
                    <Feedback status={problem ? { error: problem } : status} hint="Vos autres sessions seront fermées" />
                    <button type="submit" className="button button-main button-small" disabled={!ready || status.busy}>Changer</button>
                </div>
            </form>
        </section>
    );
}

function Profile() {
    const profile = useProfile();
    const { state } = useLocation();

    return (
        <>
            <MemberHeader />
            <main className="wrap">
                <div className="page-head"><div><h1>Profil</h1></div></div>
                <div className="stack">
                    {state?.notice && <p className="notice" role="status">{state.notice}</p>}
                    {!profile ? (
                        <TextLoader message="Chargement du profil" />
                    ) : (
                        <div className="profile">
                            <PhotoCard profile={profile} />
                            <div className="profile-main">
                                <IdentityPanel profile={profile} />
                                <ProvidersPanel profile={profile} />
                                <PasswordPanel profile={profile} />
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}

export default Profile;
