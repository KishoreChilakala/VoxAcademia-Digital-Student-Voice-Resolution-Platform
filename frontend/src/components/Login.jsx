import { useState } from 'react';
import { LogIn, Lock, User, GraduationCap, ShieldAlert, Eye, EyeOff } from 'lucide-react';

export default function Login({ onLoginSuccess, onNavigateToRegister }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginType, setLoginType] = useState('student'); // 'student', 'faculty', 'admin'

  const handleLogin = async (role) => {
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      if (role === 'ADMIN' && data.role !== 'ADMIN') {
        throw new Error('This account is not authorized as Admin');
      }
      if (role === 'STUDENT' && data.role !== 'STUDENT') {
        throw new Error('This account is not authorized as Student');
      }
      if (role === 'FACULTY' && data.role !== 'FACULTY') {
        throw new Error('This account is not authorized as Faculty');
      }

      onLoginSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loginType === 'admin') {
      handleLogin('ADMIN');
    } else if (loginType === 'faculty') {
      handleLogin('FACULTY');
    } else {
      handleLogin('STUDENT');
    }
  };

  return (
    <div style={styles.container} className="animate-fade-in">
      <div className="login-layout">
        {/* Left Illustration Card: Student Sentiment */}
        <div className="illustration-panel">
          <div className="illustration-box float-icon-1">
            <img 
              src="/student_sentiment.png" 
              alt="Student Sentiment Analysis" 
              className="illustration-img"
            />
          </div>
        </div>

        {/* Middle Column: Form & Demo block wrapper */}
        <div style={styles.leftColWrapper}>
          {/* Form Card */}
          <div style={styles.card}>
            <div style={styles.header}>
              <div style={styles.logoTitleRow}>
                <div style={styles.logoContainerSmall}>
                  <GraduationCap size={22} color="#ffffff" />
                </div>
                <h2 style={styles.titleInline}>VoxAcademia</h2>
              </div>
              <p style={styles.subtitle}>"Empowering student voices, inspiring academic excellence."</p>
            </div>

            {/* Role Tab Selector */}
            <div style={styles.tabContainer}>
              <button 
                type="button"
                onClick={() => {
                  setLoginType('student');
                  setError('');
                }}
                style={{
                  ...styles.tabBtn,
                  ...(loginType === 'student' ? styles.tabBtnActive : {})
                }}
              >
                <GraduationCap size={14} style={{ marginRight: '4px' }} />
                Student
              </button>
              <button 
                type="button"
                onClick={() => {
                  setLoginType('faculty');
                  setError('');
                }}
                style={{
                  ...styles.tabBtn,
                  ...(loginType === 'faculty' ? styles.tabBtnActive : {})
                }}
              >
                <User size={14} style={{ marginRight: '4px' }} />
                Faculty
              </button>
              <button 
                type="button"
                onClick={() => {
                  setLoginType('admin');
                  setError('');
                }}
                style={{
                  ...styles.tabBtn,
                  ...(loginType === 'admin' ? styles.tabBtnActive : {})
                }}
              >
                <LogIn size={14} style={{ marginRight: '4px' }} />
                Admin
              </button>
            </div>

            {error && (
              <div style={{ ...styles.errorContainer, marginTop: '1rem' }}>
                <ShieldAlert size={18} style={{ marginRight: '8px', flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              <div className="form-group" style={{ marginBottom: '1rem', marginTop: '1rem' }}>
                <label className="form-label" style={{ marginBottom: '0.25rem', fontSize: '0.825rem' }} htmlFor="username">Username or Email</label>
                <div style={styles.inputContainer}>
                  <User size={18} style={styles.inputIcon} />
                  <input
                    id="username"
                    type="text"
                    className="form-input"
                    style={{ ...styles.inputWithIcon, height: '40px', padding: '0.5rem 1rem 0.5rem 40px' }}
                    placeholder="Enter your username or email"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" style={{ marginBottom: '0.25rem', fontSize: '0.825rem' }} htmlFor="password">Password</label>
                <div style={styles.inputContainer}>
                  <Lock size={18} style={styles.inputIcon} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    style={{ ...styles.inputWithIcon, height: '40px', padding: '0.5rem 40px 0.5rem 40px' }}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={styles.eyeBtn}
                  >
                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
              </div>

              {/* Single Adaptive Submit button */}
              <button
                type="submit"
                className="btn btn-primary"
                style={styles.submitBtn}
                disabled={loading}
              >
                {loading ? (
                  <span style={styles.spinner}></span>
                ) : (
                  <>
                    {loginType === 'student' ? (
                      <>
                        <GraduationCap size={18} style={{ marginRight: '8px' }} />
                        Sign In as Student
                      </>
                    ) : loginType === 'faculty' ? (
                      <>
                        <User size={18} style={{ marginRight: '8px' }} />
                        Sign In as Faculty
                      </>
                    ) : (
                      <>
                        <LogIn size={18} style={{ marginRight: '8px' }} />
                        Sign In as Admin
                      </>
                    )}
                  </>
                )}
              </button>
            </form>

            <div style={styles.footer}>
              <p style={styles.footerText}>
                New student or faculty?{' '}
                <button onClick={onNavigateToRegister} style={styles.linkBtn}>
                  Create an account
                </button>
              </p>
            </div>
          </div>

          {/* Quick Demo Credentials Panel below Card */}
          <div style={styles.hintBoxBelow}>
            <div style={styles.hintHeader}>
              <span style={{ fontWeight: '700', fontSize: '0.725rem', color: 'var(--text-primary)' }}>Quick Demo Access</span>
            </div>
            <div style={styles.hintGrid}>
              <div style={styles.hintRow}>
                <span style={styles.roleLabelAdmin}>Admin</span>
                <span style={styles.credText}>admin / admin123</span>
              </div>
              <div style={styles.hintRow}>
                <span style={styles.roleLabelFaculty}>Faculty</span>
                <span style={styles.credText}>teacher / Faculty@123</span>
              </div>
              <div style={styles.hintRow}>
                <span style={styles.roleLabelStudent}>Student</span>
                <span style={styles.credText}>user / User@123</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Illustration Card: Classrooms/Facilities Feedback */}
        <div className="illustration-panel">
          <div className="illustration-box float-icon-2">
            <img 
              src="/facilities_feedback.png" 
              alt="Classrooms and Facilities Feedback" 
              className="illustration-img"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '20px',
  },
  leftColWrapper: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    maxWidth: '420px',
    justifyContent: 'space-between',
    gap: '12px',
  },
  card: {
    backgroundColor: 'var(--card-bg)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-xl)',
    boxShadow: 'var(--shadow-xl)',
    width: '100%',
    padding: '1.5rem 1.75rem',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '1rem',
    textAlign: 'center',
  },
  logoTitleRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    marginBottom: '0.25rem',
  },
  logoContainerSmall: {
    backgroundColor: 'var(--primary)',
    padding: '8px',
    borderRadius: 'var(--radius-md)',
    boxShadow: '0 4px 10px rgba(37, 99, 235, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleInline: {
    fontSize: '1.45rem',
    fontWeight: '800',
    letterSpacing: '-0.02em',
    color: 'var(--text-primary)',
  },
  subtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
  },
  errorContainer: {
    backgroundColor: 'var(--color-negative-bg)',
    border: '1px solid var(--color-negative-border)',
    color: 'var(--negative)',
    padding: '0.625rem 0.875rem',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.8rem',
    display: 'flex',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--text-secondary)',
  },
  inputWithIcon: {
    paddingLeft: '40px',
  },
  eyeBtn: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    outline: 'none',
  },
  submitBtn: {
    width: '100%',
    marginTop: '1.25rem',
    height: '42px',
    fontSize: '0.875rem',
  },
  tabContainer: {
    display: 'flex',
    backgroundColor: 'var(--color-background)',
    padding: '4px',
    borderRadius: 'var(--radius-md)',
    width: '100%',
    marginTop: '0.75rem',
    border: '1px solid var(--border)',
  },
  tabBtn: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px 12px',
    fontWeight: '700',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    transition: 'var(--transition)',
  },
  tabBtnActive: {
    color: 'var(--primary)',
    backgroundColor: 'var(--color-surface)',
    boxShadow: 'var(--shadow-sm)',
  },
  footer: {
    marginTop: '1rem',
    textAlign: 'center',
  },
  footerText: {
    fontSize: '0.825rem',
    color: 'var(--text-secondary)',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary)',
    fontWeight: '600',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline',
  },
  hintBoxBelow: {
    padding: '0.75rem 1.25rem',
    backgroundColor: 'var(--accent-blue-light)',
    border: '1px solid rgba(37, 99, 235, 0.12)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-sm)',
    textAlign: 'center',
    width: '100%',
    animation: 'fadeIn 0.5s ease-out forwards',
  },
  hintHeader: {
    marginBottom: '6px',
    borderBottom: '1px solid rgba(37, 99, 235, 0.1)',
    paddingBottom: '4px',
  },
  hintGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    alignItems: 'center',
  },
  hintRow: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    maxWidth: '240px',
    gap: '12px',
  },
  roleLabelAdmin: {
    width: '70px',
    textAlign: 'center',
    fontSize: '0.675rem',
    fontWeight: '700',
    color: 'var(--primary)',
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    padding: '3px 0',
    borderRadius: 'var(--radius-sm)',
    textTransform: 'uppercase',
    flexShrink: 0,
  },
  roleLabelStudent: {
    width: '70px',
    textAlign: 'center',
    fontSize: '0.675rem',
    fontWeight: '700',
    color: 'var(--accent-teal)',
    backgroundColor: 'rgba(13, 148, 136, 0.1)',
    padding: '3px 0',
    borderRadius: 'var(--radius-sm)',
    textTransform: 'uppercase',
    flexShrink: 0,
  },
  roleLabelFaculty: {
    width: '70px',
    textAlign: 'center',
    fontSize: '0.675rem',
    fontWeight: '700',
    color: 'var(--accent-purple)',
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    padding: '3px 0',
    borderRadius: 'var(--radius-sm)',
    textTransform: 'uppercase',
    flexShrink: 0,
  },
  credText: {
    fontSize: '0.75rem',
    color: 'var(--text-primary)',
    fontFamily: 'monospace',
    fontWeight: '600',
    backgroundColor: 'var(--color-background)',
    padding: '2px 8px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid rgba(37, 99, 235, 0.05)',
  },
  spinner: {
    display: 'inline-block',
    width: '20px',
    height: '20px',
    border: '3px solid rgba(255,255,255,.3)',
    borderRadius: '50%',
    borderTopColor: '#ffffff',
    animation: 'spin 1s ease-in-out infinite',
  },
};
