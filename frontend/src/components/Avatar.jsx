import { nameOf } from '../services/profile';

function Avatar({ profile, className = '' }) {
    return (
        <span className={`avatar ${className}`} aria-hidden="true">
            {profile?.photo ? <img src={profile.photo} alt="" /> : nameOf(profile).slice(0, 1).toUpperCase()}
        </span>
    );
}

export default Avatar;
