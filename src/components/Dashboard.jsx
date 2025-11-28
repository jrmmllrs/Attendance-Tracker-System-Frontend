// src/components/Dashboard.js
import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { format, differenceInSeconds } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchTodayAttendance();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchTodayAttendance = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const response = await axios.get(
        `http://localhost:5000/api/attendance/history?date=${today}`
      );
      if (response.data.length > 0) {
        setTodayAttendance(response.data[0]);
      }
    } catch (error) {
      console.error("Error fetching attendance:", error);
    }
  };

  const calculateCurrentHours = () => {
    if (!todayAttendance?.check_in || todayAttendance?.check_out) return todayAttendance?.total_hours || 0;
    
    const checkInTime = new Date(todayAttendance.check_in);
    const secondsWorked = differenceInSeconds(currentTime, checkInTime);
    const hoursWorked = secondsWorked / 3600;
    return Math.max(hoursWorked, 0);
  };

  const formatHours = (hours) => {
    if (hours === 0) return "0h 0m";
    
    const totalHours = Math.floor(hours);
    const minutes = Math.floor((hours - totalHours) * 60);
    const seconds = Math.floor(((hours - totalHours) * 60 - minutes) * 60);
    
    if (totalHours > 0) {
      return `${totalHours}h ${minutes}m`;
    }
    return `${minutes}m ${seconds}s`;
  };

  const handleCheckIn = async () => {
    setLoading(true);
    setMessage("");
    try {
      await axios.post("http://localhost:5000/api/attendance/check-in");
      setMessage("Checked in successfully!");
      fetchTodayAttendance();
    } catch (error) {
      setMessage(error.response?.data?.error || "Check-in failed");
    }
    setLoading(false);
  };

  const handleCheckOut = async () => {
    setLoading(true);
    setMessage("");
    try {
      await axios.post("http://localhost:5000/api/attendance/check-out");
      setMessage("Checked out successfully!");
      fetchTodayAttendance();
    } catch (error) {
      setMessage(error.response?.data?.error || "Check-out failed");
    }
    setLoading(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navigateTo = (path) => {
    navigate(path);
  };

  const currentHours = calculateCurrentHours();
  const isWorking = todayAttendance?.check_in && !todayAttendance?.check_out;

  return (
    <div className="min-h-screen bg-slate-50/60">
      {/* Header */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-white/80 backdrop-blur-sm border-b border-slate-200/60 sticky top-0 z-50"
      >
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-semibold text-sm">W</span>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-slate-800">WorkFlow</h1>
                <p className="text-xs text-slate-500">
                  {format(new Date(), "MMM dd, yyyy")}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-slate-800">
                  {user?.first_name} {user?.last_name}
                </p>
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
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mb-8"
        >
          <h1 className="text-2xl font-semibold text-slate-800 mb-1">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}, {user?.first_name}
          </h1>
          <p className="text-slate-600 text-sm">Track your work time precisely</p>
        </motion.div>

        {/* Current Time & Status */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-xs mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 mb-1">Current Time</p>
              <p className="text-xl font-mono font-medium text-slate-800">
                {format(currentTime, "HH:mm:ss")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500 mb-1">Status</p>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${isWorking ? 'bg-green-500 animate-pulse' : todayAttendance ? 'bg-blue-500' : 'bg-slate-400'}`}></div>
                <span className="text-sm font-medium text-slate-800">
                  {isWorking ? 'Working' : todayAttendance ? 'Completed' : 'Not Started'}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Attendance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* Check-in Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-slate-700">Check-in</h3>
              <div className={`w-1.5 h-1.5 rounded-full ${todayAttendance ? 'bg-green-500' : 'bg-slate-300'}`}></div>
            </div>
            <div className="mb-4">
              {todayAttendance ? (
                <p className="text-2xl font-semibold text-slate-800">
                  {format(new Date(todayAttendance.check_in), "HH:mm")}
                </p>
              ) : (
                <p className="text-2xl font-semibold text-slate-400">--:--</p>
              )}
            </div>
            {!todayAttendance && (
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleCheckIn}
                disabled={loading}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors duration-200"
              >
                {loading ? "Processing..." : "Check In"}
              </motion.button>
            )}
          </motion.div>

          {/* Check-out Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4 }}
            className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-slate-700">Check-out</h3>
              <div className={`w-1.5 h-1.5 rounded-full ${todayAttendance?.check_out ? 'bg-blue-500' : todayAttendance ? 'bg-amber-500' : 'bg-slate-300'}`}></div>
            </div>
            <div className="mb-4">
              {todayAttendance?.check_out ? (
                <p className="text-2xl font-semibold text-slate-800">
                  {format(new Date(todayAttendance.check_out), "HH:mm")}
                </p>
              ) : (
                <p className="text-2xl font-semibold text-slate-400">--:--</p>
              )}
            </div>
            {todayAttendance && !todayAttendance.check_out && (
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleCheckOut}
                disabled={loading}
                className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors duration-200"
              >
                {loading ? "Processing..." : "Check Out"}
              </motion.button>
            )}
          </motion.div>

          {/* Total Hours Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-slate-700">Total Hours</h3>
              <div className={`w-1.5 h-1.5 rounded-full ${currentHours > 0 ? 'bg-purple-500' : 'bg-slate-300'}`}></div>
            </div>
            <div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentHours}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.2, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="text-2xl font-semibold text-slate-800 font-mono"
                >
                  {formatHours(currentHours)}
                </motion.p>
              </AnimatePresence>
              {isWorking && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-green-600 mt-1 font-medium"
                >
                  Live updating...
                </motion.p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.6 }}
        >
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { path: "/attendance", label: "History", color: "blue" },
              { path: "/leave", label: "Leave", color: "green" },
              { path: "/overtime", label: "Overtime", color: "amber" },
              ...(user?.role === "admin" ? [{ path: "/admin", label: "Admin", color: "purple" }] : [])
            ].map((action, index) => (
              <motion.button
                key={action.path}
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigateTo(action.path)}
                className="bg-white rounded-lg p-4 border border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all duration-200 text-left"
              >
                <div className={`w-8 h-8 bg-${action.color}-50 rounded-lg flex items-center justify-center mb-2`}>
                  <div className={`w-3 h-3 border border-${action.color}-500 rounded-sm`}></div>
                </div>
                <h3 className="text-sm font-medium text-slate-800">{action.label}</h3>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Status Message */}
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className={`fixed bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-3 rounded-lg border ${
                message.includes("successfully")
                  ? "bg-green-50 border-green-200 text-green-700"
                  : "bg-red-50 border-red-200 text-red-700"
              } shadow-lg backdrop-blur-sm`}
            >
              <div className="flex items-center space-x-2">
                <div className={`w-1.5 h-1.5 rounded-full ${message.includes("successfully") ? "bg-green-500" : "bg-red-500"}`}></div>
                <span className="text-sm font-medium">{message}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Dashboard;