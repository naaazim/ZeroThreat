import axios from 'axios';

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add JWT token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Handle authentication errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        // Un 401 sur /auth/* signifie « identifiants refusés » : le formulaire affiche l'erreur.
        const isAuthRequest = error.config?.url?.startsWith('/auth/');
        if (error.response?.status === 401 && !isAuthRequest) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
};

// Messages renvoyés par le backend dans le champ `error`
const AUTH_ERRORS = {
    'Invalid username or password': 'Nom d’utilisateur ou mot de passe incorrect',
    'Username is already taken': 'Ce nom d’utilisateur est déjà pris',
    'Email is already in use': 'Cet email est déjà utilisé',
};

export const getAuthError = (err, fallback) => {
    if (!err.response) return 'Serveur injoignable, réessayez dans un instant';
    return AUTH_ERRORS[err.response.data?.error] || fallback;
};

// Le backend renvoie { token, type, id, username, email }
export const saveSession = ({ token, id, username, email }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ id, username, email }));
};

export const scanAPI = {
    getAll: (page = 0, size = 10) => api.get(`/scans?page=${page}&size=${size}`),
    getById: (id) => api.get(`/scans/${id}`),
    submitResults: (data) => api.post('/scans/results', data),
    launchScan: (target) => api.post('/scans/launch', { target }),
};

export default api;
