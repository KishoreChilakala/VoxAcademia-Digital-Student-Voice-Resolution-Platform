import { useState, useEffect } from 'react';
import { GraduationCap, MessageSquare, Sparkles, Sun, Moon } from 'lucide-react';
import Login from './components/Login';
import Register from './components/Register';
import StudentFeedback from './components/StudentFeedback';
import AdminDashboard from './components/AdminDashboard';
import FacultyDashboard from './components/FacultyDashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('login'); // 'login', 'register', 'student', 'admin'
  const [init, setInit] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('voxacademia_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('voxacademia_theme', theme);
  }, [theme]);

  useEffect(() => {
    setInit(true);
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    if (userData.role === 'ADMIN') {
      setCurrentView('admin');
    } else if (userData.role === 'FACULTY') {
      setCurrentView('faculty');
    } else {
      setCurrentView('student');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView('login');
  };

  const navigateToRegister = () => {
    setCurrentView('register');
  };

  const navigateToLogin = () => {
    setCurrentView('login');
  };

  if (!init) {
    return (
      <div style={styles.loaderScreen}>
        <div style={styles.spinner}></div>
      </div>
    );
  }

  return (
    <div style={styles.appWrapper}>
      {/* Global Background Grid Pattern */}
      <div style={styles.bgGrid}></div>
      <div style={styles.bgGradient}></div>

      {/* Floating Theme Toggle Switcher */}
      <button 
        onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')} 
        style={styles.themeToggle}
        title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        aria-label="Toggle theme"
        type="button"
      >
        {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
      </button>

      {/* Animated sentiment blurred blobs */}
      <div style={styles.blob1} className="animate-blob-1"></div>
      <div style={styles.blob2} className="animate-blob-2"></div>
      <div style={styles.blob3} className="animate-blob-3"></div>

      {/* Decorative Floating Theme Icons */}
      <div style={styles.iconWrapper1} className="float-icon-1">
        <GraduationCap size={120} color="var(--primary)" />
      </div>
      <div style={styles.iconWrapper2} className="float-icon-2">
        <MessageSquare size={100} color="var(--accent-teal)" />
      </div>
      <div style={styles.iconWrapper3} className="float-icon-3">
        <Sparkles size={80} color="var(--accent-purple)" />
      </div>

      {/* Main Container */}
      <main style={styles.mainContent}>
        {currentView === 'login' && (
          <Login 
            onLoginSuccess={handleLoginSuccess} 
            onNavigateToRegister={navigateToRegister} 
          />
        )}
        {currentView === 'register' && (
          <Register 
            onRegisterSuccess={navigateToLogin} 
            onNavigateToLogin={navigateToLogin} 
          />
        )}
        {currentView === 'student' && user && (
          <StudentFeedback 
            user={user} 
            onLogout={handleLogout} 
          />
        )}
        {currentView === 'admin' && user && (
          <AdminDashboard 
            user={user} 
            onLogout={handleLogout} 
          />
        )}
        {currentView === 'faculty' && user && (
          <FacultyDashboard 
            user={user} 
            onLogout={handleLogout} 
          />
        )}
      </main>
    </div>
  );
}

const styles = {
  themeToggle: {
    position: 'fixed',
    top: '20px',
    right: '20px',
    zIndex: 9999,
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: 'var(--shadow-md)',
    transition: 'var(--transition)',
    outline: 'none',
  },
  appWrapper: {
    position: 'relative',
    minHeight: '100vh',
    width: '100%',
    overflowX: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--background)',
  },
  // Subtly visible tech grid overlay
  bgGrid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)',
    backgroundSize: '24px 24px',
    opacity: 0.4,
    zIndex: 0,
    pointerEvents: 'none',
  },
  // Smooth, premium background ambient light
  bgGradient: {
    position: 'absolute',
    top: '-10%',
    left: '10%',
    width: '80%',
    height: '60%',
    background: 'radial-gradient(circle, rgba(37, 99, 235, 0.04) 0%, rgba(255, 255, 255, 0) 70%)',
    zIndex: 0,
    pointerEvents: 'none',
  },
  mainContent: {
    position: 'relative',
    zIndex: 1,
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  loaderScreen: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: 'var(--background)',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #cbd5e1',
    borderRadius: '50%',
    borderTopColor: '#2563eb',
    animation: 'spin 1s ease-in-out infinite',
  },
  blob1: {
    position: 'absolute',
    top: '10%',
    left: '15%',
    width: '380px',
    height: '380px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(34, 197, 94, 0.16) 0%, rgba(255, 255, 255, 0) 70%)',
    filter: 'blur(65px)',
    zIndex: 0,
    pointerEvents: 'none',
  },
  blob2: {
    position: 'absolute',
    top: '40%',
    right: '10%',
    width: '450px',
    height: '450px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(37, 99, 235, 0.15) 0%, rgba(255, 255, 255, 0) 70%)',
    filter: 'blur(75px)',
    zIndex: 0,
    pointerEvents: 'none',
  },
  blob3: {
    position: 'absolute',
    bottom: '10%',
    left: '20%',
    width: '420px',
    height: '420px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(139, 92, 246, 0.16) 0%, rgba(255, 255, 255, 0) 70%)',
    filter: 'blur(70px)',
    zIndex: 0,
    pointerEvents: 'none',
  },
  iconWrapper1: {
    position: 'absolute',
    top: '15%',
    right: '8%',
    opacity: 0.08,
    zIndex: 0,
    pointerEvents: 'none',
  },
  iconWrapper2: {
    position: 'absolute',
    bottom: '25%',
    left: '5%',
    opacity: 0.08,
    zIndex: 0,
    pointerEvents: 'none',
  },
  iconWrapper3: {
    position: 'absolute',
    top: '60%',
    left: '45%',
    opacity: 0.07,
    zIndex: 0,
    pointerEvents: 'none',
  },
};
