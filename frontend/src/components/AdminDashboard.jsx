import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  TrendingUp, Users, MessageSquare, AlertTriangle, 
  CheckCircle, RefreshCw, LogOut, Search, Filter, 
  Clock, Sparkles, ThumbsUp, ThumbsDown, AlertCircle, 
  ChevronDown, BookOpen, GraduationCap, Building,
  Trash2, FileSpreadsheet, Bell,
  ShieldCheck, Calendar
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend 
} from 'recharts';

export default function AdminDashboard({ onLogout }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tab control
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics', 'management'
  const [analyticsTab, setAnalyticsTab] = useState('academics'); // 'academics', 'facilities'

  // Table search and filter state (Academic tab)
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSentiment, setFilterSentiment] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterYr, setFilterYr] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');
  const [sortBy] = useState('date-desc'); // date-desc, date-asc, confidence-desc, confidence-asc

  // Table search and filter state (Facilities tab)
  const [facSearchTerm, setFacSearchTerm] = useState('');
  const [facFilterSentiment, setFacFilterSentiment] = useState('ALL');
  const [facFilterDept, setFacFilterDept] = useState('ALL');
  const [facFilterStatus, setFacFilterStatus] = useState('ALL');
  const [facFilterDate, setFacFilterDate] = useState('');
  const [facSortBy] = useState('date-desc');

  // Resolution Desk States
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [warningLoading, setWarningLoading] = useState(false);

  // Notification Feed States
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Management State
  const [departmentsList, setDepartmentsList] = useState([]);
  const [academicYearsList, setAcademicYearsList] = useState([]);
  const [facultiesList, setFacultiesList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  
  const [newDeptName, setNewDeptName] = useState('');
  const [newYrName, setNewYrName] = useState('');
  
  const [newFacName, setNewFacName] = useState('');
  const [newFacEmail, setNewFacEmail] = useState('');
  const [newFacDeptId, setNewFacDeptId] = useState('');

  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjDeptId, setNewSubjDeptId] = useState('');
  
  const [managementLoading, setManagementLoading] = useState(false);
  const [managementSuccess, setManagementSuccess] = useState('');
  const [managementError, setManagementError] = useState('');

  // Daily Coordinator States
  const [dailyAssignments, setDailyAssignments] = useState([]);
  const [selectedAssignmentDate, setSelectedAssignmentDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedAssignmentFacultyId, setSelectedAssignmentFacultyId] = useState('');

  const feedbacks = useMemo(() => stats?.feedbacks || [], [stats]);

  // Partition feedbacks
  const academicFeedbacks = useMemo(() => feedbacks.filter(f => f.facultyName !== 'N/A'), [feedbacks]);
  const facilityFeedbacks = useMemo(() => feedbacks.filter(f => f.facultyName === 'N/A'), [feedbacks]);

  // Selected department and its faculties for coordinator assignment
  const selectedDeptObj = useMemo(() => {
    return departmentsList.find(d => d.name === facFilterDept);
  }, [departmentsList, facFilterDept]);

  const departmentFaculties = useMemo(() => {
    if (!selectedDeptObj) return [];
    return facultiesList.filter(fac => fac.department?.id === selectedDeptObj.id);
  }, [facultiesList, selectedDeptObj]);

  const dailyTrackerRows = useMemo(() => {
    if (!selectedDeptObj) return [];

    const datesSet = new Set();
    
    dailyAssignments.forEach(a => {
      datesSet.add(a.assignmentDate);
    });

    const deptFacilityFeedbacks = facilityFeedbacks.filter(f => f.department === selectedDeptObj.name);
    deptFacilityFeedbacks.forEach(f => {
      if (f.submissionDate) {
        datesSet.add(f.submissionDate.slice(0, 10));
      }
    });

    const sortedDates = Array.from(datesSet).sort((a, b) => b.localeCompare(a));

    return sortedDates.map(dateStr => {
      const assignment = dailyAssignments.find(a => a.assignmentDate === dateStr);
      const coordinator = assignment ? assignment.coordinator : null;
      
      const dayFeedbacks = deptFacilityFeedbacks.filter(f => f.submissionDate && f.submissionDate.slice(0, 10) === dateStr);
      
      const total = dayFeedbacks.length;
      let pending = 0;
      let inProgress = 0;
      let resolved = 0;
      let dismissed = 0;
      dayFeedbacks.forEach(f => {
        const s = f.status ? f.status.toUpperCase() : 'PENDING';
        if (s === 'RESOLVED') resolved++;
        else if (s === 'IN_PROGRESS') inProgress++;
        else if (s === 'DISMISSED') dismissed++;
        else pending++;
      });

      return {
        dateStr,
        coordinator,
        total,
        pending,
        inProgress,
        resolved,
        dismissed
      };
    });
  }, [selectedDeptObj, dailyAssignments, facilityFeedbacks]);

  // Compute Academic Statistics Summary
  const academicSummary = useMemo(() => {
    const total = academicFeedbacks.length;
    let positiveCount = 0;
    let neutralCount = 0;
    let negativeCount = 0;
    academicFeedbacks.forEach(item => {
      const s = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (s === 'POSITIVE') positiveCount++;
      else if (s === 'NEGATIVE') negativeCount++;
      else neutralCount++;
    });
    const positivePercent = total > 0 ? Math.round((positiveCount * 100) / total) : 0;
    const neutralPercent = total > 0 ? Math.round((neutralCount * 100) / total) : 0;
    const negativePercent = total > 0 ? Math.round((negativeCount * 100) / total) : 0;

    return { total, positiveCount, neutralCount, negativeCount, positivePercent, neutralPercent, negativePercent };
  }, [academicFeedbacks]);

  // Compute Facility Statistics Summary
  const facilitySummary = useMemo(() => {
    const total = facilityFeedbacks.length;
    let positiveCount = 0;
    let neutralCount = 0;
    let negativeCount = 0;
    facilityFeedbacks.forEach(item => {
      const s = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (s === 'POSITIVE') positiveCount++;
      else if (s === 'NEGATIVE') negativeCount++;
      else neutralCount++;
    });
    const positivePercent = total > 0 ? Math.round((positiveCount * 100) / total) : 0;
    const neutralPercent = total > 0 ? Math.round((neutralCount * 100) / total) : 0;
    const negativePercent = total > 0 ? Math.round((negativeCount * 100) / total) : 0;

    return { total, positiveCount, neutralCount, negativeCount, positivePercent, neutralPercent, negativePercent };
  }, [facilityFeedbacks]);

  // Group Academic feedbacks by studying year for the chart
  const studyingYearStats = useMemo(() => {
    const yearGroups = {};
    academicFeedbacks.forEach(item => {
      const yr = item.studyingYear || 'N/A';
      if (!yearGroups[yr]) {
        yearGroups[yr] = { studyingYear: yr, positive: 0, neutral: 0, negative: 0 };
      }
      const sentiment = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (sentiment === 'POSITIVE') yearGroups[yr].positive++;
      else if (sentiment === 'NEGATIVE') yearGroups[yr].negative++;
      else yearGroups[yr].neutral++;
    });
    return Object.values(yearGroups).sort((a, b) => a.studyingYear.localeCompare(b.studyingYear));
  }, [academicFeedbacks]);

  // Group Facility feedbacks by category for the bar chart
  const facilityCategoryStats = useMemo(() => {
    const catGroups = {};
    facilityFeedbacks.forEach(item => {
      const cat = item.subject || 'Other Facilities/Campus Issues';
      if (!catGroups[cat]) {
        catGroups[cat] = { category: cat, positive: 0, neutral: 0, negative: 0 };
      }
      const sentiment = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (sentiment === 'POSITIVE') catGroups[cat].positive++;
      else if (sentiment === 'NEGATIVE') catGroups[cat].negative++;
      else catGroups[cat].neutral++;
    });
    return Object.values(catGroups).sort((a, b) => a.category.localeCompare(b.category));
  }, [facilityFeedbacks]);

  const fetchNotifications = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/notifications');
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const handleMarkNotifAsRead = async (id) => {
    try {
      const response = await fetch(`http://localhost:8080/api/notifications/${id}/read`, {
        method: 'PUT'
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const handleMarkAllNotifsAsRead = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/notifications/read-all', {
        method: 'PUT'
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  };



  const handleAssignDeptFacilityInCharge = async (deptId, facultyId) => {
    try {
      const response = await fetch(`http://localhost:8080/api/departments/${deptId}/assign-facility-in-charge`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          facultyId: facultyId ? facultyId.toString() : ""
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to assign department coordinator');

      // Refresh everything to reflect bulk-update
      await fetchStats();
    } catch (err) {
      alert(err.message);
    }
  };

  const fetchDailyAssignments = async (deptId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/facility-assignments/department/${deptId}`);
      if (res.ok) {
        const data = await res.json();
        setDailyAssignments(data);
      }
    } catch (err) {
      console.error("Error fetching daily assignments:", err);
    }
  };

  const handleSaveDailyAssignment = async (deptId, date, facultyId) => {
    try {
      const res = await fetch(`http://localhost:8080/api/facility-assignments/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentId: deptId.toString(),
          date,
          facultyId: facultyId ? facultyId.toString() : ""
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save daily assignment');

      await fetchStats();
      await fetchDailyAssignments(deptId);
    } catch (err) {
      alert(err.message);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (selectedDeptObj) {
        fetchDailyAssignments(selectedDeptObj.id);
      } else {
        setDailyAssignments([]);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [selectedDeptObj]);

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8080/api/dashboard/stats');
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard statistics');
      }
      const data = await response.json();
      setStats(data);
      // Synchronize database management lists on refresh
      await fetchManagementData();
      await fetchNotifications();
    } catch (err) {
      console.error('Error fetching admin stats:', err);
      setError(err.message || 'Server connection error. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const fetchManagementData = async () => {
    try {
      const deptRes = await fetch('http://localhost:8080/api/departments');
      if (deptRes.ok) {
        const deptData = await deptRes.json();
        setDepartmentsList(deptData);
        if (deptData.length > 0) {
          if (!newFacDeptId) setNewFacDeptId(deptData[0].id.toString());
          if (!newSubjDeptId) setNewSubjDeptId(deptData[0].id.toString());
        }
      }

      const yrRes = await fetch('http://localhost:8080/api/academic-years');
      if (yrRes.ok) {
        const yrData = await yrRes.json();
        setAcademicYearsList(yrData);
      }

      const facRes = await fetch('http://localhost:8080/api/faculty');
      if (facRes.ok) {
        const facData = await facRes.json();
        setFacultiesList(facData);
      }

      const subjRes = await fetch('http://localhost:8080/api/subjects');
      if (subjRes.ok) {
        const subjData = await subjRes.json();
        setSubjectsList(subjData);
      }
    } catch (err) {
      console.error("Error fetching management lists:", err);
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');

    try {
      const res = await fetch('http://localhost:8080/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDeptName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add department');

      setManagementSuccess(`Department "${data.name}" added successfully!`);
      setNewDeptName('');
      fetchManagementData();
      fetchStats();
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleAddAcademicYear = async (e) => {
    e.preventDefault();
    if (!newYrName.trim()) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');

    try {
      const res = await fetch('http://localhost:8080/api/academic-years', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newYrName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add studying year');

      setManagementSuccess(`Studying Year "${data.name}" added successfully!`);
      setNewYrName('');
      fetchManagementData();
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleAddFaculty = async (e) => {
    e.preventDefault();
    if (!newFacName.trim() || !newFacEmail.trim()) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');

    try {
      const res = await fetch('http://localhost:8080/api/faculty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newFacName.trim(), 
          email: newFacEmail.trim(), 
          departmentId: newFacDeptId 
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add faculty');

      setManagementSuccess(`Faculty "${data.name}" added successfully!`);
      setNewFacName('');
      setNewFacEmail('');
      fetchManagementData();
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubjName.trim() || !newSubjDeptId) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');

    try {
      const res = await fetch('http://localhost:8080/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newSubjName.trim(), 
          departmentId: newSubjDeptId 
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add subject');

      setManagementSuccess(`Subject "${data.name}" added successfully!`);
      setNewSubjName('');
      fetchManagementData();
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleDeleteDepartment = async (id) => {
    if (!window.confirm("Are you sure you want to delete this department?")) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');
    try {
      const res = await fetch(`http://localhost:8080/api/departments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setManagementSuccess("Department deleted successfully!");
        fetchManagementData();
        fetchStats();
      } else {
        const data = await res.json();
        throw new Error(data.message || "Failed to delete department");
      }
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleDeleteAcademicYear = async (id) => {
    if (!window.confirm("Are you sure you want to delete this studying year?")) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');
    try {
      const res = await fetch(`http://localhost:8080/api/academic-years/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setManagementSuccess("Studying year deleted successfully!");
        fetchManagementData();
      } else {
        const data = await res.json();
        throw new Error(data.message || "Failed to delete studying year");
      }
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleDeleteFaculty = async (id) => {
    if (!window.confirm("Are you sure you want to delete this faculty member?")) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');
    try {
      const res = await fetch(`http://localhost:8080/api/faculty/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setManagementSuccess("Faculty member deleted successfully!");
        fetchManagementData();
      } else {
        const data = await res.json();
        throw new Error(data.message || "Failed to delete faculty member");
      }
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm("Are you sure you want to delete this subject?")) return;
    setManagementLoading(true);
    setManagementError('');
    setManagementSuccess('');
    try {
      const res = await fetch(`http://localhost:8080/api/subjects/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setManagementSuccess("Subject deleted successfully!");
        fetchManagementData();
      } else {
        const data = await res.json();
        throw new Error(data.message || "Failed to delete subject");
      }
    } catch (err) {
      setManagementError(err.message);
    } finally {
      setManagementLoading(false);
    }
  };

  const handleDownloadExcel = () => {
    if (sortedFeedbacks.length === 0) {
      alert("No feedback records to export.");
      return;
    }

    const headers = [
      "ID",
      "Department",
      "Studying Year",
      "Subject",
      "Faculty Name",
      "Feedback Content",
      "Sentiment",
      "Submission Date"
    ];

    const csvRows = [headers.join(",")];

    for (const row of sortedFeedbacks) {
      const values = [
        row.id,
        row.department,
        row.studyingYear || 'N/A',
        row.subject,
        row.facultyName || 'N/A',
        row.content,
        row.sentiment,
        formatDate(row.submissionDate)
      ];

      const escapedValues = values.map(val => {
        const strVal = String(val === null || val === undefined ? '' : val);
        if (strVal.includes('"') || strVal.includes(',') || strVal.includes('\n') || strVal.includes('\r')) {
          return `"${strVal.replace(/"/g, '""')}"`;
        }
        return strVal;
      });

      csvRows.push(escapedValues.join(","));
    }

    const csvContent = csvRows.join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Student_Feedbacks_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadFacilityExcel = () => {
    if (sortedFacilityFeedbacks.length === 0) {
      alert("No facility feedback records to export.");
      return;
    }

    const headers = [
      "ID",
      "Department",
      "Issue Category",
      "Feedback Content",
      "Sentiment",
      "Submission Date"
    ];

    const csvRows = [headers.join(",")];

    for (const row of sortedFacilityFeedbacks) {
      const values = [
        row.id,
        row.department,
        row.subject,
        row.content,
        row.sentiment,
        formatDate(row.submissionDate)
      ];

      const escapedValues = values.map(val => {
        const strVal = String(val === null || val === undefined ? '' : val);
        if (strVal.includes('"') || strVal.includes(',') || strVal.includes('\n') || strVal.includes('\r')) {
          return `"${strVal.replace(/"/g, '""')}"`;
        }
        return strVal;
      });

      csvRows.push(escapedValues.join(","));
    }

    const csvContent = csvRows.join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Facility_Feedbacks_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { departmentStats, subjectStats, monthlyTrends } = stats || {
    departmentStats: [],
    subjectStats: [],
    monthlyTrends: []
  };

  // 1. Identify Insights dynamically:
  // Subject with the most negative feedback
  const subjectsWithNegative = subjectStats.filter(s => s.negative > 0);
  const worstSubject = subjectsWithNegative.length > 0 
    ? [...subjectsWithNegative].sort((a, b) => b.negative - a.negative)[0] 
    : null;

  // Subject with the highest positive count
  const bestSubject = subjectStats.length > 0
    ? [...subjectStats].sort((a, b) => b.positive - a.positive)[0]
    : null;

  // Department with the highest negative percentage or count
  const worstDept = departmentStats.length > 0
    ? [...departmentStats].sort((a, b) => {
        const totalA = a.positive + a.neutral + a.negative;
        const totalB = b.positive + b.neutral + b.negative;
        const pctA = totalA > 0 ? (a.negative / totalA) : 0;
        const pctB = totalB > 0 ? (b.negative / totalB) : 0;
        return pctB - pctA;
      })[0]
    : null;

  // 1b. Identify Facility Insights dynamically:
  // Facility category with the most negative feedback
  const facilityCategoriesWithNegative = useMemo(() => facilityCategoryStats.filter(c => c.negative > 0), [facilityCategoryStats]);
  const worstFacilityCategory = useMemo(() => {
    return facilityCategoriesWithNegative.length > 0 
      ? [...facilityCategoriesWithNegative].sort((a, b) => b.negative - a.negative)[0] 
      : null;
  }, [facilityCategoriesWithNegative]);

  // Facility category with the highest positive count
  const bestFacilityCategory = useMemo(() => {
    return facilityCategoryStats.length > 0
      ? [...facilityCategoryStats].sort((a, b) => b.positive - a.positive)[0]
      : null;
  }, [facilityCategoryStats]);

  // Department with the highest negative percentage or count for facility feedbacks
  const facilityDeptStats = useMemo(() => {
    const deptGroups = {};
    facilityFeedbacks.forEach(item => {
      const dept = item.department || 'N/A';
      if (!deptGroups[dept]) {
        deptGroups[dept] = { department: dept, positive: 0, neutral: 0, negative: 0 };
      }
      const sentiment = item.sentiment ? item.sentiment.toUpperCase() : 'NEUTRAL';
      if (sentiment === 'POSITIVE') deptGroups[dept].positive++;
      else if (sentiment === 'NEGATIVE') deptGroups[dept].negative++;
      else deptGroups[dept].neutral++;
    });
    return Object.values(deptGroups);
  }, [facilityFeedbacks]);

  const worstFacilityDept = useMemo(() => {
    return facilityDeptStats.length > 0
      ? [...facilityDeptStats].sort((a, b) => {
          const totalA = a.positive + a.neutral + a.negative;
          const totalB = b.positive + b.neutral + b.negative;
          const pctA = totalA > 0 ? (a.negative / totalA) : 0;
          const pctB = totalB > 0 ? (b.negative / totalB) : 0;
          return pctB - pctA;
        })[0]
      : null;
  }, [facilityDeptStats]);

  if (loading && !stats) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>Loading analytics dashboard...</p>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div style={styles.errorScreen}>
        <AlertCircle size={48} color="var(--negative)" />
        <h2 style={{ marginTop: '16px', fontWeight: '700' }}>Failed to Load Dashboard</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '8px 0 20px', maxWidth: '400px', textAlign: 'center' }}>
          {error}
        </p>
        <button onClick={fetchStats} className="btn btn-primary">
          <RefreshCw size={16} style={{ marginRight: '8px' }} />
          Retry Connection
        </button>
      </div>
    );
  }

  // Filter & Sort academic feedbacks for table list
  const filteredFeedbacks = academicFeedbacks.filter(item => {
    const matchesSearch = 
      item.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.department.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSentiment = filterSentiment === 'ALL' || item.sentiment === filterSentiment;
    const matchesDept = filterDept === 'ALL' || item.department === filterDept;
    const matchesYr = filterYr === 'ALL' || item.studyingYear === filterYr;
    
    // Check status
    const matchesStatus = filterStatus === 'ALL' || (item.status || 'PENDING') === filterStatus;

    // Filter by date
    const matchesDate = !filterDate || (item.submissionDate && item.submissionDate.slice(0, 10) === filterDate);

    return matchesSearch && matchesSentiment && matchesDept && matchesYr && matchesStatus && matchesDate;
  });

  const sortedFeedbacks = [...filteredFeedbacks].sort((a, b) => {
    if (sortBy === 'date-desc') {
      return new Date(b.submissionDate) - new Date(a.submissionDate);
    }
    if (sortBy === 'date-asc') {
      return new Date(a.submissionDate) - new Date(b.submissionDate);
    }
    if (sortBy === 'confidence-desc') {
      return b.confidence - a.confidence;
    }
    if (sortBy === 'confidence-asc') {
      return a.confidence - b.confidence;
    }
    return 0;
  });

  // Filter & Sort facility feedbacks for table list
  const filteredFacilityFeedbacks = facilityFeedbacks.filter(item => {
    const matchesSearch = 
      item.subject.toLowerCase().includes(facSearchTerm.toLowerCase()) ||
      item.content.toLowerCase().includes(facSearchTerm.toLowerCase()) ||
      item.department.toLowerCase().includes(facSearchTerm.toLowerCase());

    const matchesSentiment = facFilterSentiment === 'ALL' || item.sentiment === facFilterSentiment;
    const matchesDept = facFilterDept === 'ALL' || item.department === facFilterDept;

    // Check status
    const matchesStatus = facFilterStatus === 'ALL' || (item.status || 'PENDING') === facFilterStatus;

    // Filter by date
    const matchesDate = !facFilterDate || (item.submissionDate && item.submissionDate.slice(0, 10) === facFilterDate);

    return matchesSearch && matchesSentiment && matchesDept && matchesStatus && matchesDate;
  });

  const sortedFacilityFeedbacks = [...filteredFacilityFeedbacks].sort((a, b) => {
    if (facSortBy === 'date-desc') {
      return new Date(b.submissionDate) - new Date(a.submissionDate);
    }
    if (facSortBy === 'date-asc') {
      return new Date(a.submissionDate) - new Date(b.submissionDate);
    }
    if (facSortBy === 'confidence-desc') {
      return b.confidence - a.confidence;
    }
    if (facSortBy === 'confidence-asc') {
      return a.confidence - b.confidence;
    }
    return 0;
  });

  // Departments list for academic filter dropdown
  const uniqueDepartments = Array.from(new Set(academicFeedbacks.map(f => f.department)));

  // Studying Years list for academic filter dropdown
  const uniqueStudyingYears = Array.from(new Set(academicFeedbacks.map(f => f.studyingYear).filter(Boolean)));

  // Departments list for facility filter dropdown
  const uniqueFacilityDepartments = Array.from(new Set(facilityFeedbacks.map(f => f.department)));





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

  const handleSendReminderWarning = async (feedbackId) => {
    setWarningLoading(true);
    try {
      const response = await fetch(`http://localhost:8080/api/feedback/${feedbackId}/remind`, {
        method: 'POST'
      });
      if (response.ok) {
        const data = await response.json();
        setStats(prev => {
          if (!prev || !prev.feedbacks) return prev;
          const updatedFeedbacks = prev.feedbacks.map(f => {
            if (f.id === feedbackId) {
              return { ...f, warningSent: true };
            }
            return f;
          });
          return { ...prev, feedbacks: updatedFeedbacks };
        });
        
        setSelectedFeedback(prev => {
          if (prev && prev.id === feedbackId) {
            return { ...prev, warningSent: true };
          }
          return prev;
        });
        
        alert("Reminder warning sent successfully to the concerned faculty member!");
      } else {
        alert("Failed to send warning reminder.");
      }
    } catch (err) {
      console.error(err);
      alert("Error sending reminder warning.");
    } finally {
      setWarningLoading(false);
    }
  };

  return (
    <>
      {loading && stats && createPortal(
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
            <h1 style={styles.welcomeText}>VoxAcademia Insights Panel</h1>
            <p style={styles.deptText}>System Administrator</p>
          </div>
        </div>
        <div style={styles.headerRight} className="no-print">
          {/* Notification Bell */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)} 
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.5rem',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                transition: 'var(--transition)',
                height: '38px',
                width: '38px',
                marginRight: '8px'
              }}
              title="System Alerts"
              type="button"
            >
              <Bell size={18} />
              {notifications.filter(n => !n.read).length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  backgroundColor: 'var(--negative)',
                  color: 'white',
                  borderRadius: '50%',
                  minWidth: '16px',
                  height: '16px',
                  padding: '2px 4px',
                  fontSize: '0.6rem',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: '1',
                  boxShadow: '0 2px 4px rgba(239, 68, 68, 0.3)'
                }}>
                  {notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div style={{
                position: 'absolute',
                top: '46px',
                right: '8px',
                width: '340px',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-xl)',
                zIndex: 100,
                overflow: 'hidden',
                animation: 'fadeIn 0.2s ease-out forwards'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderBottom: '1px solid var(--border)',
                  backgroundColor: 'var(--color-background)',
                  fontSize: '0.8rem'
                }}>
                  <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>System Alerts</span>
                  {notifications.filter(n => !n.read).length > 0 && (
                    <button 
                      onClick={handleMarkAllNotifsAsRead} 
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        padding: 0,
                        textDecoration: 'underline'
                      }}
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      No alerts triggered yet.
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id} 
                        style={{
                          padding: '12px 14px',
                          borderBottom: '1px solid var(--border)',
                          fontSize: '0.75rem',
                          lineHeight: '1.45',
                          textAlign: 'left',
                          backgroundColor: notif.read ? 'transparent' : 'var(--accent-blue-light)'
                        }}
                      >
                        <p style={{ margin: 0, color: 'var(--text-primary)', fontWeight: notif.read ? 'normal' : '700' }}>
                          {notif.message}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                          <span style={{ fontSize: '0.675rem', color: 'var(--text-secondary)' }}>
                            {formatDate(notif.submissionDate)}
                          </span>
                          {!notif.read && (
                            <button 
                              onClick={() => handleMarkNotifAsRead(notif.id)} 
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--primary)',
                                fontSize: '0.725rem',
                                fontWeight: '700',
                                cursor: 'pointer',
                                padding: 0
                              }}
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button onClick={fetchStats} style={styles.refreshBtn} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} style={{ marginRight: '6px' }} />
            Refresh
          </button>
          <button onClick={onLogout} style={styles.logoutBtn}>
            <LogOut size={16} style={{ marginRight: '6px' }} />
            Sign Out
          </button>
        </div>
      </header>

      {/* Tabs Navigation */}
      <div style={styles.tabContainer}>
        <button 
          onClick={() => setActiveTab('analytics')} 
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'analytics' ? styles.tabBtnActive : {})
          }}
        >
          <TrendingUp size={16} style={{ marginRight: '8px' }} />
          Analytics Overview
        </button>
        <button 
          onClick={() => setActiveTab('management')} 
          style={{
            ...styles.tabBtn,
            ...(activeTab === 'management' ? styles.tabBtnActive : {})
          }}
        >
          <BookOpen size={16} style={{ marginRight: '8px' }} />
          Manage Database
        </button>
      </div>

      {/* Sub-tabs under Analytics Overview */}
      {activeTab === 'analytics' && (
        <div style={styles.subTabContainer}>
          <button 
            onClick={() => setAnalyticsTab('academics')} 
            style={{
              ...styles.subTabBtn,
              ...(analyticsTab === 'academics' ? styles.subTabBtnActive : {})
            }}
          >
            <GraduationCap size={15} style={{ marginRight: '6px' }} />
            Academics / Faculty
          </button>
          <button 
            onClick={() => setAnalyticsTab('facilities')} 
            style={{
              ...styles.subTabBtn,
              ...(analyticsTab === 'facilities' ? styles.subTabBtnActive : {})
            }}
          >
            <Building size={15} style={{ marginRight: '6px' }} />
            Classrooms / Facilities
          </button>
        </div>
      )}

      {activeTab === 'analytics' ? (
        analyticsTab === 'academics' ? (
          <>
          {/* Global Stat Cards Grid */}
          <div style={styles.statsGrid}>
            {/* Total Feedbacks Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Total Feedback Submissions</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'var(--accent-blue-light)' }}>
                  <MessageSquare size={20} color="var(--primary)" />
                </div>
              </div>
              <span style={styles.statValue}>{academicSummary.total}</span>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: '100%', backgroundColor: 'var(--primary)' }}></div>
              </div>
              <span style={styles.statFootnote}>Aggregate student responses</span>
            </div>

            {/* Positive Sentiment Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Positive Sentiment Rate</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                  <ThumbsUp size={20} color="var(--positive)" />
                </div>
              </div>
              <div style={styles.statValueRow}>
                <span style={styles.statValue}>{academicSummary.positiveCount}</span>
                <span style={{ ...styles.statPercent, color: 'var(--positive)' }}>{academicSummary.positivePercent}%</span>
              </div>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: `${academicSummary.positivePercent}%`, backgroundColor: 'var(--positive)' }}></div>
              </div>
              <span style={styles.statFootnote}>Showing appreciation/clarity</span>
            </div>

            {/* Neutral Sentiment Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Neutral Sentiment Rate</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
                  <Clock size={20} color="var(--neutral)" />
                </div>
              </div>
              <div style={styles.statValueRow}>
                <span style={styles.statValue}>{academicSummary.neutralCount}</span>
                <span style={{ ...styles.statPercent, color: 'var(--neutral)' }}>{academicSummary.neutralPercent}%</span>
              </div>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: `${academicSummary.neutralPercent}%`, backgroundColor: 'var(--neutral)' }}></div>
              </div>
              <span style={styles.statFootnote}>Balanced or general inquiries</span>
            </div>

            {/* Negative Sentiment Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Negative Sentiment Rate</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
                  <ThumbsDown size={20} color="var(--negative)" />
                </div>
              </div>
              <div style={styles.statValueRow}>
                <span style={styles.statValue}>{academicSummary.negativeCount}</span>
                <span style={{ ...styles.statPercent, color: 'var(--negative)' }}>{academicSummary.negativePercent}%</span>
              </div>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: `${academicSummary.negativePercent}%`, backgroundColor: 'var(--negative)' }}></div>
              </div>
              <span style={styles.statFootnote}>Flagged course issues/frustrations</span>
            </div>
          </div>

          {/* Visual Charts Grid */}
          <div style={styles.chartsGrid}>
            {/* Trend Area Chart */}
            <div className="card" style={styles.chartCard}>
              <h3 style={styles.chartTitle}>
                <TrendingUp size={18} color="var(--primary)" style={{ marginRight: '8px' }} />
                Monthly Sentiment Trends
              </h3>
              <p style={styles.chartSubtitle}>Chronological mapping of student sentiments over time</p>
              <div style={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={monthlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="posColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--positive)" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="var(--positive)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="neutColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--neutral)" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="var(--neutral)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="negColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--negative)" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="var(--negative)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis dataKey="month" style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <YAxis style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'var(--color-surface)', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                      labelStyle={{ fontWeight: '700', fontSize: '12px', color: 'var(--text-primary)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Area type="monotone" name="Positive" dataKey="positive" stroke="var(--positive)" fillOpacity={1} fill="url(#posColor)" strokeWidth={2} />
                    <Area type="monotone" name="Neutral" dataKey="neutral" stroke="var(--neutral)" fillOpacity={1} fill="url(#neutColor)" strokeWidth={2} />
                    <Area type="monotone" name="Negative" dataKey="negative" stroke="var(--negative)" fillOpacity={1} fill="url(#negColor)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Department Bar Chart */}
            <div className="card" style={styles.chartCard}>
              <h3 style={styles.chartTitle}>
                <Users size={18} color="var(--primary)" style={{ marginRight: '8px' }} />
                Sentiment Distribution by Department
              </h3>
              <p style={styles.chartSubtitle}>Comparison of sentiment categories across all divisions</p>
              <div style={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={departmentStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis dataKey="department" tickFormatter={(v) => v.split(' ')[0]} style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <YAxis style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--color-surface)', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                      labelStyle={{ fontWeight: '700', fontSize: '12px', color: 'var(--text-primary)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar name="Positive" dataKey="positive" fill="var(--positive)" radius={[4, 4, 0, 0]} barSize={16} />
                    <Bar name="Neutral" dataKey="neutral" fill="var(--neutral)" radius={[4, 4, 0, 0]} barSize={16} />
                    <Bar name="Negative" dataKey="negative" fill="var(--negative)" radius={[4, 4, 0, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Studying Year Bar Chart */}
            <div className="card" style={styles.chartCard}>
              <h3 style={styles.chartTitle}>
                <GraduationCap size={18} color="var(--primary)" style={{ marginRight: '8px' }} />
                Sentiment Distribution by Studying Year
              </h3>
              <p style={styles.chartSubtitle}>Comparison of sentiment categories across academic years</p>
              <div style={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={studyingYearStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis dataKey="studyingYear" style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <YAxis style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--color-surface)', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                      labelStyle={{ fontWeight: '700', fontSize: '12px', color: 'var(--text-primary)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar name="Positive" dataKey="positive" fill="var(--positive)" radius={[4, 4, 0, 0]} barSize={16} />
                    <Bar name="Neutral" dataKey="neutral" fill="var(--neutral)" radius={[4, 4, 0, 0]} barSize={16} />
                    <Bar name="Negative" dataKey="negative" fill="var(--negative)" radius={[4, 4, 0, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Insights Section */}
          <div style={styles.insightsSection}>
            <div className="card" style={{ padding: '1.5rem', flex: '1 1 350px' }}>
              <div style={styles.cardHeader}>
                <Sparkles size={20} color="var(--accent-purple)" style={{ marginRight: '8px' }} />
                <h3 style={styles.sectionTitle}>Automated Sentiment Insights</h3>
              </div>
              
              <div style={styles.insightsList}>
                {bestSubject && (
                  <div style={styles.insightItem}>
                    <div style={{ ...styles.insightIconWrapper, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                      <ThumbsUp size={16} color="var(--positive)" />
                    </div>
                    <div>
                      <h4 style={styles.insightSubject}>Top-Performing Course</h4>
                      <p style={styles.insightDesc}>
                        Students report high levels of satisfaction in <strong>{bestSubject.subject}</strong> ({bestSubject.positive} positive reviews). Labs and practical exercises are highly appreciated.
                      </p>
                    </div>
                  </div>
                )}

                {worstSubject && (
                  <div style={styles.insightItem}>
                    <div style={{ ...styles.insightIconWrapper, backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
                      <AlertTriangle size={16} color="var(--negative)" />
                    </div>
                    <div>
                      <h4 style={styles.insightSubject}>Subject Needs Attention</h4>
                      <p style={styles.insightDesc}>
                        Academic concern flagged in <strong>{worstSubject.subject}</strong> with {worstSubject.negative} negative comments. Common themes involve lab hardware issues or curriculum outdatedness.
                      </p>
                    </div>
                  </div>
                )}

                {worstDept && (
                  <div style={styles.insightItem}>
                    <div style={{ ...styles.insightIconWrapper, backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
                      <Users size={16} color="var(--neutral)" />
                    </div>
                    <div>
                      <h4 style={styles.insightSubject}>Department Sentiment Outlier</h4>
                      <p style={styles.insightDesc}>
                        The <strong>{worstDept.department}</strong> department shows higher rates of complaints relative to other departments. Consider reviewing facilities and curriculum guidelines.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Critical Feedbacks */}
            <div className="card" style={{ padding: '1.5rem', flex: '1 1 350px' }}>
              <div style={styles.cardHeader}>
                <AlertTriangle size={20} color="var(--negative)" style={{ marginRight: '8px' }} />
                <h3 style={styles.sectionTitle}>Recent Critical Incidents</h3>
              </div>
              
              <div style={styles.criticalList}>
                {academicFeedbacks.filter(f => f.sentiment === 'NEGATIVE').slice(0, 2).map((item) => (
                  <div key={item.id} style={styles.criticalCard}>
                    <div style={styles.criticalHeader}>
                      <span style={styles.criticalSubject}>{item.subject}</span>
                      <span style={styles.criticalDate}>{formatDate(item.submissionDate)}</span>
                    </div>
                    <p style={styles.criticalText}>"{item.content}"</p>
                    <div style={styles.criticalFooter}>
                      <span>By <strong>{item.studentName}</strong> ({item.department})</span>
                    </div>
                  </div>
                ))}
                {academicFeedbacks.filter(f => f.sentiment === 'NEGATIVE').length === 0 && (
                  <div style={styles.emptyCritical}>
                    <CheckCircle size={24} color="var(--positive)" style={{ marginBottom: '8px' }} />
                    <p>No critical negative feedbacks found in this semester.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Feedback Log Table Section */}
          <div className="card" style={styles.tableCard}>
            <div style={styles.tableCardHeader}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '12px', marginBottom: '8px' }}>
                <div>
                  <h3 style={styles.sectionTitle}>Feedback Audit Logs</h3>
                  <p style={styles.tableSubtitle}>Audit and browse individual student submissions</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }} className="no-print">
                  <button 
                    onClick={handleDownloadExcel} 
                    className="btn-excel"
                    title="Download feedbacks as Excel/CSV spreadsheet"
                  >
                    <FileSpreadsheet size={15} style={{ marginRight: '6px' }} />
                    Export CSV
                  </button>
                </div>
              </div>
              
              {/* Controls Panel */}
              <div style={styles.controlsPanel} className="no-print">
                {/* Search Input */}
                <div style={styles.searchBox}>
                  <Search size={16} style={styles.searchIcon} />
                  <input
                    type="text"
                    className="admin-search-input"
                    style={styles.searchInput}
                    placeholder="Search logs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                {/* Filter Sentiment */}
                <div style={styles.selectBoxWrapper}>
                  <Filter size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={filterSentiment}
                    onChange={(e) => setFilterSentiment(e.target.value)}
                  >
                    <option value="ALL">All Sentiments</option>
                    <option value="POSITIVE">Positive</option>
                    <option value="NEUTRAL">Neutral</option>
                    <option value="NEGATIVE">Negative</option>
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>

                {/* Filter Resolution Status */}
                <div style={styles.selectBoxWrapper}>
                  <ShieldCheck size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="DISMISSED">Dismissed</option>
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>


                {/* Filter Department */}
                <div style={styles.selectBoxWrapper}>
                  <Users size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                  >
                    <option value="ALL">All Departments</option>
                    {uniqueDepartments.map((dept, idx) => (
                      <option key={idx} value={dept}>{dept}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>

                {/* Filter Studying Year */}
                <div style={styles.selectBoxWrapper}>
                  <GraduationCap size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={filterYr}
                    onChange={(e) => setFilterYr(e.target.value)}
                  >
                    <option value="ALL">All Studying Years</option>
                    {uniqueStudyingYears.map((yr, idx) => (
                      <option key={idx} value={yr}>{yr}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>

                {/* Filter Date */}
                <div style={styles.selectBoxWrapper}>
                  <Calendar size={14} style={styles.selectIcon} />
                  <input
                    type="date"
                    style={{
                      ...styles.selectInput,
                      paddingRight: filterDate ? '28px' : '10px',
                    }}
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                  />
                  {filterDate && (
                    <button
                      type="button"
                      onClick={() => setFilterDate('')}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        fontSize: '0.85rem',
                        zIndex: 10,
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Responsive Table Layout */}
            <div style={styles.tableScrollWrapper}>
              {sortedFeedbacks.length === 0 ? (
                <div style={styles.emptyTable}>
                  <Search size={32} color="var(--text-secondary)" style={{ marginBottom: '12px' }} />
                  <p>No feedback entries match your search or filter queries.</p>
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Student</th>
                      <th style={styles.th}>Department</th>
                      <th style={styles.th}>Studying Year</th>
                      <th style={styles.th}>Subject</th>
                      <th style={styles.th}>Faculty</th>
                      <th style={styles.th}>Feedback Comments</th>
                      <th style={styles.th}>Sentiment</th>
                      <th style={styles.th}>Resolution</th>
                      <th style={styles.th}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedFeedbacks.map((row) => (
                      <tr 
                        key={row.id} 
                        className="admin-table-row" 
                        style={styles.tr}
                        onClick={() => {
                          setSelectedFeedback(row);
                        }}
                      >
                        <td style={{ ...styles.td, fontWeight: '600' }}>{row.studentName}</td>
                        <td style={styles.td}>{row.department}</td>
                        <td style={styles.td}>{row.studyingYear || 'N/A'}</td>
                        <td style={{ ...styles.td, fontWeight: '500' }}>{row.subject}</td>
                        <td style={styles.td}>{row.facultyName || 'N/A'}</td>
                        <td style={{ ...styles.td, fontStyle: 'italic', maxWidth: '300px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          "{row.content}"
                        </td>
                        <td style={styles.td}>{getSentimentBadge(row.sentiment)}</td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {getResolutionBadge(row.status)}
                            {(() => {
                              const dStatus = getDeadlineStatus(row.submissionDate, row.status);
                              if (dStatus && dStatus.isOverdue) {
                                return (
                                  <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--negative)', fontSize: '0.7rem', fontWeight: 'bold' }}>
                                    Overdue!
                                  </span>
                                );
                              }
                              return null;
                            })()}
                            {row.warningSent && (
                              <span style={{ fontSize: '0.675rem', color: 'var(--negative)', display: 'inline-flex', alignItems: 'center', gap: '2px', fontWeight: '600' }} title="Reminder Warning Sent">
                                ⚠️ Warned
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>{formatDate(row.submissionDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            
            {/* Table Footer Summary */}
            <div style={styles.tableFooter}>
              <span>Showing <strong>{sortedFeedbacks.length}</strong> of <strong>{academicFeedbacks.length}</strong> academic reports</span>
            </div>
          </div>
          </>
        ) : (
          <>
          {/* Facilities Stat Cards Grid */}
          <div style={styles.statsGrid}>
            {/* Total Facility Feedbacks Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Total Facility Reports</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'var(--accent-blue-light)' }}>
                  <Building size={20} color="var(--primary)" />
                </div>
              </div>
              <span style={styles.statValue}>{facilitySummary.total}</span>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: '100%', backgroundColor: 'var(--primary)' }}></div>
              </div>
              <span style={styles.statFootnote}>Aggregate classroom/facilities complaints</span>
            </div>

            {/* Positive Rate Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Positive Sentiment Rate</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                  <ThumbsUp size={20} color="var(--positive)" />
                </div>
              </div>
              <div style={styles.statValueRow}>
                <span style={styles.statValue}>{facilitySummary.positiveCount}</span>
                <span style={{ ...styles.statPercent, color: 'var(--positive)' }}>{facilitySummary.positivePercent}%</span>
              </div>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: `${facilitySummary.positivePercent}%`, backgroundColor: 'var(--positive)' }}></div>
              </div>
              <span style={styles.statFootnote}>Appreciations/satisfaction logs</span>
            </div>

            {/* Neutral Rate Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Neutral Sentiment Rate</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
                  <Clock size={20} color="var(--neutral)" />
                </div>
              </div>
              <div style={styles.statValueRow}>
                <span style={styles.statValue}>{facilitySummary.neutralCount}</span>
                <span style={{ ...styles.statPercent, color: 'var(--neutral)' }}>{facilitySummary.neutralPercent}%</span>
              </div>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: `${facilitySummary.neutralPercent}%`, backgroundColor: 'var(--neutral)' }}></div>
              </div>
              <span style={styles.statFootnote}>Descriptive report logs</span>
            </div>

            {/* Negative Rate Card */}
            <div className="card" style={styles.statCard}>
              <div style={styles.statCardHeader}>
                <span style={styles.statLabel}>Negative Sentiment Rate</span>
                <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
                  <ThumbsDown size={20} color="var(--negative)" />
                </div>
              </div>
              <div style={styles.statValueRow}>
                <span style={styles.statValue}>{facilitySummary.negativeCount}</span>
                <span style={{ ...styles.statPercent, color: 'var(--negative)' }}>{facilitySummary.negativePercent}%</span>
              </div>
              <div style={styles.statProgressContainer}>
                <div style={{ ...styles.statProgressBar, width: `${facilitySummary.negativePercent}%`, backgroundColor: 'var(--negative)' }}></div>
              </div>
              <span style={styles.statFootnote}>Flagged facility breakdowns/complaints</span>
            </div>
          </div>

          {/* Visual Category Distribution Chart */}
          <div style={{ width: '100%', marginTop: '8px' }}>
            <div className="card" style={styles.chartCard}>
              <h3 style={styles.chartTitle}>
                <Building size={18} color="var(--primary)" style={{ marginRight: '8px' }} />
                Facility Sentiment Distribution by Category
              </h3>
              <p style={styles.chartSubtitle}>Comparison of sentiment categories across all infrastructure areas</p>
              <div style={{ ...styles.chartWrapper, height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={facilityCategoryStats} margin={{ top: 15, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis 
                      dataKey="category" 
                      style={{ fontSize: '10px', fontWeight: '600' }} 
                      stroke="var(--color-text-secondary)" 
                      interval={0}
                      tickFormatter={(value) => value.length > 18 ? `${value.substring(0, 15)}...` : value}
                    />
                    <YAxis style={{ fontSize: '11px', fontWeight: '500' }} stroke="var(--color-text-secondary)" />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--color-surface)', borderRadius: '8px', border: '1px solid var(--color-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                      labelStyle={{ fontWeight: '700', fontSize: '12px', color: 'var(--text-primary)' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Bar name="Positive" dataKey="positive" fill="var(--positive)" radius={[4, 4, 0, 0]} barSize={24} />
                    <Bar name="Neutral" dataKey="neutral" fill="var(--neutral)" radius={[4, 4, 0, 0]} barSize={24} />
                    <Bar name="Negative" dataKey="negative" fill="var(--negative)" radius={[4, 4, 0, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Insights Section */}
          <div style={styles.insightsSection}>
            <div className="card" style={{ padding: '1.5rem', flex: '1 1 350px' }}>
              <div style={styles.cardHeader}>
                <Sparkles size={20} color="var(--accent-purple)" style={{ marginRight: '8px' }} />
                <h3 style={styles.sectionTitle}>Automated Sentiment Insights</h3>
              </div>
              
              <div style={styles.insightsList}>
                {bestFacilityCategory && (
                  <div style={styles.insightItem}>
                    <div style={{ ...styles.insightIconWrapper, backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                      <ThumbsUp size={16} color="var(--positive)" />
                    </div>
                    <div>
                      <h4 style={styles.insightSubject}>Top-Performing Facility Area</h4>
                      <p style={styles.insightDesc}>
                        Students report high levels of satisfaction in <strong>{bestFacilityCategory.category}</strong> ({bestFacilityCategory.positive} positive reviews).
                      </p>
                    </div>
                  </div>
                )}

                {worstFacilityCategory && (
                  <div style={styles.insightItem}>
                    <div style={{ ...styles.insightIconWrapper, backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
                      <AlertTriangle size={16} color="var(--negative)" />
                    </div>
                    <div>
                      <h4 style={styles.insightSubject}>Category Needs Attention</h4>
                      <p style={styles.insightDesc}>
                        Facility concern flagged in <strong>{worstFacilityCategory.category}</strong> with {worstFacilityCategory.negative} negative comments. Common themes involve maintenance issues or hardware failures.
                      </p>
                    </div>
                  </div>
                )}

                {worstFacilityDept && (
                  <div style={styles.insightItem}>
                    <div style={{ ...styles.insightIconWrapper, backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
                      <Users size={16} color="var(--neutral)" />
                    </div>
                    <div>
                      <h4 style={styles.insightSubject}>Department Sentiment Outlier</h4>
                      <p style={styles.insightDesc}>
                        The <strong>{worstFacilityDept.department}</strong> department shows higher rates of complaints relative to other departments. Consider reviewing facilities and infrastructure guidelines.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Critical Feedbacks */}
            <div className="card" style={{ padding: '1.5rem', flex: '1 1 350px' }}>
              <div style={styles.cardHeader}>
                <AlertTriangle size={20} color="var(--negative)" style={{ marginRight: '8px' }} />
                <h3 style={styles.sectionTitle}>Recent Critical Incidents</h3>
              </div>
              
              <div style={styles.criticalList}>
                {facilityFeedbacks.filter(f => f.sentiment === 'NEGATIVE').slice(0, 2).map((item) => (
                  <div key={item.id} style={styles.criticalCard}>
                    <div style={styles.criticalHeader}>
                      <span style={styles.criticalSubject}>{item.subject}</span>
                      <span style={styles.criticalDate}>{formatDate(item.submissionDate)}</span>
                    </div>
                    <p style={styles.criticalText}>"{item.content}"</p>
                    <div style={styles.criticalFooter}>
                      <span>By <strong>{item.studentName}</strong> ({item.department})</span>
                    </div>
                  </div>
                ))}
                {facilityFeedbacks.filter(f => f.sentiment === 'NEGATIVE').length === 0 && (
                  <div style={styles.emptyCritical}>
                    <CheckCircle size={24} color="var(--positive)" style={{ marginBottom: '8px' }} />
                    <p>No critical negative feedbacks found in this semester.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Facility Logs Table Section */}
          <div className="card" style={styles.tableCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '12px', marginBottom: '8px' }}>
              <div>
                <h3 style={styles.sectionTitle}>Facilities Audit Logs</h3>
                <p style={styles.tableSubtitle}>Audit and browse classroom, lab, and internet infrastructure complaints</p>
              </div>
              <button 
                onClick={handleDownloadFacilityExcel} 
                className="btn-excel"
                title="Download facility reports as Excel/CSV spreadsheet"
              >
                <FileSpreadsheet size={16} style={{ marginRight: '6px' }} />
                Export to Excel
              </button>
            </div>

            {/* Controls Panel */}
            <div style={{ ...styles.tableCardHeader, marginBottom: '1.5rem' }}>
              <div style={styles.controlsPanel}>
                {/* Search Input */}
                <div style={styles.searchBox}>
                  <Search size={16} style={styles.searchIcon} />
                  <input
                    type="text"
                    className="admin-search-input"
                    style={styles.searchInput}
                    placeholder="Search logs (category, content)..."
                    value={facSearchTerm}
                    onChange={(e) => setFacSearchTerm(e.target.value)}
                  />
                </div>

                {/* Filter Sentiment */}
                <div style={styles.selectBoxWrapper}>
                  <Filter size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={facFilterSentiment}
                    onChange={(e) => setFacFilterSentiment(e.target.value)}
                  >
                    <option value="ALL">All Sentiments</option>
                    <option value="POSITIVE">Positive</option>
                    <option value="NEUTRAL">Neutral</option>
                    <option value="NEGATIVE">Negative</option>
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>

                {/* Filter Department */}
                <div style={styles.selectBoxWrapper}>
                  <Users size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={facFilterDept}
                    onChange={(e) => setFacFilterDept(e.target.value)}
                  >
                    <option value="ALL">All Departments</option>
                    {uniqueFacilityDepartments.map((dept, idx) => (
                      <option key={idx} value={dept}>{dept}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>

                {/* Filter Resolution Status */}
                <div style={styles.selectBoxWrapper}>
                  <ShieldCheck size={14} style={styles.selectIcon} />
                  <select
                    style={styles.selectInput}
                    value={facFilterStatus}
                    onChange={(e) => setFacFilterStatus(e.target.value)}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="DISMISSED">Dismissed</option>
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>

                {/* Filter Date */}
                <div style={styles.selectBoxWrapper}>
                  <Calendar size={14} style={styles.selectIcon} />
                  <input
                    type="date"
                    style={{
                      ...styles.selectInput,
                      paddingRight: facFilterDate ? '28px' : '10px',
                    }}
                    value={facFilterDate}
                    onChange={(e) => setFacFilterDate(e.target.value)}
                  />
                  {facFilterDate && (
                    <button
                      type="button"
                      onClick={() => setFacFilterDate('')}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        fontSize: '0.85rem',
                        zIndex: 10,
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>

              </div>
            </div>

            {/* Department Facility Coordinator Assignment Panel */}
            {facFilterDept !== 'ALL' && selectedDeptObj ? (
              <div style={{
                padding: '1.5rem',
                borderRadius: 'var(--radius-md)',
                background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.03) 0%, rgba(147, 51, 234, 0.03) 100%)',
                border: '1px solid rgba(37, 99, 235, 0.12)',
                marginBottom: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem',
                animation: 'fadeIn 0.3s ease',
              }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(37, 99, 235, 0.08)',
                    color: 'var(--primary)'
                  }}>
                    <Users size={20} />
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Department Facility Coordinator & Roster
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
                      Manage duty assignments and track resolution progress day-by-day for <strong>{facFilterDept}</strong>.
                    </p>
                  </div>
                </div>

                {/* Assignment Controls: Default vs Daily */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                  backgroundColor: 'var(--color-surface)',
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                }}>
                  {/* Default Coordinator */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ fontSize: '0.825rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Default Coordinator (Fallback)
                    </span>
                    <span style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Handles all facility issues by default if no daily coordinator is set.
                    </span>
                    {departmentFaculties.length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: 'var(--negative)' }}>No faculties registered.</span>
                    ) : (
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <select
                          style={{
                            width: '100%',
                            padding: '8px 32px 8px 12px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-md)',
                            fontSize: '0.825rem',
                            backgroundColor: 'var(--color-surface)',
                            color: 'var(--color-text)',
                            appearance: 'none',
                            outline: 'none',
                            cursor: 'pointer',
                          }}
                          value={selectedDeptObj.facilityInCharge?.id || ''}
                          onChange={(e) => handleAssignDeptFacilityInCharge(selectedDeptObj.id, e.target.value)}
                        >
                          <option value="">No Default Coordinator</option>
                          {departmentFaculties.map(fac => (
                            <option key={fac.id} value={fac.id}>{fac.name}</option>
                          ))}
                        </select>
                        <ChevronDown size={14} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                      </div>
                    )}
                  </div>

                  {/* Daily Coordinator Roster Setup */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ fontSize: '0.825rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Assign Coordinator for Specific Day
                    </span>
                    <span style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Select a date and assign a different coordinator to handle issues submitted on that day.
                    </span>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', width: '100%' }}>
                      <input
                        type="date"
                        style={{
                          flex: '1',
                          padding: '7px 10px',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: '0.825rem',
                          backgroundColor: 'var(--color-surface)',
                          color: 'var(--color-text)',
                          outline: 'none',
                        }}
                        value={selectedAssignmentDate}
                        onChange={(e) => setSelectedAssignmentDate(e.target.value)}
                      />
                      <div style={{ position: 'relative', flex: '1', display: 'flex', alignItems: 'center' }}>
                        <select
                          style={{
                            width: '100%',
                            padding: '8px 32px 8px 12px',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-md)',
                            fontSize: '0.825rem',
                            backgroundColor: 'var(--color-surface)',
                            color: 'var(--color-text)',
                            appearance: 'none',
                            outline: 'none',
                            cursor: 'pointer',
                          }}
                          value={selectedAssignmentFacultyId}
                          onChange={(e) => setSelectedAssignmentFacultyId(e.target.value)}
                          disabled={departmentFaculties.length === 0}
                        >
                          <option value="">Unassigned</option>
                          {departmentFaculties.map(fac => (
                            <option key={fac.id} value={fac.id}>{fac.name}</option>
                          ))}
                        </select>
                        <ChevronDown size={14} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveDailyAssignment(selectedDeptObj.id, selectedAssignmentDate, selectedAssignmentFacultyId)}
                        className="btn btn-primary"
                        style={{ padding: '8px 14px', fontSize: '0.825rem', fontWeight: '700' }}
                        disabled={departmentFaculties.length === 0}
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                </div>

                {/* Daily Resolution Tracker Table */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    Daily Resolution Tracker & Schedule
                  </span>
                  
                  {dailyTrackerRows.length === 0 ? (
                    <div style={{
                      padding: '1.5rem',
                      textAlign: 'center',
                      backgroundColor: 'var(--color-surface)',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)'
                    }}>
                      No coordinator schedules or facility issues recorded yet.
                    </div>
                  ) : (
                    <div style={{
                      overflowX: 'auto',
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border)',
                      maxHeight: '220px',
                      overflowY: 'auto'
                    }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                        <thead>
                          <tr style={{ backgroundColor: 'var(--color-background)', borderBottom: '1px solid var(--border)' }}>
                            <th style={{ padding: '10px 14px', fontWeight: '700', color: 'var(--text-primary)' }}>Date</th>
                            <th style={{ padding: '10px 14px', fontWeight: '700', color: 'var(--text-primary)' }}>Assigned Coordinator</th>
                            <th style={{ padding: '10px 14px', fontWeight: '700', color: 'var(--text-primary)' }}>Resolution Status Ratios</th>
                            <th style={{ padding: '10px 14px', fontWeight: '700', color: 'var(--text-primary)', textAlign: 'center' }}>Total Issues</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dailyTrackerRows.map((row) => (
                            <tr key={row.dateStr} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '10px 14px', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                {formatDate(row.dateStr)}
                              </td>
                              <td style={{ padding: '6px 14px' }}>
                                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '180px' }}>
                                  <select
                                    style={{
                                      width: '100%',
                                      padding: '5px 24px 5px 8px',
                                      border: '1px solid var(--border)',
                                      borderRadius: 'var(--radius-sm)',
                                      fontSize: '0.75rem',
                                      backgroundColor: 'var(--color-surface)',
                                      appearance: 'none',
                                      outline: 'none',
                                      cursor: 'pointer',
                                      fontWeight: row.coordinator ? '600' : 'normal',
                                      color: row.coordinator ? 'var(--primary)' : 'var(--text-primary)'
                                    }}
                                    value={row.coordinator?.id || ''}
                                    onChange={(e) => handleSaveDailyAssignment(selectedDeptObj.id, row.dateStr, e.target.value)}
                                  >
                                    <option value="">Use Default</option>
                                    {departmentFaculties.map(fac => (
                                      <option key={fac.id} value={fac.id}>{fac.name}</option>
                                    ))}
                                  </select>
                                  <ChevronDown size={12} style={{ position: 'absolute', right: '6px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                                </div>
                              </td>
                              <td style={{ padding: '10px 14px' }}>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                  {row.total === 0 ? (
                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.725rem', fontStyle: 'italic' }}>
                                      No reports today
                                    </span>
                                  ) : (
                                    <>
                                      {row.resolved > 0 && (
                                        <span className="badge" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'var(--positive)', fontSize: '0.7rem' }}>
                                          {row.resolved} Resolved
                                        </span>
                                      )}
                                      {row.inProgress > 0 && (
                                        <span className="badge" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--neutral)', fontSize: '0.7rem' }}>
                                          {row.inProgress} In Progress
                                        </span>
                                      )}
                                      {row.pending > 0 && (
                                        <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--negative)', fontSize: '0.7rem' }}>
                                          {row.pending} Pending
                                        </span>
                                      )}
                                      {row.dismissed > 0 && (
                                        <span className="badge" style={{ backgroundColor: 'rgba(100, 116, 139, 0.1)', color: 'var(--text-secondary)', fontSize: '0.7rem' }}>
                                          {row.dismissed} Dismissed
                                        </span>
                                      )}
                                    </>
                                  )}
                                </div>
                              </td>
                              <td style={{ padding: '10px 14px', fontWeight: '700', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                {row.total}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-background)',
                border: '1px dashed var(--border)',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem'
              }}>
                <Building size={16} color="var(--primary)" />
                <span><strong>Pro-Tip:</strong> Select a specific department from the filter above to assign a faculty member to manage all facility issues of that department.</span>
              </div>
            )}

            {/* Responsive Table Layout */}
            <div style={styles.tableScrollWrapper}>
              {sortedFacilityFeedbacks.length === 0 ? (
                <div style={styles.emptyTable}>
                  <Search size={32} color="var(--text-secondary)" style={{ marginBottom: '12px' }} />
                  <p>No facility feedback entries match your search or filter queries.</p>
                </div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>ID</th>
                      <th style={styles.th}>Department</th>
                      <th style={styles.th}>Issue Category</th>
                      <th style={styles.th}>Feedback Comments</th>
                      <th style={styles.th}>Sentiment</th>
                      <th style={styles.th}>Resolution</th>
                      <th style={styles.th}>Date</th>
                      <th style={styles.th} className="no-print">Coordinator</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedFacilityFeedbacks.map((row) => (
                      <tr 
                        key={row.id} 
                        className="admin-table-row" 
                        style={styles.tr}
                        onClick={() => {
                          setSelectedFeedback(row);
                        }}
                      >
                        <td style={{ ...styles.td, fontWeight: '600' }}>#{row.id}</td>
                        <td style={styles.td}>{row.department}</td>
                        <td style={{ ...styles.td, fontWeight: '700', color: 'var(--primary)' }}>{row.subject}</td>
                        <td style={{ ...styles.td, fontStyle: 'italic', maxWidth: '300px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
                          "{row.content}"
                        </td>
                        <td style={styles.td}>{getSentimentBadge(row.sentiment)}</td>
                        <td style={styles.td}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {getResolutionBadge(row.status)}
                            {(() => {
                              const dStatus = getDeadlineStatus(row.submissionDate, row.status);
                              if (dStatus && dStatus.isOverdue) {
                                return (
                                  <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--negative)', fontSize: '0.7rem', fontWeight: 'bold' }}>
                                    Overdue!
                                  </span>
                                );
                              }
                              return null;
                            })()}
                            {row.warningSent && (
                              <span style={{ fontSize: '0.675rem', color: 'var(--negative)', display: 'inline-flex', alignItems: 'center', gap: '2px', fontWeight: '600' }} title="Reminder Warning Sent">
                                ⚠️ Warned
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ ...styles.td, whiteSpace: 'nowrap' }}>{formatDate(row.submissionDate)}</td>
                        <td style={styles.td} className="no-print">
                          {row.assignedFaculty ? (
                            <span style={{
                              padding: '4px 8px',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              backgroundColor: 'rgba(37, 99, 235, 0.08)',
                              color: 'var(--primary)',
                              border: '1px solid rgba(37, 99, 235, 0.12)',
                            }}>
                              {row.assignedFaculty.name}
                            </span>
                          ) : (
                            <span style={{
                              padding: '4px 8px',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '500',
                              backgroundColor: 'var(--color-background)',
                              color: 'var(--text-secondary)',
                            }}>
                              Unassigned
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Table Footer Summary */}
            <div style={styles.tableFooter}>
              <span>Showing <strong>{sortedFacilityFeedbacks.length}</strong> of <strong>{facilityFeedbacks.length}</strong> facility reports</span>
            </div>
          </div>
          </>
        )
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {(managementSuccess || managementError) && (
            <div style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: managementSuccess ? 'var(--color-positive-bg)' : 'var(--color-negative-bg)',
              border: `1px solid ${managementSuccess ? 'var(--color-positive-border)' : 'var(--color-negative-border)'}`,
              color: managementSuccess ? 'var(--positive)' : 'var(--negative)',
              fontSize: '0.875rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              animation: 'fadeIn 0.3s ease',
            }}>
              <span>{managementSuccess || managementError}</span>
              <button 
                onClick={() => { setManagementSuccess(''); setManagementError(''); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold', color: 'inherit', fontSize: '1.2rem' }}
              >
                ×
              </button>
            </div>
          )}

          <div style={styles.managementGrid}>
            {/* Card 1: Departments */}
            <div className="card" style={styles.mgmtCard}>
              <div style={styles.mgmtCardHeader}>
                <Building size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                <h3 style={styles.mgmtCardTitle}>Manage Departments</h3>
              </div>
              
              <div style={styles.mgmtListContainer}>
                {departmentsList.map(dept => (
                  <div key={dept.id} style={styles.mgmtListItem}>
                    <span style={{ fontWeight: '500', marginRight: '12px', wordBreak: 'break-word', flexGrow: 1, textAlign: 'left' }}>
                      {dept.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <span style={styles.mgmtIdBadge}>ID: {dept.id}</span>
                      <button 
                        onClick={() => handleDeleteDepartment(dept.id)}
                        className="mgmt-delete-btn"
                        title="Remove Department"
                        disabled={managementLoading}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {departmentsList.length === 0 && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No departments found.</p>
                )}
              </div>

              <form onSubmit={handleAddDepartment} style={styles.mgmtForm}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="New department name..."
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  disabled={managementLoading}
                  style={styles.mgmtInput}
                />
                <button type="submit" className="btn btn-primary" style={styles.mgmtSubmitBtn} disabled={managementLoading}>
                  Add Department
                </button>
              </form>
            </div>

            {/* Card 2: Studying Years */}
            <div className="card" style={styles.mgmtCard}>
              <div style={styles.mgmtCardHeader}>
                <GraduationCap size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                <h3 style={styles.mgmtCardTitle}>Manage Studying Years</h3>
              </div>
              
              <div style={styles.mgmtListContainer}>
                {academicYearsList.map(yr => (
                  <div key={yr.id} style={styles.mgmtListItem}>
                    <span style={{ fontWeight: '500', marginRight: '12px', wordBreak: 'break-word', flexGrow: 1, textAlign: 'left' }}>
                      {yr.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <span style={styles.mgmtIdBadge}>ID: {yr.id}</span>
                      <button 
                        onClick={() => handleDeleteAcademicYear(yr.id)}
                        className="mgmt-delete-btn"
                        title="Remove Studying Year"
                        disabled={managementLoading}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {academicYearsList.length === 0 && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No studying years found.</p>
                )}
              </div>

              <form onSubmit={handleAddAcademicYear} style={styles.mgmtForm}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="New studying year..."
                  value={newYrName}
                  onChange={(e) => setNewYrName(e.target.value)}
                  disabled={managementLoading}
                  style={styles.mgmtInput}
                />
                <button type="submit" className="btn btn-primary" style={styles.mgmtSubmitBtn} disabled={managementLoading}>
                  Add Studying Year
                </button>
              </form>
            </div>

            {/* Card 3: Faculty */}
            <div className="card" style={styles.mgmtCard}>
              <div style={styles.mgmtCardHeader}>
                <Users size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                <h3 style={styles.mgmtCardTitle}>Manage Faculty</h3>
              </div>
              
              <div style={styles.mgmtListContainer}>
                {facultiesList.map(fac => (
                  <div key={fac.id} style={styles.mgmtListItem}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flexGrow: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '2px', alignItems: 'center', paddingRight: '8px' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{fac.name}</strong>
                        <span style={styles.mgmtIdBadge}>{fac.department?.name || 'No Dept'}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{fac.email}</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteFaculty(fac.id)}
                      className="mgmt-delete-btn"
                      title="Remove Faculty Member"
                      disabled={managementLoading}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {facultiesList.length === 0 && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No faculty members found.</p>
                )}
              </div>

              <form onSubmit={handleAddFaculty} style={styles.mgmtForm}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Faculty name..."
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  disabled={managementLoading}
                  style={{ ...styles.mgmtInput, marginBottom: '8px' }}
                />
                <input
                  type="email"
                  className="form-input"
                  placeholder="Faculty email..."
                  value={newFacEmail}
                  onChange={(e) => setNewFacEmail(e.target.value)}
                  disabled={managementLoading}
                  style={{ ...styles.mgmtInput, marginBottom: '8px' }}
                />
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%', marginBottom: '8px' }}>
                  <select
                    className="form-input"
                    value={newFacDeptId}
                    onChange={(e) => setNewFacDeptId(e.target.value)}
                    disabled={managementLoading}
                    style={{ ...styles.mgmtInput, appearance: 'none', WebkitAppearance: 'none', paddingRight: '36px', marginBottom: 0 }}
                  >
                    {departmentsList.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>
                <button type="submit" className="btn btn-primary" style={styles.mgmtSubmitBtn} disabled={managementLoading}>
                  Add Faculty Member
                </button>
              </form>
            </div>

            {/* Card 4: Subjects */}
            <div className="card" style={styles.mgmtCard}>
              <div style={styles.mgmtCardHeader}>
                <BookOpen size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                <h3 style={styles.mgmtCardTitle}>Manage Subjects</h3>
              </div>
              
              <div style={styles.mgmtListContainer}>
                {subjectsList.map(subj => (
                  <div key={subj.id} style={styles.mgmtListItem}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flexGrow: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '2px', alignItems: 'center', paddingRight: '8px' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{subj.name}</strong>
                        <span style={styles.mgmtIdBadge}>{subj.department?.name || 'No Dept'}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>ID: {subj.id}</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteSubject(subj.id)}
                      className="mgmt-delete-btn"
                      title="Remove Subject"
                      disabled={managementLoading}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {subjectsList.length === 0 && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No subjects found.</p>
                )}
              </div>

              <form onSubmit={handleAddSubject} style={styles.mgmtForm}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Subject name..."
                  value={newSubjName}
                  onChange={(e) => setNewSubjName(e.target.value)}
                  disabled={managementLoading}
                  style={{ ...styles.mgmtInput, marginBottom: '8px' }}
                />
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%', marginBottom: '8px' }}>
                  <select
                    className="form-input"
                    value={newSubjDeptId}
                    onChange={(e) => setNewSubjDeptId(e.target.value)}
                    disabled={managementLoading}
                    style={{ ...styles.mgmtInput, appearance: 'none', WebkitAppearance: 'none', paddingRight: '36px', marginBottom: 0 }}
                  >
                    {departmentsList.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} style={{ position: 'absolute', right: '12px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                </div>
                <button type="submit" className="btn btn-primary" style={styles.mgmtSubmitBtn} disabled={managementLoading}>
                  Add Subject
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {selectedFeedback && createPortal(
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalContent, maxWidth: '500px' }}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <BookOpen size={20} color="var(--primary)" style={{ marginRight: '8px' }} />
                <h3 style={styles.modalTitle}>Feedback Details</h3>
              </div>
              <button 
                onClick={() => {
                  setSelectedFeedback(null);
                  setError('');
                }} 
                style={styles.closeModalBtn}
                type="button"
              >
                ×
              </button>
            </div>
            
            <div style={styles.modalBody}>
              <div style={styles.reviewPreview}>
                <div style={styles.previewHeading}>FEEDBACK DETAIL</div>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '4px', textAlign: 'left' }}>
                  {selectedFeedback.subject}
                </div>
                <div style={{ fontSize: '0.825rem', color: 'var(--text-primary)', fontStyle: 'italic', marginBottom: '12px', textAlign: 'left', lineHeight: '1.5' }}>
                  "{selectedFeedback.content}"
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.75rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>Submitted By:</strong> {selectedFeedback.studentName}</span>
                    <span><strong>Date:</strong> {formatDate(selectedFeedback.submissionDate)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>Department:</strong> {selectedFeedback.department || 'N/A'}</span>
                    {selectedFeedback.studyingYear && (
                      <span><strong>Year:</strong> {selectedFeedback.studyingYear}</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {selectedFeedback.facultyName && selectedFeedback.facultyName !== 'N/A' && (
                      <span><strong>Faculty:</strong> {selectedFeedback.facultyName}</span>
                    )}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <strong>Sentiment:</strong> 
                      {getSentimentBadge(selectedFeedback.sentiment)}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '16px', textAlign: 'left' }}>
                <h4 style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                  Resolution Information
                </h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)' }}>Status:</span>
                  {getResolutionBadge(selectedFeedback.status)}
                </div>
                
                {(() => {
                  const dStatus = getDeadlineStatus(selectedFeedback.submissionDate, selectedFeedback.status);
                  if (!dStatus) return null;
                  
                  const s = selectedFeedback.status ? selectedFeedback.status.toUpperCase() : 'PENDING';
                  const isResolvedOrDismissed = s === 'RESOLVED' || s === 'DISMISSED';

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

                  const resolvedStyle = {
                    backgroundColor: 'rgba(34, 197, 94, 0.08)',
                    borderColor: 'rgba(34, 197, 94, 0.2)',
                    color: 'var(--positive)',
                  };
                  
                  const activeStyle = isResolvedOrDismissed 
                    ? resolvedStyle
                    : dStatus.isOverdue 
                      ? overdueStyle 
                      : dStatus.diffDays <= 1 
                        ? urgentStyle 
                        : normalStyle;
                  
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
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
                        textAlign: 'left',
                        transition: 'var(--transition)',
                        ...activeStyle
                      }}>
                        <Clock size={12} />
                        <span>
                          Deadline: {formatDate(dStatus.deadlineDate)}
                          {isResolvedOrDismissed 
                            ? " (Completed)" 
                            : dStatus.isOverdue 
                              ? ` (OVERDUE by ${Math.abs(dStatus.diffDays)} days!)` 
                              : ` (${dStatus.diffDays} days remaining${s === 'IN_PROGRESS' ? ' - incl. 2d extension' : ''})`
                          }
                        </span>
                      </div>
                      
                      {dStatus.isOverdue && !isResolvedOrDismissed && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                          <button
                            type="button"
                            onClick={() => handleSendReminderWarning(selectedFeedback.id)}
                            disabled={selectedFeedback.warningSent || warningLoading}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: selectedFeedback.warningSent ? 'var(--color-surface)' : 'var(--negative)',
                              color: selectedFeedback.warningSent ? 'var(--text-secondary)' : '#ffffff',
                              border: selectedFeedback.warningSent ? '1px solid var(--border)' : 'none',
                              borderRadius: 'var(--radius-sm)',
                              fontWeight: '700',
                              cursor: selectedFeedback.warningSent ? 'default' : 'pointer',
                              fontSize: '0.7rem',
                              transition: 'var(--transition)'
                            }}
                          >
                            {selectedFeedback.warningSent ? "⚠️ Reminder Warning Sent" : "✉️ Send Warning Reminder"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
                
                <div style={{ 
                  padding: '12px', 
                  backgroundColor: 'var(--accent-blue-light)', 
                  borderLeft: '4px solid var(--primary)', 
                  borderRadius: 'var(--radius-sm)', 
                  fontSize: '0.8rem' 
                }}>
                  <div style={{ fontWeight: '700', color: 'var(--primary)', marginBottom: '4px' }}>Resolution Action Plan:</div>
                  {selectedFeedback.resolutionNotes ? (
                    <p style={{ margin: 0, fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                      "{selectedFeedback.resolutionNotes}"
                    </p>
                  ) : (
                    <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                      No action plan or resolution notes have been recorded for this feedback yet.
                    </p>
                  )}
                </div>
              </div>

              <div style={{ ...styles.modalActions, marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFeedback(null);
                    setError('');
                  }}
                  className="btn btn-secondary"
                  style={{ width: '100%', height: '38px', fontSize: '0.85rem' }}
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      </div>
    </>
  );
}

const styles = {
  container: {
    padding: '24px',
    maxWidth: '1400px',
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
  headerRight: {
    display: 'flex',
    gap: '12px',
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
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '20px',
  },
  statCard: {
    padding: '1.25rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '140px',
  },
  statCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '8px',
  },
  statLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  iconBadge: {
    padding: '8px',
    borderRadius: 'var(--radius-md)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValueRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
    letterSpacing: '-0.03em',
  },
  statPercent: {
    fontSize: '0.9rem',
    fontWeight: '700',
  },
  statProgressContainer: {
    height: '6px',
    backgroundColor: 'var(--color-background)',
    borderRadius: '3px',
    overflow: 'hidden',
    margin: '12px 0 8px',
  },
  statProgressBar: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.5s ease-out',
  },
  statFootnote: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))',
    gap: '24px',
  },
  chartCard: {
    padding: '1.5rem',
  },
  chartTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    display: 'flex',
    alignItems: 'center',
  },
  chartSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginBottom: '1rem',
  },
  chartWrapper: {
    width: '100%',
    height: '260px',
  },
  insightsSection: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '24px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '1.25rem',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '10px',
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  insightsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  insightItem: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
  },
  insightIconWrapper: {
    padding: '8px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  insightSubject: {
    fontSize: '0.875rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginBottom: '2px',
  },
  insightDesc: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
  },
  criticalList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  criticalCard: {
    border: '1px solid var(--color-negative-border)',
    borderRadius: 'var(--radius-md)',
    padding: '0.875rem',
    backgroundColor: 'var(--color-negative-bg)',
  },
  criticalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--negative)',
    marginBottom: '4px',
  },
  criticalSubject: {
    fontWeight: '700',
  },
  criticalDate: {
    fontWeight: '500',
    color: 'var(--text-secondary)',
  },
  criticalText: {
    fontSize: '0.8rem',
    fontStyle: 'italic',
    color: 'var(--text-primary)',
    lineHeight: '1.4',
    marginBottom: '6px',
  },
  criticalFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  emptyCritical: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '140px',
    color: 'var(--text-secondary)',
    fontSize: '0.8rem',
    textAlign: 'center',
  },
  tableCard: {
    padding: '1.5rem',
    overflow: 'hidden',
  },
  tableCardHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    marginBottom: '1.5rem',
  },
  tableSubtitle: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  controlsPanel: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    alignItems: 'center',
  },
  searchBox: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flex: '1 1 220px',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--text-secondary)',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '8px 12px 8px 36px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.85rem',
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text)',
    outline: 'none',
    transition: 'var(--transition)',
  },
  selectBoxWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flex: '1 1 150px',
  },
  selectIcon: {
    position: 'absolute',
    left: '10px',
    color: 'var(--text-secondary)',
    pointerEvents: 'none',
  },
  selectInput: {
    width: '100%',
    padding: '8px 28px 8px 32px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.85rem',
    backgroundColor: 'var(--color-surface)',
    color: 'var(--color-text)',
    appearance: 'none',
    outline: 'none',
    cursor: 'pointer',
  },
  tableScrollWrapper: {
    overflowX: 'auto',
    width: '100%',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    fontSize: '0.85rem',
  },
  th: {
    backgroundColor: 'var(--color-background)',
    padding: '12px 16px',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    borderBottom: '1px solid var(--border)',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid var(--border)',
    transition: 'var(--transition)',
    cursor: 'pointer',
  },
  td: {
    padding: '14px 16px',
    color: 'var(--text-primary)',
    verticalAlign: 'top',
  },
  emptyTable: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    color: 'var(--text-secondary)',
    fontSize: '0.875rem',
  },
  tableFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    paddingTop: '1rem',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '80vh',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #cbd5e1',
    borderRadius: '50%',
    borderTopColor: 'var(--primary)',
    animation: 'spin 1s ease-in-out infinite',
  },
  errorScreen: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '85vh',
    padding: '20px',
  },
  tabContainer: {
    display: 'flex',
    gap: '12px',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '2px',
    marginTop: '-8px',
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
  managementGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '24px',
    marginTop: '8px',
  },
  mgmtCard: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: '420px',
  },
  mgmtCardHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '1.25rem',
    borderBottom: '1px solid var(--border)',
    paddingBottom: '10px',
  },
  mgmtCardTitle: {
    fontSize: '1.05rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  mgmtListContainer: {
    flexGrow: 1,
    maxHeight: '220px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginBottom: '1.25rem',
    paddingRight: '4px',
  },
  mgmtListItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    backgroundColor: 'var(--color-background)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.825rem',
    color: 'var(--text-primary)',
  },
  mgmtIdBadge: {
    fontSize: '0.7rem',
    fontWeight: '700',
    backgroundColor: 'var(--accent-blue-light)',
    color: 'var(--primary)',
    padding: '2px 6px',
    borderRadius: 'var(--radius-sm)',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  mgmtForm: {
    display: 'flex',
    flexDirection: 'column',
    borderTop: '1px solid var(--border)',
    paddingTop: '1rem',
    marginTop: 'auto',
  },
  mgmtInput: {
    width: '100%',
    marginBottom: '10px',
  },
  mgmtSubmitBtn: {
    width: '100%',
    height: '38px',
    fontSize: '0.8rem',
  },
  subTabContainer: {
    display: 'flex',
    gap: '8px',
    backgroundColor: 'var(--color-background)',
    padding: '4px',
    borderRadius: 'var(--radius-md)',
    alignSelf: 'flex-start',
    marginTop: '-4px',
    marginBottom: '4px',
    border: '1px solid var(--border)',
  },
  subTabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '6px 14px',
    fontWeight: '700',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    transition: 'var(--transition)',
  },
  subTabBtnActive: {
    color: 'var(--primary)',
    backgroundColor: 'var(--color-surface)',
    boxShadow: 'var(--shadow-sm)',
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
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    animation: 'fadeIn 0.2s ease-out forwards',
  },
  modalContent: {
    width: '100%',
    maxWidth: '520px',
    backgroundColor: 'var(--color-surface)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-2xl)',
    border: '1px solid var(--border)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    animation: 'scaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid var(--border)',
    backgroundColor: 'var(--color-background)',
  },
  modalTitle: {
    fontSize: '1.05rem',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  closeModalBtn: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    fontWeight: '300',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '4px 8px',
    lineHeight: '1',
    transition: 'var(--transition)',
  },
  modalBody: {
    padding: '20px',
  },
  reviewPreview: {
    backgroundColor: 'var(--color-background)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '12px 14px',
    marginBottom: '16px',
    display: 'flex',
    flexDirection: 'column',
  },
  previewHeading: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: 'var(--primary)',
    letterSpacing: '0.05em',
    marginBottom: '6px',
  },
  successContainer: {
    backgroundColor: 'var(--color-positive-bg)',
    border: '1px solid var(--color-positive-border)',
    color: 'var(--positive)',
    padding: '10px 12px',
    borderRadius: 'var(--radius-md)',
    fontSize: '0.85rem',
    textAlign: 'center',
    marginBottom: '16px',
  },
  modalForm: {
    display: 'flex',
    flexDirection: 'column',
  },
  modalActions: {
    display: 'flex',
    gap: '12px',
  },
  btnSmallSpinner: {
    display: 'inline-block',
    width: '16px',
    height: '16px',
    border: '2px solid rgba(255,255,255,.3)',
    borderRadius: '50%',
    borderTopColor: '#ffffff',
    animation: 'spin 1s ease-in-out infinite',
  },
};
