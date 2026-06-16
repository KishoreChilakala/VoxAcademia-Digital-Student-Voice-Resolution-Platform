import { useState, useEffect, useRef } from 'react';
import { Lock, User, ShieldAlert, GraduationCap, ChevronDown, Eye, EyeOff, UserPlus, Building, ArrowLeft, Sparkles } from 'lucide-react';

export default function Register({ onRegisterSuccess, onNavigateToLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState('STUDENT'); // 'STUDENT' or 'FACULTY'
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState([]);
  const [academicYearId, setAcademicYearId] = useState('');
  const [academicYears, setAcademicYears] = useState([]);
  const [facultyId, setFacultyId] = useState('');
  const [faculties, setFaculties] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch departments, academic years, and faculties on mount
  useEffect(() => {
    const fetchRegistrationData = async () => {
      try {
        const deptResponse = await fetch('http://localhost:8080/api/departments');
        if (!deptResponse.ok) throw new Error('Failed to load departments');
        const deptData = await deptResponse.json();
        setDepartments(deptData);
        if (deptData.length > 0) {
          setDepartmentId(deptData[0].id.toString());
        }

        const yrResponse = await fetch('http://localhost:8080/api/academic-years');
        if (!yrResponse.ok) throw new Error('Failed to load academic years');
        const yrData = await yrResponse.json();
        setAcademicYears(yrData);
        if (yrData.length > 0) {
          setAcademicYearId(yrData[0].id.toString());
        }

        const facResponse = await fetch('http://localhost:8080/api/faculty');
        if (!facResponse.ok) throw new Error('Failed to load faculties');
        const facData = await facResponse.json();
        setFaculties(facData);
      } catch (err) {
        console.error('Error fetching registration options:', err);
      }
    };
    fetchRegistrationData();
  }, []);

  const handleFacultyChange = (e) => {
    const selectedId = e.target.value;
    setFacultyId(selectedId);
    const selectedFac = faculties.find(f => f.id.toString() === selectedId);
    if (selectedFac) {
      setFullName(selectedFac.name);
      setEmail(selectedFac.email);
    } else {
      setFullName('');
      setEmail('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || !confirmPassword.trim() || !fullName.trim() || !email.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    // Password strength validation: at least 8 chars, uppercase, lowercase, number, special character
    const uppercaseRegex = /[A-Z]/;
    const lowercaseRegex = /[a-z]/;
    const numberRegex = /[0-9]/;
    const specialCharRegex = /[!@#$%^&*(),.?":{}|<>]/;

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (!uppercaseRegex.test(password)) {
      setError('Password must contain at least one uppercase letter');
      return;
    }
    if (!lowercaseRegex.test(password)) {
      setError('Password must contain at least one lowercase letter');
      return;
    }
    if (!numberRegex.test(password)) {
      setError('Password must contain at least one number');
      return;
    }
    if (!specialCharRegex.test(password)) {
      setError('Password must contain at least one special character');
      return;
    }

    if (role === 'STUDENT') {
      if (!rollNumber.trim()) {
        setError('Please enter your roll number');
        return;
      }
      if (!departmentId) {
        setError('Please select a department');
        return;
      }
      if (!academicYearId) {
        setError('Please select an academic year');
        return;
      }
    } else {
      if (!facultyId.trim()) {
        setError('Please enter your Faculty ID');
        return;
      }
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const payload = {
        username,
        password,
        role,
        fullName,
        email,
      };

      if (role === 'STUDENT') {
        payload.rollNumber = rollNumber;
        payload.departmentId = departmentId;
        payload.academicYearId = academicYearId;
      } else {
        payload.facultyId = facultyId;
      }

      const response = await fetch('http://localhost:8080/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      setSuccess('Account created! Redirecting to login...');
      setTimeout(() => {
        onRegisterSuccess();
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container} className="animate-fade-in">
      <div className="login-layout" style={{ alignItems: 'center' }}>
        
        {/* Left Side Feature Cards */}
        <div className="illustration-panel" style={styles.sidePanel}>
          <h3 style={styles.sidePanelTitle}>VoxAcademia Features</h3>
          <p style={styles.sidePanelSubtitle}>Discover the tools designed to amplify student voices.</p>
          
          <div style={styles.featureCardsList}>
            <div className="card" style={styles.featureCard}>
              <div style={styles.featureIconWrapper}>
                <img src="/sentiment_icon.png" alt="AI Sentiment" style={styles.featureIconImage} />
              </div>
              <div>
                <h4 style={styles.featureTitle}>AI Sentiment Analysis</h4>
                <p style={styles.featureDesc}>Real-time NLP categorizes responses as positive, negative, or neutral automatically.</p>
              </div>
            </div>

            <div className="card" style={styles.featureCard}>
              <div style={styles.featureIconWrapper}>
                <img src="/facilities_icon.png" alt="Facilities Feedback" style={styles.featureIconImage} />
              </div>
              <div>
                <h4 style={styles.featureTitle}>Facilities Feedback</h4>
                <p style={styles.featureDesc}>Directly report classroom, lab, and infrastructure concerns to department managers.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Center Registration Card */}
        <div style={styles.leftColWrapper}>
          <div style={styles.card}>
            <div style={styles.header}>
              <div style={styles.logoContainer}>
                <UserPlus size={32} color="#ffffff" />
              </div>
              <h2 style={styles.title}>Account Registration</h2>
              <p style={styles.subtitle}>Create an account to access the sentiment system</p>
            </div>

            {error && (
              <div style={styles.errorContainer}>
                <ShieldAlert size={18} style={{ marginRight: '8px', flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div style={styles.successContainer}>
                <span>{success}</span>
              </div>
            )}

            {/* Role Tab Selector */}
            <div style={{ ...styles.tabContainer, marginBottom: '1.25rem' }}>
              <button 
                type="button"
                onClick={() => {
                  setRole('STUDENT');
                  setError('');
                }}
                style={{
                  ...styles.tabBtn,
                  ...(role === 'STUDENT' ? styles.tabBtnActive : {})
                }}
              >
                <GraduationCap size={14} style={{ marginRight: '4px' }} />
                Student
              </button>
              <button 
                type="button"
                onClick={() => {
                  setRole('FACULTY');
                  setError('');
                }}
                style={{
                  ...styles.tabBtn,
                  ...(role === 'FACULTY' ? styles.tabBtnActive : {})
                }}
              >
                <User size={14} style={{ marginRight: '4px' }} />
                Faculty
              </button>
            </div>

            <form onSubmit={handleSubmit} style={styles.form}>
              {role === 'STUDENT' ? (
                <>
                  <div className="form-group animate-fade-in">
                    <label className="form-label" htmlFor="rollNumber">Roll Number (Registration ID)</label>
                    <div style={styles.inputContainer}>
                      <Building size={18} style={styles.inputIcon} />
                      <input
                        id="rollNumber"
                        type="text"
                        className="form-input"
                        style={styles.inputWithIcon}
                        placeholder="Enter your Student Roll Number"
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="email">Email Address</label>
                    <div style={styles.inputContainer}>
                      <User size={18} style={styles.inputIcon} />
                      <input
                        id="email"
                        type="email"
                        className="form-input"
                        style={styles.inputWithIcon}
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fullName">Full Name</label>
                    <div style={styles.inputContainer}>
                      <User size={18} style={styles.inputIcon} />
                      <input
                        id="fullName"
                        type="text"
                        className="form-input"
                        style={styles.inputWithIcon}
                        placeholder="Enter your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={loading}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group animate-fade-in">
                    <label className="form-label" htmlFor="faculty-select">Select Faculty Profile</label>
                    <div style={styles.inputContainer}>
                      <Building size={18} style={styles.inputIcon} />
                      <select
                        id="faculty-select"
                        className="form-input"
                        style={{ ...styles.inputWithIcon, appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                        value={facultyId}
                        onChange={handleFacultyChange}
                        disabled={loading || faculties.length === 0}
                      >
                        <option value="">-- Select Faculty Profile --</option>
                        {faculties.map((fac) => (
                          <option key={fac.id} value={fac.id}>
                            {fac.name} ({fac.email})
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={18} style={styles.chevronIcon} />
                    </div>
                  </div>

                  <div className="form-group animate-fade-in">
                    <label className="form-label" htmlFor="fullName">Full Name</label>
                    <div style={styles.inputContainer}>
                      <User size={18} style={styles.inputIcon} />
                      <input
                        id="fullName"
                        type="text"
                        className="form-input"
                        style={{ ...styles.inputWithIcon, backgroundColor: 'var(--color-background)', cursor: 'not-allowed' }}
                        value={fullName}
                        placeholder="Auto-populated from selected profile"
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="form-group animate-fade-in">
                    <label className="form-label" htmlFor="email">Email Address</label>
                    <div style={styles.inputContainer}>
                      <User size={18} style={styles.inputIcon} />
                      <input
                        id="email"
                        type="email"
                        className="form-input"
                        style={{ ...styles.inputWithIcon, backgroundColor: 'var(--color-background)', cursor: 'not-allowed' }}
                        value={email}
                        placeholder="Auto-populated from selected profile"
                        readOnly
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="username">Choose Username</label>
                <div style={styles.inputContainer}>
                  <User size={18} style={styles.inputIcon} />
                  <input
                    id="username"
                    type="text"
                    className="form-input"
                    style={styles.inputWithIcon}
                    placeholder="Select a username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>

              {role === 'STUDENT' && (
                <>
                  <div className="form-group animate-fade-in">
                    <label className="form-label" htmlFor="department">Department</label>
                    <div style={styles.inputContainer}>
                      <Building size={18} style={styles.inputIcon} />
                      <select
                        id="department"
                        className="form-input"
                        style={{ ...styles.inputWithIcon, appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        disabled={loading}
                      >
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={18} style={styles.chevronIcon} />
                    </div>
                  </div>

                  <div className="form-group animate-fade-in">
                    <label className="form-label" htmlFor="academic-year">Studying Year</label>
                    <div style={styles.inputContainer}>
                      <GraduationCap size={18} style={styles.inputIcon} />
                      <select
                        id="academic-year"
                        className="form-input"
                        style={{ ...styles.inputWithIcon, appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                        value={academicYearId}
                        onChange={(e) => setAcademicYearId(e.target.value)}
                        disabled={loading}
                      >
                        {academicYears.map((yr) => (
                          <option key={yr.id} value={yr.id}>
                            {yr.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={18} style={styles.chevronIcon} />
                    </div>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="password">Password</label>
                <div style={styles.inputContainer}>
                  <Lock size={18} style={styles.inputIcon} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    style={{ ...styles.inputWithIcon, paddingRight: '40px' }}
                    placeholder="Choose a password"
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

              <div className="form-group">
                <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
                <div style={styles.inputContainer}>
                  <Lock size={18} style={styles.inputIcon} />
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    className="form-input"
                    style={{ ...styles.inputWithIcon, paddingRight: '40px' }}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeBtn}
                  >
                    {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={styles.submitBtn}
                disabled={loading}
              >
                {loading ? <span style={styles.spinner}></span> : 'Register'}
              </button>
            </form>

            <button onClick={onNavigateToLogin} style={styles.backBtn}>
              <ArrowLeft size={16} style={{ marginRight: '6px' }} />
              Back to Login
            </button>
          </div>
        </div>

        {/* Right Side Feature Cards */}
        <div className="illustration-panel" style={styles.sidePanel}>
          <h3 style={styles.sidePanelTitle}>Academic Quality</h3>
          <p style={styles.sidePanelSubtitle}>Bridging the communication gap between students and coordinators.</p>
          
          <div style={styles.featureCardsList}>
            <div className="card" style={styles.featureCard}>
              <div style={styles.featureIconWrapper}>
                <img src="/alerts_icon.png" alt="Incident Management" style={styles.featureIconImage} />
              </div>
              <div>
                <h4 style={styles.featureTitle}>Incident Management</h4>
                <p style={styles.featureDesc}>Automatic escalation and detection of negative feedback trends in real-time.</p>
              </div>
            </div>

            <div className="card" style={styles.featureCard}>
              <div style={styles.featureIconWrapper}>
                <img src="/resolutions_icon.png" alt="Continuous Upgrades" style={styles.featureIconImage} />
              </div>
              <div>
                <h4 style={styles.featureTitle}>Continuous Upgrades</h4>
                <p style={styles.featureDesc}>Faculty members resolve student issues directly, recording concrete action notes.</p>
              </div>
            </div>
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
    justifyContent: 'center',
    gap: '12px',
  },
  sidePanel: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: '2rem',
    textAlign: 'left',
    maxWidth: '380px',
  },
  sidePanelTitle: {
    fontSize: '1.2rem !important',
    fontWeight: '800 !important',
    color: 'var(--text-primary)',
    marginBottom: '8px',
  },
  sidePanelSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginBottom: '24px',
    lineHeight: '1.4',
  },
  featureCardsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    width: '100%',
  },
  featureCard: {
    display: 'flex',
    gap: '16px',
    alignItems: 'flex-start',
    padding: '1.25rem !important',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    transition: 'var(--transition)',
  },
  featureIconWrapper: {
    width: '48px',
    height: '48px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--color-background)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    border: '1px solid var(--border)',
    overflow: 'hidden',
  },
  featureIconImage: {
    width: '32px',
    height: '32px',
    objectFit: 'contain',
  },
  featureTitle: {
    fontSize: '0.875rem !important',
    fontWeight: '700 !important',
    color: 'var(--text-primary)',
    marginBottom: '4px',
  },
  featureDesc: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.45',
    margin: 0,
  },
  card: {
    backgroundColor: 'var(--card-bg)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-xl)',
    boxShadow: 'var(--shadow-xl)',
    width: '100%',
    padding: '2.5rem',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '2rem',
    textAlign: 'center',
  },
  logoContainer: {
    backgroundColor: 'var(--primary)',
    padding: '12px',
    borderRadius: 'var(--radius-lg)',
    boxShadow: '0 8px 16px rgba(37, 99, 235, 0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '800',
    letterSpacing: '-0.025em',
    color: 'var(--text-primary)',
    marginBottom: '0.25rem',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
  },
  errorContainer: {
    backgroundColor: 'var(--color-negative-bg)',
    border: '1px solid var(--color-negative-border)',
    color: 'var(--negative)',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.875rem',
    display: 'flex',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  successContainer: {
    backgroundColor: 'var(--color-positive-bg)',
    border: '1px solid var(--color-positive-border)',
    color: 'var(--positive)',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.875rem',
    textAlign: 'center',
    marginBottom: '1.5rem',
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
    pointerEvents: 'none',
  },
  chevronIcon: {
    position: 'absolute',
    right: '12px',
    color: 'var(--text-secondary)',
    pointerEvents: 'none',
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
    marginTop: '0.5rem',
    height: '46px',
  },
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontWeight: '500',
    fontSize: '0.875rem',
    cursor: 'pointer',
    marginTop: '1.5rem',
    transition: 'var(--transition)',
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
  customSelectTrigger: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    padding: '0.75rem 1rem',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--card-bg)',
    transition: 'var(--transition)',
  },
  customSelectDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    width: '100%',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-xl)',
    zIndex: 1000,
    marginTop: '6px',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '280px',
    animation: 'fadeIn 0.15s ease-out forwards',
  },
  searchBarContainer: {
    padding: '8px',
    borderBottom: '1px solid var(--border)',
    backgroundColor: 'var(--color-background)',
  },
  dropdownSearchInput: {
    width: '100%',
    padding: '6px 10px',
    fontSize: '0.85rem',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border)',
  },
  dropdownList: {
    overflowY: 'auto',
    maxHeight: '200px',
    display: 'flex',
    flexDirection: 'column',
  },
  dropdownItem: {
    padding: '10px 12px',
    cursor: 'pointer',
    textAlign: 'left',
    borderBottom: '1px solid var(--border)',
    transition: 'background-color 0.15s ease',
  },
  noResults: {
    padding: '16px',
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '0.85rem',
  },
};
