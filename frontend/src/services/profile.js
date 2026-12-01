import { useEffect, useSyncExternalStore } from 'react';
import api, { saveSession } from './api';

// Un seul profil en mémoire, partagé par la barre et la page Profil
let state = { profile: null, token: null };
let loading = null;
const listeners = new Set();

function publish(profile) {
    state = { profile, token: localStorage.getItem('token') };
    listeners.forEach((listener) => listener());
    return profile;
}

function load() {
    const token = localStorage.getItem('token');
    if (!token || (state.profile && state.token === token)) return;
    if (loading?.token === token) return;
    loading = { token };
    api.get('/profile')
        .then((response) => publish(response.data))
        .catch(() => {})
        .finally(() => { loading = null; });
}

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export function useProfile() {
    const { profile, token } = useSyncExternalStore(subscribe, () => state);
    useEffect(load, []);
    // Jamais le profil d'une session précédente
    return token === localStorage.getItem('token') ? profile : null;
}

// Réduit et recadre dans le navigateur : envoi léger, et tout format qu'il sait lire convient
async function squarePhoto(file) {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 512, 512);
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 512, 512);
    image.close();
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('invalid_photo'))), 'image/jpeg', 0.9);
    });
}

const updated = (response) => publish(response.data);

export const profileAPI = {
    rename: (displayName) => api.put('/profile', { displayName }).then(updated),
    setPhoto: async (file) => {
        const form = new FormData();
        form.append('photo', await squarePhoto(file), 'photo.jpg');
        return updated(await api.put('/profile/photo', form, { headers: { 'Content-Type': 'multipart/form-data' } }));
    },
    removePhoto: () => api.delete('/profile/photo').then(updated),
    unlink: (provider) => api.delete(`/profile/identities/${provider}`).then(updated),
    // Les autres sessions se ferment ; celle-ci reçoit un nouveau jeton
    changePassword: async (currentPassword, newPassword) => {
        const response = await api.put('/profile/password', { currentPassword, newPassword });
        saveSession(response.data);
        publish(state.profile);
    },
};

const ERRORS = {
    invalid_photo: 'Cette image n’a pas pu être lue. Choisissez une photo JPEG ou PNG.',
    wrong_password: 'Le mot de passe actuel est incorrect',
    no_password: 'Ce compte n’a pas de mot de passe',
    last_sign_in: 'C’est votre seul moyen de connexion, il ne peut pas être retiré',
};

export const getProfileError = (err) => {
    const code = err.response?.data?.error;
    if (ERRORS[code]) return ERRORS[code];
    if (!err.response) return err.isAxiosError ? 'Serveur injoignable, réessayez dans un instant' : ERRORS.invalid_photo;
    return 'La modification n’a pas été enregistrée';
};

// Recharge la page : rien de la session précédente ne reste en mémoire
export function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.assign('/login');
}

export const nameOf = (profile) => profile?.displayName || profile?.username || '';
