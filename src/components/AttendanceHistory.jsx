// src/components/AttendanceHistory.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  parseISO,
  differenceInSeconds
} from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

const AttendanceHistory = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [summary, setSummary] = useState({
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    totalHours: 0,
    totalMinutes: 0,
    totalSeconds: 0
  });

  useEffect(() => {
    fetchAttendanceHistory();
  }, [selectedMonth]);

  const fetchAttendanceHistory = async () => {
    try {
      setLoading(true);
      const month = selectedMonth.getMonth() + 1;
      const year = selectedMonth.getFullYear();
      
      const response = await axios.get(
        `http://localhost:5000/api/attendance/history?month=${month}&year=${year}`
      );
      
      setAttendance(response.data);
      calculateSummary(response.data, month, year);
    } catch (error) {
      console.error('Error fetching attendance history:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummary = (attendanceData, month, year) => {
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(new Date(year, month - 1));
    const allDays = eachDayOfInterval({ start: startDate, end: endDate });
    
    const workDays = allDays.filter(day => 
      day.getDay() !== 0 && day.getDay() !== 6
    );

    const presentDays = attendanceData.filter(a => a.check_in).length;
    const lateDays = attendanceData.filter(a => a.status === 'late').length;
    
    let totalSeconds = 0;
    
    attendanceData.forEach(record => {
      if (record.check_in && record.check_out) {
        const checkIn = parseISO(record.check_in);
        const checkOut = parseISO(record.check_out);
        const seconds = differenceInSeconds(checkOut, checkIn);
        totalSeconds += seconds;
      }
    });

    const totalHours = Math.floor(totalSeconds / 3600);
    const remainingSeconds = totalSeconds % 3600;
    const totalMinutes = Math.floor(remainingSeconds / 60);
    const finalSeconds = remainingSeconds % 60;

    setSummary({
      totalDays: workDays.length,
      presentDays,
      absentDays: workDays.length - presentDays,
      lateDays,
      totalHours,
      totalMinutes,
      totalSeconds: finalSeconds
    });
  };

  const formatTimeWithSeconds = (dateString) => {
    if (!dateString) return '-';
    return format(parseISO(dateString), 'HH:mm:ss');
  };

  const formatDuration = (seconds) => {
    if (!seconds || seconds === 0) return '-';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const getStatusVariant = (record) => {
    if (!record.check_in) return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Absent' };
    if (record.status === 'late') return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Late' };
    if (record.status === 'half_day') return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: 'Half Day' };
    return { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Present' };
  };

  const handleMonthChange = (increment) => {
    setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + increment, 1));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleExport = () => {
    const csvContent = convertToCSV(attendance);
    downloadCSV(csvContent, `attendance-${format(selectedMonth, 'yyyy-MM')}.csv`);
  };

  const convertToCSV = (data) => {
    const headers = ['Date', 'Day', 'Check In', 'Check Out', 'Total Hours', 'Status', 'Notes'];
    const csvRows = [headers.join(',')];
    
    data.forEach(row => {
      const values = [
        format(new Date(row.date), 'yyyy-MM-dd'),
        format(new Date(row.date), 'EEEE'),
        row.check_in ? formatTimeWithSeconds(row.check_in) : '',
        row.check_out ? formatTimeWithSeconds(row.check_out) : '',
        row.total_hours || '',
        row.status || '',
        row.notes || ''
      ];
      csvRows.push(values.map(v => `"${v}"`).join(','));
    });
    
    return csvRows.join('\n');
  };

  const downloadCSV = (content, filename) => {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600 mx-auto mb-3"></div>
          <p className="text-slate-600 text-sm">Loading attendance history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-white border-b border-slate-200/60 sticky top-0 z-50"
      >
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/dashboard')}
                className="flex items-center text-slate-600 hover:text-slate-800 text-sm transition-colors duration-200"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Dashboard
              </motion.button>
              <div className="h-4 w-px bg-slate-300"></div>
              <div>
                <h1 className="text-lg font-semibold text-slate-800">Attendance History</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track your daily attendance records
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-slate-800">{user?.first_name} {user?.last_name}</p>
                <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleLogout}
                className="text-sm text-slate-600 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-300 hover:border-slate-400 transition-colors duration-200"
              >
                Sign Out
              </motion.button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Summary Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6"
        >
          {[
            { label: 'Work Days', value: summary.totalDays, color: 'blue' },
            { label: 'Present', value: summary.presentDays, color: 'green' },
            { label: 'Absent', value: summary.absentDays, color: 'red' },
            { label: 'Late', value: summary.lateDays, color: 'amber' },
            { 
              label: 'Total Time', 
              value: formatDuration(summary.totalHours * 3600 + summary.totalMinutes * 60 + summary.totalSeconds), 
              color: 'purple',
              isTime: true 
            }
          ].map((item, index) => (
            <motion.div
              key={item.label}
              variants={itemVariants}
              className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">{item.label}</p>
                  <p className={`text-lg font-semibold text-slate-800 ${item.isTime ? 'text-sm font-mono' : ''}`}>
                    {item.value}
                  </p>
                </div>
                <div className={`w-8 h-8 bg-${item.color}-50 rounded-lg flex items-center justify-center`}>
                  <div className={`w-2 h-2 bg-${item.color}-500 rounded-full`}></div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Month Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs mb-4"
        >
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            <div className="flex items-center space-x-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleMonthChange(-1)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors duration-200"
              >
                <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </motion.button>
              
              <h2 className="text-base font-semibold text-slate-800 text-center min-w-[160px]">
                {format(selectedMonth, 'MMMM yyyy')}
              </h2>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleMonthChange(1)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors duration-200"
              >
                <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </motion.button>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExport}
              className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </motion.button>
          </div>
        </motion.div>

        {/* Attendance Records */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="space-y-3"
        >
          {attendance.length === 0 ? (
            <div className="bg-white rounded-lg p-8 text-center border border-slate-200/80 shadow-xs">
              <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-base font-medium text-slate-800 mb-1">
                No records found
              </h3>
              <p className="text-sm text-slate-600">
                No attendance records for {format(selectedMonth, 'MMMM yyyy')}
              </p>
            </div>
          ) : (
            attendance
              .sort((a, b) => new Date(b.date) - new Date(a.date))
              .map((record) => {
                const status = getStatusVariant(record);
                const duration = record.check_in && record.check_out 
                  ? differenceInSeconds(parseISO(record.check_out), parseISO(record.check_in))
                  : 0;

                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="text-center">
                          <p className="text-sm font-semibold text-slate-800">
                            {format(new Date(record.date), 'dd')}
                          </p>
                          <p className="text-xs text-slate-500">
                            {format(new Date(record.date), 'EEE')}
                          </p>
                        </div>
                        <div className="h-8 w-px bg-slate-200"></div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {format(new Date(record.date), 'MMMM yyyy')}
                          </p>
                          <div className="flex items-center space-x-3 mt-1">
                            <div className="flex items-center space-x-1">
                              <span className="text-xs text-slate-500">In:</span>
                              <span className="text-sm font-mono text-slate-800">
                                {formatTimeWithSeconds(record.check_in)}
                              </span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className="text-xs text-slate-500">Out:</span>
                              <span className="text-sm font-mono text-slate-800">
                                {formatTimeWithSeconds(record.check_out)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-sm font-mono font-medium text-slate-800">
                            {formatDuration(duration)}
                          </p>
                          <p className="text-xs text-slate-500">Duration</p>
                        </div>
                        
                        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${status.bg} ${status.text} ${status.border}`}>
                          {status.label}
                        </div>
                      </div>
                    </div>

                    {record.notes && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <p className="text-sm text-slate-600">
                          {record.notes}
                        </p>
                      </div>
                    )}
                  </motion.div>
                );
              })
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AttendanceHistory;