import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Send, History, MessageSquare, LogOut, CheckCircle, 
  AlertCircle, ChevronDown, GraduationCap, 
  ThumbsUp, ThumbsDown, Clock, Search, Filter, BarChart3,
  BookOpen, Building, RefreshCw, Bell, BellOff
} from 'lucide-react';


export default function StudentFeedback({ user, onLogout }) {
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [history, setHistory] = useState([]);
  const [facultyId, setFacultyId] = useState('');
  const [faculties, setFaculties] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [error, setError] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Notifications states
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState(() => {
    try {
      const stored = localStorage.getItem(`read_notifs_${user.id}`);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });
  const [highlightedFeedbackId, setHighlightedFeedbackId] = useState(null);

  // Derive notifications list from history
  const notifications = useMemo(() => {
    return history
      .filter(item => {
        const s = item.status ? item.status.toUpperCase() : 'PENDING';
        return s !== 'PENDING' || (item.resolutionNotes && item.resolutionNotes.trim().length > 0);
      })
      .map(item => {
        const key = `${item.id}-${item.status}-${item.resolutionNotes ? item.resolutionNotes.trim().length : 0}`;
        const isRead = readNotifIds.includes(key);
        
        let message = '';
        const s = item.status ? item.status.toUpperCase() : 'PENDING';
        if (s === 'RESOLVED') {
          message = `Your reported problem on "${item.subject}" has been Resolved.`;
        } else if (s === 'IN_PROGRESS') {
          message = `Action is being taken on your reported problem on "${item.subject}". Status: In Progress.`;
        } else if (s === 'DISMISSED') {
          message = `Your reported problem on "${item.subject}" has been Dismissed.`;
        } else {
          message = `Action has been taken on your reported problem on "${item.subject}".`;
        }
        
        return {
          id: item.id,
          key,
          subject: item.subject,
          message,
          resolutionNotes: item.resolutionNotes,
          status: item.status,
          date: item.submissionDate,
          isRead
        };
      });
  }, [history, readNotifIds]);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.isRead).length;
  }, [notifications]);

  const handleMarkAsRead = (key) => {
    if (!readNotifIds.includes(key)) {
      const updated = [...readNotifIds, key];
      setReadNotifIds(updated);
      localStorage.setItem(`read_notifs_${user.id}`, JSON.stringify(updated));
    }
  };

  const handleMarkAllAsRead = () => {
    const allKeys = notifications.map(n => n.key);
    const updated = Array.from(new Set([...readNotifIds, ...allKeys]));
    setReadNotifIds(updated);
    localStorage.setItem(`read_notifs_${user.id}`, JSON.stringify(updated));
  };

  const handleNotifClick = (notif) => {
    handleMarkAsRead(notif.key);
    setIsNotifOpen(false);
    
    // Highlight history card
    setHighlightedFeedbackId(notif.id);
    setTimeout(() => {
      setHighlightedFeedbackId(null);
    }, 3000);
    
    // Find and scroll to elements
    const element = document.getElementById(`feedback-card-${notif.id}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (isNotifOpen && !e.target.closest('#notif-container-div')) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [isNotifOpen]);
  
  // New: General Facilities Category State
  const [feedbackType, setFeedbackType] = useState('ACADEMIC'); // 'ACADEMIC', 'GENERAL'
  const GENERAL_CATEGORIES = useMemo(() => [
    "Classroom Maintenance & Furnishings",
    "Lab Equipment & Computer Hardware",
    "Wi-Fi & Campus Internet Connectivity",
    "Library Services & Facilities",
    "Cafeteria, Hygiene & Drinking Water",
    "General Infrastructure & Safety",
    "Other Facilities/Campus Issues"
  ], []);

  const handleFeedbackTypeChange = (type) => {
    setFeedbackType(type);
    setError('');
    setSubmitResult(null);
    if (type === 'GENERAL') {
      setSubject(GENERAL_CATEGORIES[0]);
      setFacultyId('');
    } else {
      setSubject(subjects.length > 0 ? subjects[0].name : '');
      setFacultyId(faculties.length > 0 ? faculties[0].id.toString() : '');
    }
  };

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [historySentiment, setHistorySentiment] = useState('ALL');

  const userDept = user.department?.name || 'Computer Science';

  const fetchSubjects = async (deptId) => {
    try {
      const response = await fetch(`http://localhost:8080/api/subjects/department/${deptId}`);
      if (!response.ok) throw new Error('Failed to load subjects');
      const data = await response.json();
      setSubjects(data);
      if (data.length > 0) {
        setSubject(data[0].name);
      } else {
        setSubject('');
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
    }
  };

  const fetchFaculties = async (deptId) => {
    try {
      const response = await fetch(`http://localhost:8080/api/faculty/department/${deptId}`);
      if (!response.ok) throw new Error('Failed to load faculty');
      const data = await response.json();
      setFaculties(data);
      if (data.length > 0) {
        setFacultyId(data[0].id.toString());
      }
    } catch (err) {
      console.error('Error fetching faculty:', err);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await fetch(`http://localhost:8080/api/feedback/student/${user.id}`);
      if (!response.ok) throw new Error('Failed to load history');
      const data = await response.json();
      setHistory(data);
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory();
      if (user.department?.id) {
        fetchFaculties(user.department.id);
        fetchSubjects(user.department.id);
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchHistory();
      if (user.department?.id) {
        await Promise.all([
          fetchFaculties(user.department.id),
          fetchSubjects(user.department.id)
        ]);
      }
    } catch (err) {
      console.error('Error refreshing dashboard:', err);
    } finally {
      setTimeout(() => {
        setRefreshing(false);
      }, 600);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject) {
      setError('Please select a valid subject. Contact admin if none are available.');
      return;
    }
    if (!content.trim()) {
      setError('Please enter some feedback content.');
      return;
    }

    setError('');
    setSubmitResult(null);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8080/api/feedback/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: user.id.toString(),
          subject,
          content,
          facultyId: feedbackType === 'GENERAL' ? '' : facultyId,
          isAnonymous: isAnonymous.toString(),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Submission failed');

      setSubmitResult(data);
      setContent('');
      setIsAnonymous(false);
      fetchHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };



  // Calculate student feedback stats
  const studentStats = useMemo(() => {
    const total = history.length;
    let positive = 0;
    let neutral = 0;
    let negative = 0;
    let totalConf = 0;
    
    history.forEach(item => {
      const s = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (s === 'POSITIVE') positive++;
      else if (s === 'NEGATIVE') negative++;
      else neutral++;
      totalConf += item.confidence || 0.5;
    });
    
    const avgConf = total > 0 ? Math.round((totalConf / total) * 100) : 0;
    
    return { total, positive, neutral, negative, avgConf };
  }, [history]);

  // Filter history list
  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const matchesSearch = 
        item.subject.toLowerCase().includes(historySearch.toLowerCase()) ||
        item.content.toLowerCase().includes(historySearch.toLowerCase()) ||
        (item.faculty && item.faculty.name.toLowerCase().includes(historySearch.toLowerCase()));
      
      const matchesSentiment = historySentiment === 'ALL' || item.sentiment === historySentiment;
      return matchesSearch && matchesSentiment;
    });
  }, [history, historySearch, historySentiment]);

  const getSentimentBadge = (sentiment) => {
    switch (sentiment) {
      case 'POSITIVE':
        return <span className="badge badge-positive">Positive</span>;
      case 'NEGATIVE':
        return <span className="badge badge-negative">Negative</span>;
      default:
        return <span className="badge badge-neutral">Neutral</span>;
    }
  };

  const getResolutionBadge = (status) => {
    const s = status ? status.toUpperCase() : 'PENDING';
    switch (s) {
      case 'RESOLVED':
        return <span className="badge" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'var(--positive)', marginLeft: '6px' }}>Resolved</span>;
      case 'IN_PROGRESS':
        return <span className="badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--neutral)', marginLeft: '6px' }}>In Progress</span>;
      case 'DISMISSED':
        return <span className="badge" style={{ backgroundColor: 'rgba(100, 116, 139, 0.1)', color: 'var(--text-secondary)', marginLeft: '6px' }}>Dismissed</span>;
      default:
        return <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--negative)', marginLeft: '6px' }}>Pending</span>;
    }
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const characterCount = content.length;
  
  const getFeedbackHelpText = () => {
    if (characterCount === 0) return "Provide details about curriculum, teachers, or classrooms.";
    if (characterCount < 20) return `Type ${20 - characterCount} more characters for detailed evaluation.`;
    return "Great! AI will perform constructive sentiment analysis on your feedback.";
  };

  return (
    <>
      {refreshing && createPortal(
        <div style={styles.refreshOverlay}>
          <div style={styles.refreshSpinnerContainer}>
            <div style={styles.refreshSpinner}></div>
            <p style={{ marginTop: '16px', fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.95rem' }}>Refreshing Dashboard...</p>
          </div>
        </div>,
        document.body
      )}
      <div style={styles.container} className="animate-fade-in">
      {/* Top Navbar */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.logoContainer}>
            <GraduationCap size={28} color="#ffffff" />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={styles.welcomeText}>VoxAcademia</h1>
            <p style={styles.deptText}>Student Insights Portal</p>
          </div>
        </div>
        
        <div style={styles.studentProfile}>
          <div style={styles.avatar}>
            {(user.fullName || user.username).substring(0, 2).toUpperCase()}
          </div>
          <div style={styles.profileInfo}>
            <span style={styles.profileName}>Welcome, {user.fullName || user.username}</span>
            <span style={styles.profileDept}>{userDept} • Studying Year: {user.academicYear?.name || 'N/A'}</span>
          </div>
          {/* Notification Bell */}
          <div id="notif-container-div" style={styles.notifContainer}>
            <button 
              onClick={() => setIsNotifOpen(!isNotifOpen)} 
              style={styles.bellBtn}
              title="Notifications"
              type="button"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={styles.badge}>{unreadCount}</span>
              )}
            </button>
            
            {isNotifOpen && (
              <div style={styles.notifDropdown}>
                <div style={styles.notifDropdownHeader}>
                  <span style={styles.notifDropdownTitle}>Updates ({notifications.length})</span>
                  {unreadCount > 0 && (
                    <button 
                      onClick={handleMarkAllAsRead} 
                      style={styles.markAllBtn}
                      type="button"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>
                <div style={styles.notifList}>
                  {notifications.length === 0 ? (
                    <div style={styles.emptyNotifs}>
                      <BellOff size={20} color="var(--text-secondary)" style={{ opacity: 0.5, marginBottom: '6px' }} />
                      <span>No updates yet.</span>
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.key} 
                        onClick={() => handleNotifClick(notif)}
                        style={{
                          ...styles.notifItem,
                          backgroundColor: notif.isRead ? 'transparent' : 'rgba(37, 99, 235, 0.04)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                          <span style={styles.notifSubject}>{notif.subject}</span>
                          {!notif.isRead && <span style={styles.unreadDot}></span>}
                        </div>
                        <p style={styles.notifMessage}>{notif.message}</p>
                        {notif.resolutionNotes && (
                          <div style={styles.notifNotesPreview}>
                            "{(notif.resolutionNotes.length > 60) ? notif.resolutionNotes.substring(0, 60) + '...' : notif.resolutionNotes}"
                          </div>
                        )}
                        <span style={styles.notifTime}>{formatDate(notif.date)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={handleRefresh} 
            style={styles.refreshBtn} 
            disabled={refreshing}
            title="Refresh Dashboard"
            type="button"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} style={{ marginRight: '6px' }} />
            Refresh
          </button>
          <button onClick={onLogout} style={styles.logoutBtn}>
            <LogOut size={16} style={{ marginRight: '6px' }} />
            Sign Out
          </button>
        </div>
      </header>

      {/* Stats Cards Section */}
      <div style={styles.statsRow}>
        {/* Total Feedback Submitted */}
        <div className="card" style={styles.statCard}>
          <div style={styles.statIconWrapper}>
            <History size={20} color="var(--primary)" />
          </div>
          <div style={styles.statContent}>
            <span style={styles.statVal}>{studentStats.total}</span>
            <span style={styles.statLbl}>Reviews Submitted</span>
          </div>
        </div>

        {/* Sentiment Distribution */}
        <div className="card" style={styles.statCard}>
          <div style={{ ...styles.statIconWrapper, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <BarChart3 size={20} color="var(--positive)" />
          </div>
          <div style={styles.statContent}>
            <div style={styles.sentimentCounts}>
              <span style={{ color: 'var(--positive)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <ThumbsUp size={12} /> {studentStats.positive}
              </span>
              <span style={{ color: 'var(--neutral)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Clock size={12} /> {studentStats.neutral}
              </span>
              <span style={{ color: 'var(--negative)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <ThumbsDown size={12} /> {studentStats.negative}
              </span>
            </div>
            <span style={styles.statLbl}>Sentiment Outlook</span>
          </div>
        </div>


      </div>

      <div style={styles.mainLayout}>
        {/* Left Side: Submit Feedback Form */}
        <div style={styles.formContainer}>
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={styles.cardHeader}>
              <MessageSquare size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
              <h2 style={styles.cardTitle}>Submit Feedback</h2>
            </div>
            
            {error && (
              <div style={styles.errorContainer}>
                <AlertCircle size={18} style={{ marginRight: '8px' }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              {/* Feedback Type Toggle */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Feedback Category</label>
                <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                  <button
                    type="button"
                    onClick={() => handleFeedbackTypeChange('ACADEMIC')}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid ' + (feedbackType === 'ACADEMIC' ? 'var(--primary)' : 'var(--border)'),
                      backgroundColor: feedbackType === 'ACADEMIC' ? 'var(--accent-blue-light)' : 'var(--color-surface)',
                      color: feedbackType === 'ACADEMIC' ? 'var(--primary)' : 'var(--text-secondary)',
                      fontWeight: '700',
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      transition: 'var(--transition)'
                    }}
                  >
                    <BookOpen size={15} />
                    Academic / Instructor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedbackTypeChange('GENERAL')}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid ' + (feedbackType === 'GENERAL' ? 'var(--primary)' : 'var(--border)'),
                      backgroundColor: feedbackType === 'GENERAL' ? 'var(--accent-blue-light)' : 'var(--color-surface)',
                      color: feedbackType === 'GENERAL' ? 'var(--primary)' : 'var(--text-secondary)',
                      fontWeight: '700',
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      transition: 'var(--transition)'
                    }}
                  >
                    <Building size={15} />
                    Classrooms & Facilities
                  </button>
                </div>
              </div>

              {feedbackType === 'ACADEMIC' ? (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="subject-select">Select Subject</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <select
                        id="subject-select"
                        className="form-input"
                        style={{ appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        disabled={loading || subjects.length === 0}
                      >
                        {subjects.length === 0 ? (
                          <option value="">No subjects registered for your department</option>
                        ) : (
                          subjects.map((sub) => (
                            <option key={sub.id} value={sub.name}>
                              {sub.name}
                            </option>
                          ))
                        )}
                      </select>
                      <ChevronDown size={18} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                    </div>
                  </div>

                  {faculties.length > 0 && (
                    <div className="form-group">
                      <label className="form-label" htmlFor="faculty-select">Select Faculty</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <select
                          id="faculty-select"
                          className="form-input"
                          style={{ appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                          value={facultyId}
                          onChange={(e) => setFacultyId(e.target.value)}
                          disabled={loading}
                        >
                          {faculties.map((fac) => (
                            <option key={fac.id} value={fac.id}>
                              {fac.name} ({fac.email})
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={18} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="form-group">
                  <label className="form-label" htmlFor="facility-category-select">Select Issue Category</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <select
                      id="facility-category-select"
                      className="form-input"
                      style={{ appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      disabled={loading}
                    >
                      {GENERAL_CATEGORIES.map((cat, idx) => (
                        <option key={idx} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={18} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="feedback-content">Feedback Comments</label>
                <textarea
                  id="feedback-content"
                  className="form-input"
                  style={styles.textarea}
                  placeholder="Share your thoughts about this subject, syllabus, professor, or classrooms..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  disabled={loading}
                  rows={6}
                />
                <div style={styles.charCountRow}>
                  <span style={{ 
                    color: characterCount >= 20 ? 'var(--positive)' : 'var(--text-secondary)',
                    fontWeight: characterCount >= 20 ? '600' : 'normal'
                  }}>
                    {getFeedbackHelpText()}
                  </span>
                  <span>{characterCount} chars</span>
                </div>
              </div>

              {/* Anonymous Submission Toggle */}
              <div className="form-group animate-fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--color-background)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span style={{ fontSize: '0.825rem', fontWeight: '700', color: 'var(--text-primary)' }}>Submit Anonymously</span>
                  <span style={{ fontSize: '0.725rem', color: 'var(--text-secondary)' }}>Hide your identity on dashboards and log items</span>
                </div>
                <label className="switch-toggle" style={{ position: 'relative', display: 'inline-block', width: '40px', height: '22px', flexShrink: 0 }}>
                  <input 
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                    position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: isAnonymous ? 'var(--primary)' : '#cbd5e1',
                    transition: '0.3s', borderRadius: '34px',
                    display: 'flex', alignItems: 'center'
                  }}>
                    <span style={{
                      height: '16px', width: '16px', left: isAnonymous ? '20px' : '4px', bottom: '3px',
                      backgroundColor: 'white', transition: '0.3s', borderRadius: '50%',
                      position: 'absolute'
                    }}></span>
                  </span>
                </label>
              </div>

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
                    <Send size={16} style={{ marginRight: '8px' }} />
                    Submit Review
                  </>
                )}
              </button>
            </form>

            {/* Instant AI Sentiment Analysis Feedback Card */}
            {submitResult && (
              <div style={styles.resultCard} className="animate-fade-in">
                <div style={styles.resultHeader}>
                  <CheckCircle size={18} color="var(--positive)" style={{ marginRight: '8px' }} />
                  <span style={styles.resultTitle}>AI Analysis Complete</span>
                </div>
                <div style={styles.resultDetails}>
                  <div style={styles.resultRow}>
                    <span style={styles.resultLabel}>Sentiment:</span>
                    {getSentimentBadge(submitResult.sentiment)}
                  </div>



                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Previous Feedback History */}
        <div style={styles.historyContainer}>
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={styles.historyHeaderRow}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <History size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                  <h2 style={styles.cardTitle}>Your Feedback History</h2>
                </div>
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="btn-refresh"
                  title="Refresh History"
                  type="button"
                >
                  <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>
              </div>
              
              {/* Filter panel */}
              {history.length > 0 && (
                <div style={styles.historyControls}>
                  <div style={styles.searchBox}>
                    <Search size={14} style={styles.searchIcon} />
                    <input
                      type="text"
                      placeholder="Search subjects, comments..."
                      style={styles.searchInput}
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                    />
                  </div>
                  
                  <div style={styles.filterSelectWrapper}>
                    <Filter size={12} style={styles.filterIcon} />
                    <select
                      style={styles.filterSelect}
                      value={historySentiment}
                      onChange={(e) => setHistorySentiment(e.target.value)}
                    >
                      <option value="ALL">All Sentiments</option>
                      <option value="POSITIVE">Positive</option>
                      <option value="NEUTRAL">Neutral</option>
                      <option value="NEGATIVE">Negative</option>
                    </select>
                    <ChevronDown size={12} style={{ position: 'absolute', right: '8px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>
              )}
            </div>

            {history.length === 0 ? (
              <div style={styles.emptyHistory}>
                <MessageSquare size={32} color="var(--text-secondary)" style={{ opacity: 0.5 }} />
                <p>No feedback submitted yet. Your reviews will show up here.</p>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div style={styles.emptyHistory}>
                <Search size={32} color="var(--text-secondary)" style={{ opacity: 0.5 }} />
                <p>No search results match your criteria.</p>
              </div>
            ) : (
              <div style={styles.historyScroll}>
                {filteredHistory.map((item) => (
                  <div 
                    key={item.id} 
                    id={`feedback-card-${item.id}`}
                    style={{
                      ...styles.historyCard,
                      ...(highlightedFeedbackId === item.id ? styles.highlightedHistoryCard : {})
                    }} 
                    className="animate-fade-in"
                  >
                    <div style={styles.historyCardHeader}>
                      <div style={styles.historyCardTitle}>
                        <span style={styles.historySubject}>{item.subject}</span>
                        {item.facultyName ? (
                          <span style={styles.historyFaculty}>Instructed by {item.facultyName}</span>
                        ) : item.faculty ? (
                          <span style={styles.historyFaculty}>Instructed by {item.faculty.name}</span>
                        ) : null}
                      </div>
                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        {getSentimentBadge(item.sentiment)}
                        {getResolutionBadge(item.status)}
                      </div>
                    </div>
                    
                    <p style={styles.historyContent}>"{item.content}"</p>

                    {item.resolutionNotes && (
                      <div style={styles.resolutionBox}>
                        <div style={{ fontWeight: '700', fontSize: '0.75rem', color: 'var(--primary)', marginBottom: '2px' }}>Action/Resolution Notes:</div>
                        <p style={{ margin: 0, fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>"{item.resolutionNotes}"</p>
                      </div>
                    )}
                    
                    <div style={styles.historyFooter}>
                      <span style={styles.historyDate}>
                        <Clock size={12} /> {formatDate(item.submissionDate)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </>
  );
}

const styles = {
  notifContainer: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    marginRight: '8px',
  },
  bellBtn: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--border)',
    cursor: 'pointer',
    color: 'var(--color-text)',
    transition: 'var(--transition)',
    outline: 'none',
  },
  badge: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    backgroundColor: 'var(--negative)',
    color: '#ffffff',
    fontSize: '0.7rem',
    fontWeight: '700',
    borderRadius: '50%',
    width: '18px',
    height: '18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 4px rgba(239, 68, 68, 0.3)',
    border: '2px solid var(--color-surface)',
  },
  notifDropdown: {
    position: 'absolute',
    top: '48px',
    right: '0',
    width: '320px',
    maxHeight: '400px',
    backgroundColor: 'var(--card-bg)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-xl)',
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    animation: 'fadeIn 0.2s ease-out forwards',
  },
  notifDropdownHeader: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'var(--color-background)',
  },
  notifDropdownTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  markAllBtn: {
    background: 'none',
    border: 'none',
    fontSize: '0.75rem',
    color: 'var(--primary)',
    fontWeight: '600',
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'none',
    outline: 'none',
    transition: 'var(--transition)',
  },
  notifList: {
    overflowY: 'auto',
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  emptyNotifs: {
    padding: '24px 16px',
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '0.8rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifItem: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border)',
    cursor: 'pointer',
    transition: 'var(--transition)',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  notifSubject: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '220px',
  },
  unreadDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    flexShrink: 0,
    marginTop: '5px',
  },
  notifMessage: {
    margin: 0,
    fontSize: '0.75rem',
    color: 'var(--text-primary)',
    lineHeight: '1.4',
  },
  notifNotesPreview: {
    fontSize: '0.7rem',
    fontStyle: 'italic',
    color: 'var(--text-secondary)',
    padding: '6px 8px',
    backgroundColor: 'var(--color-background)',
    borderRadius: 'var(--radius-sm)',
    marginTop: '4px',
    borderLeft: '2px solid var(--primary)',
  },
  notifTime: {
    fontSize: '0.675rem',
    color: 'var(--text-secondary)',
    marginTop: '4px',
  },
  highlightedHistoryCard: {
    borderColor: 'var(--primary)',
    boxShadow: '0 0 0 3px rgba(37, 99, 235, 0.15)',
    transform: 'scale(1.005)',
  },
  container: {
    padding: '24px',
    maxWidth: '1300px',
    margin: '0 auto',
    minHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '20px',
    borderBottom: '1px solid var(--border)',
    flexWrap: 'wrap',
    gap: '16px',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    minWidth: 0,
    flexShrink: 1,
  },
  logoContainer: {
    width: '46px',
    height: '46px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: '12px',
    boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)',
  },
  welcomeText: {
    fontSize: '1.35rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  deptText: {
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  studentProfile: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  profileInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    marginRight: '12px',
  },
  profileName: {
    fontWeight: '700',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
  },
  profileDept: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    color: '#ffffff',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 10px rgba(37, 99, 235, 0.15)',
  },
  logoutBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.5rem 1rem',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontWeight: '600',
    fontSize: '0.875rem',
    cursor: 'pointer',
    color: 'var(--color-text)',
    transition: 'var(--transition)',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
  },
  statCard: {
    padding: '1.25rem',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    borderRadius: 'var(--radius-lg)',
  },
  statIconWrapper: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    backgroundColor: 'var(--accent-blue-light)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  statContent: {
    display: 'flex',
    flexDirection: 'column',
  },
  statVal: {
    fontSize: '1.5rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  statLbl: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    fontWeight: '600',
  },
  sentimentCounts: {
    display: 'flex',
    gap: '10px',
    fontSize: '1.1rem',
    fontWeight: '700',
    marginBottom: '2px',
  },
  mainLayout: {
    display: 'grid',
    gridTemplateColumns: '1fr 1.3fr',
    gap: '24px',
  },
  formContainer: {
    display: 'flex',
    flexDirection: 'column',
  },
  historyContainer: {
    display: 'flex',
    flexDirection: 'column',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '1.5rem',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '10px',
  },
  cardTitle: {
    fontSize: '1.125rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
  },
  textarea: {
    resize: 'none',
    lineHeight: '1.6',
    borderRadius: 'var(--radius-md)',
  },
  charCountRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.75rem',
    marginTop: '6px',
    color: 'var(--text-secondary)',
  },
  submitBtn: {
    marginTop: '1.25rem',
    height: '46px',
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
    marginBottom: '1rem',
  },
  resultCard: {
    marginTop: '1.5rem',
    backgroundColor: 'var(--color-info-bg)',
    border: '1px solid var(--color-info-border)',
    borderRadius: 'var(--radius-lg)',
    padding: '1.25rem',
    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.05)',
  },
  resultHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  resultTitle: {
    fontWeight: '700',
    fontSize: '0.9rem',
    color: 'var(--primary)',
  },
  resultDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.625rem',
  },
  resultRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.875rem',
  },
  resultLabel: {
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },

  analysisBox: {
    marginTop: '0.5rem',
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text)',
    borderRadius: 'var(--radius-md)',
    padding: '0.875rem',
    border: '1px solid var(--border)',
    fontSize: '0.8rem',
  },
  analysisText: {
    color: 'var(--text-secondary)',
    marginTop: '4px',
    lineHeight: '1.5',
  },
  historyHeaderRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '1.25rem',
  },
  historyControls: {
    display: 'flex',
    gap: '10px',
    width: '100%',
  },
  searchBox: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flexGrow: 2,
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--text-secondary)',
  },
  searchInput: {
    width: '100%',
    padding: '8px 12px 8px 36px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.85rem',
    outline: 'none',
  },
  filterSelectWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flexGrow: 1,
    minWidth: '130px',
  },
  filterIcon: {
    position: 'absolute',
    left: '10px',
    color: 'var(--text-secondary)',
  },
  filterSelect: {
    width: '100%',
    padding: '8px 24px 8px 28px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.85rem',
    appearance: 'none',
    outline: 'none',
    cursor: 'pointer',
  },
  emptyHistory: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '300px',
    textAlign: 'center',
    color: 'var(--text-secondary)',
    fontSize: '0.875rem',
    gap: '12px',
  },
  historyScroll: {
    maxHeight: '580px',
    overflowY: 'auto',
    paddingRight: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  historyCard: {
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: '1.25rem',
    backgroundColor: 'var(--color-surface)',
    transition: 'var(--transition)',
  },
  historyCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '0.75rem',
  },
  historyCardTitle: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  historySubject: {
    fontWeight: '700',
    fontSize: '0.95rem',
    color: 'var(--text-primary)',
  },
  historyFaculty: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  historyContent: {
    fontSize: '0.85rem',
    color: 'var(--text-primary)',
    lineHeight: '1.6',
    marginBottom: '0.75rem',
    padding: '10px',
    backgroundColor: 'var(--background)',
    borderRadius: 'var(--radius-md)',
    borderLeft: '3px solid var(--border)',
  },
  historyFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  historyDate: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  aiToggleBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    background: 'none',
    border: 'none',
    color: 'var(--primary)',
    fontWeight: '600',
    fontSize: '0.75rem',
    cursor: 'pointer',
    padding: 0,
    outline: 'none',
    gap: '2px',
  },
  historyAnalysisBox: {
    marginTop: '0.875rem',
    backgroundColor: 'rgba(139, 92, 246, 0.03)',
    borderRadius: 'var(--radius-md)',
    padding: '0.875rem',
    border: '1px dashed rgba(139, 92, 246, 0.2)',
    fontSize: '0.775rem',
    animation: 'fadeIn 0.25s ease',
  },
  historyAnalysisText: {
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
  },
  spinner: {
    display: 'inline-block',
    width: '18px',
    height: '18px',
    border: '2px solid rgba(255,255,255,.3)',
    borderRadius: '50%',
    borderTopColor: '#ffffff',
    animation: 'spin 1.0s ease-in-out infinite',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '0.5rem 1rem',
    backgroundColor: 'var(--accent-blue-light)',
    border: '1px solid rgba(37, 99, 235, 0.15)',
    borderRadius: 'var(--radius-md)',
    fontWeight: '600',
    fontSize: '0.875rem',
    cursor: 'pointer',
    color: 'var(--primary)',
    transition: 'var(--transition)',
    marginRight: '8px',
  },
  refreshOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    animation: 'fadeIn 0.2s ease-out forwards',
  },
  refreshSpinnerContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 40px',
    backgroundColor: 'var(--color-surface)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-lg)',
    border: '1px solid var(--border)',
  },
  refreshSpinner: {
    width: '42px',
    height: '42px',
    border: '4px solid #cbd5e1',
    borderRadius: '50%',
    borderTopColor: 'var(--primary)',
    animation: 'spin 1s ease-in-out infinite',
  },
  resolutionBox: {
    marginTop: '0.75rem',
    padding: '0.75rem 1rem',
    backgroundColor: 'var(--accent-blue-light)',
    borderLeft: '4px solid var(--primary)',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.8rem',
    animation: 'fadeIn 0.2s ease',
  },
};
