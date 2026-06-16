import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  History, MessageSquare, LogOut, 
  AlertCircle, ChevronDown, GraduationCap,
  ThumbsUp, ThumbsDown, Clock, Search, Filter, BarChart3,
  BookOpen, RefreshCw, ShieldCheck, Download, Printer,
  Building, Bell, BellOff
} from 'lucide-react';

export default function FacultyDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('reviews'); // 'reviews', 'facilities'
  const [reviews, setReviews] = useState([]);
  const [facilityTasks, setFacilityTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  
  // Filtering and Searching states
  const [searchTerm, setSearchTerm] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  // Ticketing/Resolution states
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [resolutionStatus, setResolutionStatus] = useState('RESOLVED');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState('');

  // Notification States
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [highlightedFeedbackId, setHighlightedFeedbackId] = useState(null);

  // Derive notifications (pending reviews & tasks)
  const notifications = useMemo(() => {
    const list = [];
    
    // 1. Process reviews that are pending
    reviews.forEach(item => {
      if ((item.status || 'PENDING').toUpperCase() === 'PENDING') {
        list.push({
          id: item.id,
          type: 'reviews',
          subject: item.subject,
          message: `New student review: "${item.subject}" requires review/action.`,
          content: item.content,
          date: item.submissionDate,
          originalItem: item
        });
      }
    });

    // 2. Process facilityTasks that are pending
    facilityTasks.forEach(item => {
      if ((item.status || 'PENDING').toUpperCase() === 'PENDING') {
        list.push({
          id: item.id,
          type: 'facilities',
          subject: item.subject,
          message: `New assigned facility task: "${item.subject}" requires action.`,
          content: item.content,
          date: item.submissionDate,
          originalItem: item
        });
      }
    });

    // Sort by submission date desc
    return list.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [reviews, facilityTasks]);

  const handleNotifClick = (notif) => {
    setIsNotifOpen(false);
    
    // Switch to appropriate tab
    setActiveTab(notif.type);
    
    // Open Resolution Desk with the item
    setSelectedFeedback(notif.originalItem);
    setResolutionStatus(notif.originalItem.status || 'RESOLVED');
    setResolutionNotes(notif.originalItem.resolutionNotes || '');
    
    // Highlight history card
    setHighlightedFeedbackId(notif.id);
    setTimeout(() => {
      setHighlightedFeedbackId(null);
    }, 3000);

    // Scroll card into view
    setTimeout(() => {
      const element = document.getElementById(`feedback-card-${notif.id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (isNotifOpen && !e.target.closest('#faculty-notif-container-div')) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [isNotifOpen]);

  const facultyName = user.faculty?.name || user.fullName || user.username || 'Faculty Member';
  const facultyEmail = user.faculty?.email || user.email || '';
  const facultyDept = user.department?.name || 'Computer Science';

  const fetchFeedbacks = async () => {
    if (!user.faculty?.id) return;
    setLoading(true);
    try {
      // Fetch Course Reviews
      const revRes = await fetch(`http://localhost:8080/api/feedback/faculty/${user.faculty.id}`);
      if (!revRes.ok) throw new Error('Failed to load course reviews');
      const revData = await revRes.json();
      setReviews(revData);

      // Fetch Assigned Facility Tasks
      const facRes = await fetch(`http://localhost:8080/api/feedback/faculty/${user.faculty.id}/assigned-facilities`);
      if (!facRes.ok) throw new Error('Failed to load facility tasks');
      const facData = await facRes.json();
      setFacilityTasks(facData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFeedbacks();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError('');
    try {
      await fetchFeedbacks();
    } catch (err) {
      console.error('Error refreshing feedback list:', err);
    } finally {
      setTimeout(() => {
        setRefreshing(false);
      }, 500);
    }
  };

  // Filter feedbacks
  const filteredFeedbacks = useMemo(() => {
    const activeList = activeTab === 'facilities' ? facilityTasks : reviews;
    return activeList.filter(item => {
      const matchesSearch = 
        item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.content.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSentiment = sentimentFilter === 'ALL' || item.sentiment === sentimentFilter;
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      return matchesSearch && matchesSentiment && matchesStatus;
    });
  }, [reviews, facilityTasks, activeTab, searchTerm, sentimentFilter, statusFilter]);

  // Statistics calculation
  const stats = useMemo(() => {
    const activeList = activeTab === 'facilities' ? facilityTasks : reviews;
    const total = activeList.length;
    let positive = 0;
    let neutral = 0;
    let negative = 0;
    let resolved = 0;
    let totalConf = 0;

    activeList.forEach(item => {
      const s = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (s === 'POSITIVE') positive++;
      else if (s === 'NEGATIVE') negative++;
      else neutral++;

      if (item.status === 'RESOLVED') resolved++;
      totalConf += item.confidence || 0.5;
    });

    const avgConf = total > 0 ? Math.round((totalConf / total) * 100) : 0;
    const resolvedPercentage = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return { total, positive, neutral, negative, resolved, avgConf, resolvedPercentage };
  }, [reviews, facilityTasks, activeTab]);

  // Handle Resolution Update
  const handleUpdateResolution = async (e) => {
    e.preventDefault();
    if (!selectedFeedback) return;

    setUpdateLoading(true);
    setUpdateSuccess('');
    setError('');

    try {
      const response = await fetch(`http://localhost:8080/api/feedback/${selectedFeedback.id}/resolve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: resolutionStatus,
          resolutionNotes: resolutionNotes,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update resolution status');

      setUpdateSuccess('Feedback status updated successfully!');
      
      // Update local state list
      const updateList = (prev) => prev.map(item => {
        if (item.id === selectedFeedback.id) {
          return { ...item, status: resolutionStatus, resolutionNotes: resolutionNotes };
        }
        return item;
      });

      if (activeTab === 'facilities') {
        setFacilityTasks(updateList);
      } else {
        setReviews(updateList);
      }

      // Reset selection details
      setTimeout(() => {
        setSelectedFeedback(null);
        setResolutionNotes('');
        setUpdateSuccess('');
      }, 1000);

    } catch (err) {
      setError(err.message);
    } finally {
      setUpdateLoading(false);
    }
  };

  // CSV Export utility
  const handleExportCSV = () => {
    if (filteredFeedbacks.length === 0) return;
    
    // Header
    let csvContent = "data:text/csv;charset=utf-8,ID,Subject,Content,Sentiment,Status,Resolution Notes,Submission Date\n";
    
    // Rows
    filteredFeedbacks.forEach(row => {
      const notes = row.resolutionNotes ? row.resolutionNotes.replace(/"/g, '""') : "";
      const content = row.content ? row.content.replace(/"/g, '""') : "";
      csvContent += `${row.id},"${row.subject}","${content}",${row.sentiment},${row.status},"${notes}",${row.submissionDate}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const typeLabel = activeTab === 'facilities' ? 'Facility_Tasks' : 'Course_Reviews';
    link.setAttribute("download", `Faculty_${typeLabel}_Report_${facultyName.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // PDF Print utility
  const handlePrintPDF = () => {
    window.print();
  };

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
        return <span className="badge" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'var(--positive)' }}>Resolved</span>;
      case 'IN_PROGRESS':
        return <span className="badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--neutral)' }}>In Progress</span>;
      case 'DISMISSED':
        return <span className="badge" style={{ backgroundColor: 'rgba(100, 116, 139, 0.1)', color: 'var(--text-secondary)' }}>Dismissed</span>;
      default:
        return <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--negative)' }}>Pending</span>;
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

  const getDeadlineStatus = (submissionDateStr, status) => {
    if (!submissionDateStr) return null;
    const submissionDate = new Date(submissionDateStr);
    const now = new Date();
    
    const s = status ? status.toUpperCase() : 'PENDING';
    const daysAllowed = s === 'IN_PROGRESS' ? 4 : 2;
    
    const deadlineDate = new Date(submissionDate.getTime() + daysAllowed * 24 * 60 * 60 * 1000);
    const isOverdue = (s === 'PENDING' || s === 'IN_PROGRESS') && now > deadlineDate;
    
    const diffMs = deadlineDate - now;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    
    return {
      deadlineDate,
      isOverdue,
      daysAllowed,
      diffDays
    };
  };

  const activeList = activeTab === 'facilities' ? facilityTasks : reviews;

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
      <div style={styles.container} className="animate-fade-in print-area">
        {/* Top Navbar */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.logoContainer}>
            <GraduationCap size={28} color="#ffffff" />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={styles.welcomeText}>VoxAcademia</h1>
            <p style={styles.deptText}>Faculty Insights Portal</p>
          </div>
        </div>
        
        <div style={styles.studentProfile}>
          <div style={styles.avatar}>
            {facultyName.substring(0, 2).toUpperCase()}
          </div>
          <div style={styles.profileInfo}>
            <span style={styles.profileName}>Instructor: {facultyName}</span>
            <span style={styles.profileDept}>{facultyDept} Department • {facultyEmail}</span>
          </div>
          {/* Notification Bell */}
          <div id="faculty-notif-container-div" style={styles.notifContainer}>
            <button 
              onClick={() => setIsNotifOpen(!isNotifOpen)} 
              style={styles.bellBtn}
              title="Pending Actions"
              type="button"
            >
              <Bell size={18} />
              {notifications.length > 0 && (
                <span style={styles.badge}>{notifications.length}</span>
              )}
            </button>
            
            {isNotifOpen && (
              <div style={styles.notifDropdown}>
                <div style={styles.notifDropdownHeader}>
                  <span style={styles.notifDropdownTitle}>Pending Actions ({notifications.length})</span>
                </div>
                <div style={styles.notifList}>
                  {notifications.length === 0 ? (
                    <div style={styles.emptyNotifs}>
                      <BellOff size={20} color="var(--text-secondary)" style={{ opacity: 0.5, marginBottom: '6px' }} />
                      <span>No pending actions!</span>
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id} 
                        onClick={() => handleNotifClick(notif)}
                        style={styles.notifItem}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                          <span style={styles.notifSubject}>{notif.subject}</span>
                          <span className={`badge ${notif.type === 'facilities' ? 'badge-neutral' : 'badge-positive'}`} style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                            {notif.type === 'facilities' ? 'Facility' : 'Academic'}
                          </span>
                        </div>
                        <p style={styles.notifMessage}>{notif.message}</p>
                        <div style={styles.notifNotesPreview}>
                          "{(notif.content.length > 60) ? notif.content.substring(0, 60) + '...' : notif.content}"
                        </div>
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

      {/* Tabs Navigation */}
      <div style={styles.tabContainer} className="no-print">
        <button
          onClick={() => {
            setActiveTab('reviews');
            setSelectedFeedback(null);
          }}
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'reviews' ? styles.tabBtnActive : {})
          }}
        >
          <BookOpen size={16} style={{ marginRight: '8px' }} />
          Student Course Reviews
        </button>
        <button
          onClick={() => {
            setActiveTab('facilities');
            setSelectedFeedback(null);
          }}
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'facilities' ? styles.tabBtnActive : {})
          }}
        >
          <Building size={16} style={{ marginRight: '8px' }} />
          Assigned Facility Tasks
        </button>
      </div>

      {/* Stats Cards Section */}
      <div style={styles.statsRow} className="no-print">
        {/* Total Feedback */}
        <div className="card" style={styles.statCard}>
          <div style={styles.statIconWrapper}>
            <History size={20} color="var(--primary)" />
          </div>
          <div style={styles.statContent}>
            <span style={styles.statVal}>{stats.total}</span>
            <span style={styles.statLbl}>{activeTab === 'facilities' ? 'Assigned Facility Tasks' : 'Course Reviews'}</span>
          </div>
        </div>

        {/* Sentiment Outlook */}
        <div className="card" style={styles.statCard}>
          <div style={{ ...styles.statIconWrapper, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
            <BarChart3 size={20} color="var(--positive)" />
          </div>
          <div style={styles.statContent}>
            <div style={styles.sentimentCounts}>
              <span style={{ color: 'var(--positive)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <ThumbsUp size={12} /> {stats.positive}
              </span>
              <span style={{ color: 'var(--neutral)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Clock size={12} /> {stats.neutral}
              </span>
              <span style={{ color: 'var(--negative)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <ThumbsDown size={12} /> {stats.negative}
              </span>
            </div>
            <span style={styles.statLbl}>Sentiments</span>
          </div>
        </div>

        {/* Action Resolution Rate */}
        <div className="card" style={styles.statCard}>
          <div style={{ ...styles.statIconWrapper, backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
            <ShieldCheck size={20} color="var(--accent-purple)" />
          </div>
          <div style={styles.statContent}>
            <span style={styles.statVal}>{stats.resolvedPercentage}%</span>
            <span style={styles.statLbl}>{activeTab === 'facilities' ? `Resolution Rate (${stats.resolved}/${stats.total})` : `Historical Resolution Rate (${stats.resolved}/${stats.total})`}</span>
          </div>
        </div>
      </div>

      <div style={{ ...styles.mainLayout, display: 'grid', gridTemplateColumns: '1.6fr 1.4fr', gap: '24px' }}>
        {/* Left Side: Feedback logs, search and print controls */}
        <div style={styles.logsContainer}>
          <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={styles.historyHeaderRow}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {activeTab === 'facilities' ? (
                    <Building size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                  ) : (
                    <BookOpen size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                  )}
                  <h2 style={styles.cardTitle}>{activeTab === 'facilities' ? 'Assigned Facility Tasks' : 'Student Reviews Directed to You'}</h2>
                </div>
                <div style={{ display: 'flex', gap: '8px' }} className="no-print">
                  <button onClick={handleExportCSV} className="btn-excel" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>
                    <Download size={14} style={{ marginRight: '6px' }} />
                    Export CSV
                  </button>
                  <button onClick={handlePrintPDF} style={styles.refreshBtn} className="btn-refresh">
                    <Printer size={14} />
                    <span>Print Report</span>
                  </button>
                </div>
              </div>
              
              {/* Filter panel */}
              {activeList.length > 0 && (
                <div style={styles.historyControls} className="no-print">
                  <div style={styles.searchBox}>
                    <Search size={14} style={styles.searchIcon} />
                    <input
                      type="text"
                      placeholder="Search courses, feedback comments..."
                      style={styles.searchInput}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  
                  <div style={styles.filterSelectWrapper}>
                    <Filter size={12} style={styles.filterIcon} />
                    <select
                      style={styles.filterSelect}
                      value={sentimentFilter}
                      onChange={(e) => setSentimentFilter(e.target.value)}
                    >
                      <option value="ALL">All Sentiments</option>
                      <option value="POSITIVE">Positive Only</option>
                      <option value="NEUTRAL">Neutral Only</option>
                      <option value="NEGATIVE">Negative Only</option>
                    </select>
                    <ChevronDown size={12} style={{ position: 'absolute', right: '8px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>

                  <div style={styles.filterSelectWrapper}>
                    <ShieldCheck size={12} style={styles.filterIcon} />
                    <select
                      style={styles.filterSelect}
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PENDING">Pending</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="DISMISSED">Dismissed</option>
                    </select>
                    <ChevronDown size={12} style={{ position: 'absolute', right: '8px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>
              )}
            </div>

            {loading && activeList.length === 0 ? (
              <div style={styles.emptyHistory}>
                <span style={{ ...styles.spinner, border: '3px solid rgba(37, 99, 235, 0.1)', borderTopColor: 'var(--primary)', width: '32px', height: '32px' }}></span>
                <p>Loading reviews...</p>
              </div>
            ) : activeList.length === 0 ? (
              <div style={styles.emptyHistory}>
                {activeTab === 'facilities' ? (
                  <Building size={32} color="var(--text-secondary)" style={{ opacity: 0.5 }} />
                ) : (
                  <MessageSquare size={32} color="var(--text-secondary)" style={{ opacity: 0.5 }} />
                )}
                <p>{activeTab === 'facilities' ? 'No campus/facility tasks have been assigned to you.' : 'No student feedback has been submitted for your classes yet.'}</p>
              </div>
            ) : filteredFeedbacks.length === 0 ? (
              <div style={styles.emptyHistory}>
                <Search size={32} color="var(--text-secondary)" style={{ opacity: 0.5 }} />
                <p>No matching reviews found.</p>
              </div>
            ) : (
              <div style={styles.historyScroll}>
                {filteredFeedbacks.map((item) => (
                  <div 
                    key={item.id} 
                    id={`feedback-card-${item.id}`}
                    style={{
                      ...styles.historyCard,
                      border: selectedFeedback?.id === item.id ? '2px solid var(--primary)' : '1px solid var(--border)',
                      backgroundColor: selectedFeedback?.id === item.id ? 'var(--accent-blue-light)' : 'var(--color-surface)',
                      cursor: 'pointer',
                      ...(highlightedFeedbackId === item.id ? styles.highlightedHistoryCard : {})
                    }} 
                    onClick={() => {
                      setSelectedFeedback(item);
                      setResolutionStatus(item.status || 'RESOLVED');
                      setResolutionNotes(item.resolutionNotes || '');
                    }}
                    className="animate-fade-in"
                  >
                    <div style={styles.historyCardHeader}>
                      <div style={styles.historyCardTitle}>
                        <span style={styles.historySubject}>{item.subject}</span>
                        <span style={styles.historyStudent}>Submitted by: {item.studentName} • Department: {item.department || 'N/A'}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        {getSentimentBadge(item.sentiment)}
                        {getResolutionBadge(item.status)}
                      </div>
                    </div>
                    
                    {item.warningSent && (
                      <div style={{
                        padding: '8px 12px',
                        backgroundColor: 'var(--color-negative-bg)',
                        border: '1px solid var(--color-negative-border)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--negative)',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '8px',
                        marginTop: '4px',
                        textAlign: 'left'
                      }}>
                        <AlertCircle size={14} />
                        <span>URGENT WARNING: Action required immediately!</span>
                      </div>
                    )}
                    
                    <p style={styles.historyContent}>"{item.content}"</p>

                    {(() => {
                      const dStatus = getDeadlineStatus(item.submissionDate, item.status);
                      if (!dStatus) return null;
                      
                      const s = item.status ? item.status.toUpperCase() : 'PENDING';
                      if (s === 'RESOLVED' || s === 'DISMISSED') return null;
                      
                      const overdueStyle = {
                        backgroundColor: 'rgba(239, 68, 68, 0.08)',
                        borderColor: 'rgba(239, 68, 68, 0.2)',
                        color: 'var(--negative)',
                      };
                      
                      const urgentStyle = {
                        backgroundColor: 'rgba(245, 158, 11, 0.08)',
                        borderColor: 'rgba(245, 158, 11, 0.2)',
                        color: 'var(--neutral)',
                      };
                      
                      const normalStyle = {
                        backgroundColor: 'rgba(79, 70, 229, 0.08)',
                        borderColor: 'rgba(79, 70, 229, 0.2)',
                        color: 'var(--primary)',
                      };
                      
                      const activeStyle = dStatus.isOverdue 
                        ? overdueStyle 
                        : dStatus.diffDays <= 1 
                          ? urgentStyle 
                          : normalStyle;

                      return (
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid',
                          width: 'fit-content',
                          marginTop: '6px',
                          marginBottom: '8px',
                          textAlign: 'left',
                          transition: 'var(--transition)',
                          ...activeStyle
                        }}>
                          <Clock size={12} />
                          <span>
                            Deadline: {formatDate(dStatus.deadlineDate)} 
                            {dStatus.isOverdue 
                              ? ` (OVERDUE by ${Math.abs(dStatus.diffDays)} days!)` 
                              : ` (${dStatus.diffDays} days remaining${s === 'IN_PROGRESS' ? ' - incl. 2d extension' : ''})`
                            }
                          </span>
                        </div>
                      );
                    })()}



                    {item.resolutionNotes && (
                      <div style={styles.resolutionBox}>
                        <div style={{ fontWeight: '700', fontSize: '0.75rem', color: 'var(--primary)', marginBottom: '2px' }}>Your Action Plan:</div>
                        <p style={{ margin: 0, fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>"{item.resolutionNotes}"</p>
                      </div>
                    )}
                    
                    <div style={styles.historyFooter}>
                      <span style={styles.historyDate}>
                        <Clock size={12} /> {formatDate(item.submissionDate)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFeedback(item);
                          setResolutionStatus(item.status || 'RESOLVED');
                          setResolutionNotes(item.resolutionNotes || '');
                        }}
                        style={styles.actionBtn}
                      >
                        Open Resolution Desk
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Details/Resolution Desk */}
        <div style={styles.resolutionPane}>
          {!selectedFeedback ? (
            <div style={styles.emptyActionCard} className="animate-fade-in">
              <ShieldCheck size={40} color="var(--text-secondary)" style={{ marginBottom: '12px', opacity: 0.6 }} />
              <h3 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                {activeTab === 'facilities' ? 'Resolution Desk' : 'Review Details'}
              </h3>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-secondary)', textAlign: 'center', margin: 0 }}>
                {activeTab === 'facilities' 
                  ? 'Select an assigned facility task from the list to resolve it, update its progress, or write resolution action plan notes.'
                  : 'Select a student review from the list to view detailed sentiment analysis.'}
              </p>
            </div>
          ) : (
            <div className="card animate-fade-in" style={{ padding: '1.5rem' }}>
              <div style={styles.cardHeader}>
                <ShieldCheck size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                <h3 style={styles.cardTitle}>Resolution Desk</h3>
              </div>

              <div style={styles.selectedReviewPreview}>
                <div style={{ fontSize: '0.7rem', fontWeight: '800', color: 'var(--primary)', letterSpacing: '0.05em', marginBottom: '6px' }}>
                  {activeTab === 'facilities' ? 'SELECTED TASK' : 'SELECTED REVIEW'}
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                  {selectedFeedback.subject}
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontStyle: 'italic', margin: '0 0 12px 0', lineHeight: '1.5' }}>
                  "{selectedFeedback.content}"
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.75rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>By: {selectedFeedback.studentName}</span>
                    <span>Date: {formatDate(selectedFeedback.submissionDate)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Dept: {selectedFeedback.department || 'N/A'}</span>
                    <span>Sentiment: {selectedFeedback.sentiment || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {updateSuccess && (
                <div style={styles.successContainer}>
                  {updateSuccess}
                </div>
              )}

              {error && !updateSuccess && (
                <div style={styles.errorContainer}>
                  <AlertCircle size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleUpdateResolution} style={styles.form}>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: '700' }} htmlFor="faculty-status-select">
                    Update Status
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <select
                      id="faculty-status-select"
                      className="form-input"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', appearance: 'none', WebkitAppearance: 'none', paddingRight: '40px' }}
                      value={resolutionStatus}
                      onChange={(e) => setResolutionStatus(e.target.value)}
                      disabled={updateLoading}
                    >
                      <option value="PENDING">Pending (Requires Action)</option>
                      <option value="IN_PROGRESS">In Progress (Investigating / Planning)</option>
                      <option value="RESOLVED">Resolved (Issue Addressed)</option>
                      <option value="DISMISSED">Dismissed (No Action Needed)</option>
                    </select>
                    <ChevronDown size={18} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: '700' }} htmlFor="faculty-resolution-notes-input">
                    Resolution Action Plan & Notes
                  </label>
                  <textarea
                    id="faculty-resolution-notes-input"
                    style={styles.textarea}
                    placeholder={activeTab === 'facilities' ? "Describe actions taken to resolve this classroom or facility issue..." : "Describe pedagogical or course-related action plan or resolutions..."}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    disabled={updateLoading}
                    rows={4}
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 2, height: '38px', fontSize: '0.85rem' }}
                    disabled={updateLoading}
                  >
                    {updateLoading ? <span style={styles.spinner}></span> : 'Update Status'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFeedback(null);
                      setError('');
                    }}
                    className="btn btn-secondary"
                    style={{ flex: 1, height: '38px', fontSize: '0.85rem' }}
                    disabled={updateLoading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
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
    maxWidth: '200px',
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
  tabContainer: {
    display: 'flex',
    gap: '12px',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '2px',
    marginTop: '-8px',
    marginBottom: '8px',
  },
  tabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '10px 16px',
    fontWeight: '600',
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    transition: 'var(--transition)',
  },
  tabBtnActive: {
    color: 'var(--primary)',
    borderBottom: '2px solid var(--primary)',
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
    backgroundColor: 'var(--accent-purple)',
    color: '#ffffff',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 10px rgba(139, 92, 246, 0.15)',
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
    color: 'var(--text-secondary)',
    transition: 'var(--transition)',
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
    gap: '12px',
    fontSize: '0.9rem',
    fontWeight: '700',
    marginBottom: '2px',
  },
  mainLayout: {
    display: 'block',
    width: '100%',
  },
  logsContainer: {
    minHeight: '600px',
    display: 'flex',
    flexDirection: 'column',
  },
  resolutionPane: {
    display: 'flex',
    flexDirection: 'column',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '1.25rem',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '10px',
  },
  cardTitle: {
    fontSize: '1.1rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
    letterSpacing: '-0.01em',
  },
  emptyActionCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '3rem 2rem',
    height: '100%',
    minHeight: '350px',
    backgroundColor: 'var(--card-bg)',
    border: '1px dashed var(--border)',
    borderRadius: 'var(--radius-lg)',
  },
  selectedReviewPreview: {
    backgroundColor: 'var(--color-background)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '12px 14px',
    marginBottom: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
  },
  successContainer: {
    backgroundColor: 'var(--color-positive-bg)',
    border: '1px solid var(--color-positive-border)',
    color: 'var(--positive)',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.875rem',
    textAlign: 'center',
    marginBottom: '1.25rem',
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
    marginBottom: '1.25rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  textarea: {
    width: '100%',
    padding: '0.75rem 1rem',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--card-bg)',
    color: 'var(--text-primary)',
    outline: 'none',
    transition: 'var(--transition)',
    resize: 'none',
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
  historyHeaderRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '14px',
    marginBottom: '14px',
  },
  historyControls: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    width: '100%',
  },
  searchBox: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flex: 3,
  },
  searchIcon: {
    position: 'absolute',
    left: '10px',
    color: 'var(--text-secondary)',
  },
  searchInput: {
    width: '100%',
    padding: '0.45rem 1rem 0.45rem 32px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text)',
    outline: 'none',
    fontSize: '0.825rem',
    transition: 'var(--transition)',
  },
  filterSelectWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flex: 2,
  },
  filterIcon: {
    position: 'absolute',
    left: '10px',
    color: 'var(--text-secondary)',
    pointerEvents: 'none',
  },
  filterSelect: {
    width: '100%',
    padding: '0.45rem 24px 0.45rem 28px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text)',
    outline: 'none',
    fontSize: '0.825rem',
    appearance: 'none',
    WebkitAppearance: 'none',
    cursor: 'pointer',
  },
  emptyHistory: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4rem 2rem',
    flexGrow: 1,
    color: 'var(--text-secondary)',
    fontSize: '0.9rem',
    textAlign: 'center',
    gap: '10px',
  },
  historyScroll: {
    flexGrow: 1,
    overflowY: 'auto',
    maxHeight: '520px',
    paddingRight: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  historyCard: {
    padding: '1.25rem',
    backgroundColor: 'var(--color-surface)',
    borderRadius: 'var(--radius-md)',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    transition: 'var(--transition)',
  },
  historyCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  historyCardTitle: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  historySubject: {
    fontWeight: '800',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
  },
  historyStudent: {
    fontSize: '0.725rem',
    fontWeight: '700',
    color: 'var(--primary)',
  },
  historyContent: {
    fontSize: '0.85rem',
    color: 'var(--text-primary)',
    lineHeight: '1.5',
    margin: 0,
  },
  aiInsightsMini: {
    backgroundColor: 'rgba(139, 92, 246, 0.03)',
    borderRadius: 'var(--radius-sm)',
    padding: '6px 10px',
    border: '1px dashed rgba(139, 92, 246, 0.2)',
    fontSize: '0.725rem',
    color: 'var(--text-secondary)',
  },
  resolutionBox: {
    padding: '8px 12px',
    backgroundColor: 'var(--accent-blue-light)',
    borderLeft: '4px solid var(--primary)',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.8rem',
  },
  historyFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    borderTop: '1px solid var(--border)',
    paddingTop: '8px',
    marginTop: '2px',
  },
  historyDate: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  actionBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary)',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '0.75rem',
    padding: 0,
    outline: 'none',
    textDecoration: 'underline',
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
};
