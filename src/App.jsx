import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import LandingPage from '../pages/LandingPage';
import UploadPage from '../pages/UploadPage';
import ResultPage from '../pages/ResultPage';
import Login from './pages/Login';
import Register from '../components/Register';
import ImageHistory from '../components/ImageHistory';
import { logout } from './services/authService';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const loggedIn = localStorage.getItem('isLoggedIn');
    const storedUsername = localStorage.getItem('username');
    if (loggedIn) {
      setIsAuthenticated(true);
      setUsername(storedUsername);
    }
  }, []);

  const handleLoginSuccess = (loggedInUsername) => {
    setIsAuthenticated(true);
    setUsername(loggedInUsername);
    localStorage.setItem('username', loggedInUsername);
  };

  const handleLogout = async () => {
    try {
      await logout();
      setIsAuthenticated(false);
      setUsername('');
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('username');
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const PrivateRoute = ({ children }) => {
    return isAuthenticated ? children : <Navigate to="/login" />;
  };

  return (
    <Routes>
      <Route path="/" element={<LandingPage username={username} isAuthenticated={isAuthenticated} onLogout={handleLogout} />} />
      <Route path="/login" element={!isAuthenticated ? <Login onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/" />} />
      <Route path="/register" element={<Register onRegisterSuccess={() => <Navigate to="/login" />} />} />
      <Route path="/upload" element={
        <PrivateRoute>
          <UploadPage username={username} isAuthenticated={isAuthenticated} onLogout={handleLogout} />
        </PrivateRoute>
      } />
      <Route path="/result" element={
        <PrivateRoute>
          <ResultPage username={username} isAuthenticated={isAuthenticated} onLogout={handleLogout} />
        </PrivateRoute>
      } />
      <Route path="/history" element={
        <PrivateRoute>
          <ImageHistory username={username} isAuthenticated={isAuthenticated} onLogout={handleLogout} />
        </PrivateRoute>
      } />
    </Routes>
  );
}