// src/components/AdminDashboard.js
import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { format, parseISO, differenceInSeconds } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalInterns: 0,
    presentToday: 0,
    absentToday: 0,
    pendingLeaves: 0,
    pendingOvertime: 0,
    totalHoursWorked: 0,
    avgHoursPerIntern: 0
  });
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [pendingOvertime, setPendingOvertime] = useState([]);
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [overtimeHistory, setOvertimeHistory] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [historyFilter, setHistoryFilter] = useState("all");

  useEffect(() => {
    fetchDashboardData();
  }, [selectedDate]);

  useEffect(() => {
    if (activeTab === "leaveHistory" || activeTab === "overtimeHistory") {
      fetchRequestHistory();
    }
  }, [activeTab, historyFilter]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      const [attendanceRes, leavesRes, internsRes, overtimeRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/admin/attendance?date=${dateStr}`),
        axios.get("http://localhost:5000/api/admin/leave-requests?status=pending"),
        axios.get("http://localhost:5000/api/admin/interns"),
        axios.get("http://localhost:5000/api/admin/overtime-requests?status=pending")
      ]);

      setTodayAttendance(attendanceRes.data);
      setPendingLeaves(leavesRes.data);
      setPendingOvertime(overtimeRes.data);

      const presentCount = attendanceRes.data.filter((a) => a.check_in).length;
      
      const totalSeconds = attendanceRes.data.reduce((total, record) => {
        if (record.check_in && record.check_out) {
          const checkIn = parseISO(record.check_in);
          const checkOut = parseISO(record.check_out);
          return total + differenceInSeconds(checkOut, checkIn);
        }
        return total;
      }, 0);

      const totalHoursWorked = (totalSeconds / 3600).toFixed(2);
      const avgHoursPerIntern = presentCount > 0 ? (totalHoursWorked / presentCount).toFixed(2) : 0;

      setStats({
        totalInterns: internsRes.data.length,
        presentToday: presentCount,
        absentToday: internsRes.data.length - presentCount,
        pendingLeaves: leavesRes.data.length,
        pendingOvertime: overtimeRes.data.length,
        totalHoursWorked,
        avgHoursPerIntern
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRequestHistory = async () => {
    try {
      if (activeTab === "leaveHistory") {
        const leaveHistoryRes = await axios.get("http://localhost:5000/api/admin/leave-requests");
        setLeaveHistory(leaveHistoryRes.data);
      } else if (activeTab === "overtimeHistory") {
        const overtimeHistoryRes = await axios.get("http://localhost:5000/api/admin/overtime-requests");
        setOvertimeHistory(overtimeHistoryRes.data);
      }
    } catch (error) {
      console.error("Error fetching request history:", error);
    }
  };

  const handleApproveLeave = async (leaveId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/admin/leave-requests/${leaveId}`,
        { status: "approved" }
      );
      fetchDashboardData();
      if (activeTab === "leaveHistory") {
        fetchRequestHistory();
      }
    } catch (error) {
      console.error("Error approving leave:", error);
    }
  };

  const handleRejectLeave = async (leaveId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/admin/leave-requests/${leaveId}`,
        { status: "rejected" }
      );
      fetchDashboardData();
      if (activeTab === "leaveHistory") {
        fetchRequestHistory();
      }
    } catch (error) {
      console.error("Error rejecting leave:", error);
    }
  };

  const handleApproveOvertime = async (overtimeId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/admin/overtime-requests/${overtimeId}`,
        { status: "approved" }
      );
      fetchDashboardData();
      if (activeTab === "overtimeHistory") {
        fetchRequestHistory();
      }
    } catch (error) {
      console.error("Error approving overtime:", error);
    }
  };

  const handleRejectOvertime = async (overtimeId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/admin/overtime-requests/${overtimeId}`,
        { status: "rejected" }
      );
      fetchDashboardData();
      if (activeTab === "overtimeHistory") {
        fetchRequestHistory();
      }
    } catch (error) {
      console.error("Error rejecting overtime:", error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getStatusVariant = (status) => {
    const variants = {
      pending: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Pending' },
      approved: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Approved' },
      rejected: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Rejected' }
    };
    return variants[status] || variants.pending;
  };

  const getAttendanceStatusVariant = (attendance) => {
    if (!attendance.check_in) {
      return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Absent' };
    }
    if (attendance.status === "late") {
      return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Late' };
    }
    return { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Present' };
  };

  const formatTimeWithSeconds = (dateString) => {
    if (!dateString) return '-';
    return format(parseISO(dateString), 'HH:mm:ss');
  };

  const calculateDuration = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return '-';
    
    const start = parseISO(checkIn);
    const end = parseISO(checkOut);
    const seconds = differenceInSeconds(end, start);
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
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

  // Leave History Tab Component
  const LeaveHistoryTab = () => {
    const filteredLeaves = leaveHistory.filter(leave => 
      historyFilter === 'all' || leave.status === historyFilter
    );

    return (
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              Leave Request History ({filteredLeaves.length})
            </h3>
            <p className="text-sm text-slate-600 mt-1">All leave requests from interns</p>
          </div>
          <div className="flex items-center space-x-3">
            <select
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {filteredLeaves.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-lg">
            <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm text-slate-600">
              {historyFilter === 'all' 
                ? "No leave requests found"
                : `No ${historyFilter} leave requests found`
              }
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLeaves.map((leave) => {
              const startDate = new Date(leave.start_date);
              const endDate = new Date(leave.end_date);
              const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
              const status = getStatusVariant(leave.status);
              
              return (
                <motion.div
                  key={leave.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start space-x-3 mb-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 text-sm font-medium">
                          {leave.first_name?.[0]}{leave.last_name?.[0]}
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <h4 className="text-sm font-medium text-slate-800">
                              {leave.first_name} {leave.last_name}
                            </h4>
                            <div className={`px-2 py-1 rounded text-xs font-medium border ${status.bg} ${status.text} ${status.border}`}>
                              {status.label}
                            </div>
                          </div>
                          <p className="text-xs text-slate-500 mb-2">{leave.department}</p>
                          <div className="flex flex-wrap gap-2">
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                              {leave.leave_type}
                            </span>
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                              {days} day(s)
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="text-sm text-slate-700">
                          <span className="font-medium">Period: </span>
                          {format(startDate, "MMM dd")} - {format(endDate, "MMM dd, yyyy")}
                        </div>
                        <div className="text-sm text-slate-700">
                          <span className="font-medium">Reason: </span>
                          {leave.reason}
                        </div>
                        <div className="text-xs text-slate-500">
                          Submitted: {format(new Date(leave.created_at), "MMM dd, yyyy 'at' HH:mm")}
                        </div>
                      </div>
                    </div>
                    
                    {leave.status === 'pending' && (
                      <div className="flex space-x-2">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleApproveLeave(leave.id)}
                          className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                        >
                          Approve
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleRejectLeave(leave.id)}
                          className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                        >
                          Reject
                        </motion.button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // Overtime History Tab Component
  const OvertimeHistoryTab = () => {
    const filteredOvertime = overtimeHistory.filter(overtime => 
      historyFilter === 'all' || overtime.status === historyFilter
    );

    return (
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              Overtime Request History ({filteredOvertime.length})
            </h3>
            <p className="text-sm text-slate-600 mt-1">All overtime requests from interns</p>
          </div>
          <div className="flex items-center space-x-3">
            <select
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {filteredOvertime.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-lg">
            <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm text-slate-600">
              {historyFilter === 'all' 
                ? "No overtime requests found"
                : `No ${historyFilter} overtime requests found`
              }
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOvertime.map((overtime) => {
              const status = getStatusVariant(overtime.status);
              
              return (
                <motion.div
                  key={overtime.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start space-x-3 mb-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 text-sm font-medium">
                          {overtime.first_name?.[0]}{overtime.last_name?.[0]}
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <h4 className="text-sm font-medium text-slate-800">
                              {overtime.first_name} {overtime.last_name}
                            </h4>
                            <div className={`px-2 py-1 rounded text-xs font-medium border ${status.bg} ${status.text} ${status.border}`}>
                              {status.label}
                            </div>
                          </div>
                          <p className="text-xs text-slate-500 mb-2">{overtime.department}</p>
                          <div className="flex flex-wrap gap-2">
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                              {overtime.hours} hours
                            </span>
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                              {format(new Date(overtime.date), "MMM dd, yyyy")}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="text-sm text-slate-700">
                          <span className="font-medium">Reason: </span>
                          {overtime.reason}
                        </div>
                        <div className="text-xs text-slate-500">
                          Submitted: {format(new Date(overtime.created_at), "MMM dd, yyyy 'at' HH:mm")}
                        </div>
                      </div>
                    </div>
                    
                    {overtime.status === 'pending' && (
                      <div className="flex space-x-2">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleApproveOvertime(overtime.id)}
                          className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                        >
                          Approve
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleRejectOvertime(overtime.id)}
                          className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                        >
                          Reject
                        </motion.button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-600 mx-auto mb-3"></div>
          <p className="text-slate-600 text-sm">Loading admin dashboard...</p>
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
                onClick={() => navigate("/dashboard")}
                className="flex items-center text-slate-600 hover:text-slate-800 text-sm transition-colors duration-200"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Dashboard
              </motion.button>
              <div className="h-4 w-px bg-slate-300"></div>
              <div>
                <h1 className="text-lg font-semibold text-slate-800">Admin Dashboard</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage interns and requests
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-slate-800">Welcome, Admin</p>
                <p className="text-xs text-slate-500">{user?.first_name} {user?.last_name}</p>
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
        {/* Stats Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6"
        >
          {[
            { label: 'Total Interns', value: stats.totalInterns, color: 'blue' },
            { label: 'Present Today', value: stats.presentToday, color: 'green' },
            { label: 'Absent Today', value: stats.absentToday, color: 'red' },
            { label: 'Pending Leaves', value: stats.pendingLeaves, color: 'amber' },
            { label: 'Pending Overtime', value: stats.pendingOvertime, color: 'purple' },
            { label: 'Total Hours', value: `${stats.totalHoursWorked}h`, color: 'indigo' },
            { label: 'Avg Hours', value: `${stats.avgHoursPerIntern}h`, color: 'cyan' }
          ].map((item, index) => (
            <motion.div
              key={item.label}
              variants={itemVariants}
              className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1">{item.label}</p>
                  <p className="text-lg font-semibold text-slate-800">{item.value}</p>
                </div>
                <div className={`w-8 h-8 bg-${item.color}-50 rounded-lg flex items-center justify-center`}>
                  <div className={`w-2 h-2 bg-${item.color}-500 rounded-full`}></div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Date Selection */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs mb-6"
        >
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center space-x-3">
              <label className="text-sm font-medium text-slate-700">View Date:</label>
              <input
                type="date"
                value={format(selectedDate, "yyyy-MM-dd")}
                onChange={(e) => setSelectedDate(parseISO(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
              />
            </div>
            <div className="text-sm text-slate-600">
              {format(selectedDate, "MMMM dd, yyyy")}
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="border-b border-slate-200/50">
            <nav className="flex overflow-x-auto">
              {[
                { key: "overview", label: "Today's Attendance", count: null },
                { key: "leaves", label: "Leave Requests", count: stats.pendingLeaves },
                { key: "overtime", label: "Overtime Requests", count: stats.pendingOvertime },
                { key: "leaveHistory", label: "Leave History", count: null },
                { key: "overtimeHistory", label: "Overtime History", count: null }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center whitespace-nowrap py-3 px-4 border-b-2 text-sm font-medium transition-colors duration-200 ${
                    activeTab === tab.key
                      ? "border-slate-800 text-slate-800 bg-slate-50"
                      : "border-transparent text-slate-600 hover:text-slate-800 hover:border-slate-300"
                  }`}
                >
                  {tab.label}
                  {tab.count !== null && tab.count > 0 && (
                    <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-5 h-5 flex items-center justify-center">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-4">
            {activeTab === "overview" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-800">Today's Attendance</h3>
                  <span className="text-sm text-slate-600">{todayAttendance.length} interns</span>
                </div>

                {todayAttendance.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 rounded-lg">
                    <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <p className="text-sm text-slate-600">No attendance records for today</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {todayAttendance.map((attendance) => {
                      const status = getAttendanceStatusVariant(attendance);
                      
                      return (
                        <motion.div
                          key={attendance.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 text-sm font-medium">
                                {attendance.first_name?.[0]}{attendance.last_name?.[0]}
                              </div>
                              <div>
                                <h4 className="text-sm font-medium text-slate-800">
                                  {attendance.first_name} {attendance.last_name}
                                </h4>
                                <p className="text-xs text-slate-500">{attendance.department}</p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-4">
                              <div className="text-right">
                                <div className="text-sm text-slate-800 space-y-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xs text-slate-500">In:</span>
                                    <span className="font-mono text-sm">{formatTimeWithSeconds(attendance.check_in)}</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xs text-slate-500">Out:</span>
                                    <span className="font-mono text-sm">{formatTimeWithSeconds(attendance.check_out)}</span>
                                  </div>
                                </div>
                              </div>
                              
                              <div className={`px-3 py-1 rounded-full text-xs font-medium border ${status.bg} ${status.text} ${status.border}`}>
                                {status.label}
                              </div>
                            </div>
                          </div>

                          {attendance.check_in && attendance.check_out && (
                            <div className="mt-3 pt-3 border-t border-slate-100">
                              <div className="text-sm text-slate-700">
                                <span className="font-medium">Total Time: </span>
                                {calculateDuration(attendance.check_in, attendance.check_out)}
                              </div>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "leaves" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-800">
                    Pending Leave Requests ({pendingLeaves.length})
                  </h3>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab("leaveHistory")}
                    className="text-sm text-slate-600 hover:text-slate-800 border border-slate-300 hover:border-slate-400 px-3 py-1.5 rounded-lg transition-colors duration-200"
                  >
                    View History
                  </motion.button>
                </div>

                {pendingLeaves.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 rounded-lg">
                    <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <p className="text-sm text-slate-600">No pending leave requests</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingLeaves.map((leave) => {
                      const startDate = new Date(leave.start_date);
                      const endDate = new Date(leave.end_date);
                      const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
                      
                      return (
                        <motion.div
                          key={leave.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-start space-x-3 mb-3">
                                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 text-sm font-medium">
                                  {leave.first_name?.[0]}{leave.last_name?.[0]}
                                </div>
                                <div className="flex-1">
                                  <h4 className="text-sm font-medium text-slate-800">
                                    {leave.first_name} {leave.last_name}
                                  </h4>
                                  <p className="text-xs text-slate-500 mb-2">{leave.department}</p>
                                  <div className="flex flex-wrap gap-2">
                                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                      {leave.leave_type}
                                    </span>
                                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                                      {days} day(s)
                                    </span>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="space-y-2">
                                <div className="text-sm text-slate-700">
                                  <span className="font-medium">Period: </span>
                                  {format(startDate, "MMM dd")} - {format(endDate, "MMM dd, yyyy")}
                                </div>
                                <div className="text-sm text-slate-700">
                                  <span className="font-medium">Reason: </span>
                                  {leave.reason}
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex space-x-2">
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleApproveLeave(leave.id)}
                                className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                              >
                                Approve
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleRejectLeave(leave.id)}
                                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                              >
                                Reject
                              </motion.button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "overtime" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-800">
                    Pending Overtime Requests ({pendingOvertime.length})
                  </h3>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab("overtimeHistory")}
                    className="text-sm text-slate-600 hover:text-slate-800 border border-slate-300 hover:border-slate-400 px-3 py-1.5 rounded-lg transition-colors duration-200"
                  >
                    View History
                  </motion.button>
                </div>

                {pendingOvertime.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 rounded-lg">
                    <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <p className="text-sm text-slate-600">No pending overtime requests</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingOvertime.map((overtime) => (
                      <motion.div
                        key={overtime.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-start space-x-3 mb-3">
                              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 text-sm font-medium">
                                {overtime.first_name?.[0]}{overtime.last_name?.[0]}
                              </div>
                              <div className="flex-1">
                                <h4 className="text-sm font-medium text-slate-800">
                                  {overtime.first_name} {overtime.last_name}
                                </h4>
                                <p className="text-xs text-slate-500 mb-2">{overtime.department}</p>
                                <div className="flex flex-wrap gap-2">
                                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                                    {overtime.hours} hours
                                  </span>
                                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                    {format(new Date(overtime.date), "MMM dd, yyyy")}
                                  </span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="text-sm text-slate-700">
                              <span className="font-medium">Reason: </span>
                              {overtime.reason}
                            </div>
                          </div>
                          
                          <div className="flex space-x-2">
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleApproveOvertime(overtime.id)}
                              className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                            >
                              Approve
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleRejectOvertime(overtime.id)}
                              className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                            >
                              Reject
                            </motion.button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "leaveHistory" && <LeaveHistoryTab />}
            {activeTab === "overtimeHistory" && <OvertimeHistoryTab />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;