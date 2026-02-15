import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

axios.defaults.withCredentials = true;

export const register = async (username, email, password) => {
    try {
        const response = await axios.post(`${API_URL}/register`, {
            username,
            email,
            password
        });
        return response.data;
    } catch (error) {
        throw error.response?.data?.error || 'Registration failed';
    }
};

export const login = async (username, password) => {
    try {
        const response = await axios.post(`${API_URL}/login`, {
            username,
            password
        }, {
            withCredentials: true,
            headers: {
                'Content-Type': 'application/json',
            }
        });
        if (response.data.message === 'Logged in successfully') {
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('username', username);
            return response.data;
        } else {
            throw new Error('Login failed');
        }
    } catch (error) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('username');
        throw error.response?.data?.error || 'Login failed';
    }
};

export const logout = async () => {
    try {
        const response = await axios.get(`${API_URL}/logout`, {
            withCredentials: true,
            headers: {
                'Content-Type': 'application/json',
            }
        });
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('username');
        return response.data;
    } catch (error) {
        throw error.response?.data?.error || 'Logout failed';
    }
};

export const checkAuth = async () => {
    try {
        const response = await axios.get(`${API_URL}/check`, {
            withCredentials: true,
            headers: {
                'Content-Type': 'application/json',
            }
        });
        return response.data.authenticated;
    } catch (error) {
        return false;
    }
};

export const isAuthenticated = () => {
    return localStorage.getItem('isLoggedIn') === 'true';
};

export const getUsername = () => {
    return localStorage.getItem('username');
};

export const getUserImages = async () => {
    try {
        const response = await axios.get(`${API_URL}/user-images`, {
            withCredentials: true,
            headers: {
                'Content-Type': 'application/json',
            }
        });
        return response.data;
    } catch (error) {
        throw error.response?.data?.error || 'Failed to fetch images';
    }
};