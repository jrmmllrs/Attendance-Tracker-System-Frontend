// src/components/LeaveRequests.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format, addDays, isWeekend } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

const LeaveRequests = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    leave_type: 'vacation',
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: format(new Date(), 'yyyy-MM-dd'),
    reason: ''
  });

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const fetchLeaveRequests = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/leave-requests');
      setLeaveRequests(response.data);
    } catch (error) {
      console.error('Error fetching leave requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await axios.post('http://localhost:5000/api/leave-requests', formData);
      
      setFormData({
        leave_type: 'vacation',
        start_date: format(new Date(), 'yyyy-MM-dd'),
        end_date: format(new Date(), 'yyyy-MM-dd'),
        reason: ''
      });
      setShowForm(false);
      fetchLeaveRequests();
    } catch (error) {
      console.error('Failed to submit leave request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'start_date' && new Date(value) > new Date(prev.end_date)) {
      setFormData(prev => ({
        ...prev,
        end_date: value
      }));
    }
  };

  const calculateWorkingDays = (start, end) => {
    let workingDays = 0;
    let current = new Date(start);
    const endDate = new Date(end);

    while (current <= endDate) {
      if (!isWeekend(current)) {
        workingDays++;
      }
      current = addDays(current, 1);
    }
    return workingDays;
  };

  const getStatusVariant = (status) => {
    const variants = {
      pending: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Pending' },
      approved: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Approved' },
      rejected: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Rejected' }
    };
    return variants[status] || variants.pending;
  };

  const getLeaveTypeVariant = (type) => {
    const variants = {
      vacation: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Vacation' },
      sick: { bg: 'bg-orange-50', text: 'text-orange-700', label: 'Sick Leave' },
      personal: { bg: 'bg-purple-50', text: 'text-purple-700', label: 'Personal' },
      emergency: { bg: 'bg-red-50', text: 'text-red-700', label: 'Emergency' }
    };
    return variants[type] || variants.vacation;
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const workingDays = calculateWorkingDays(formData.start_date, formData.end_date);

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
          <p className="text-slate-600 text-sm">Loading leave requests...</p>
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
                <h1 className="text-lg font-semibold text-slate-800">Leave Requests</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage your time off requests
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
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6"
        >
          <div>
            <h2 className="text-xl font-semibold text-slate-800 mb-1">My Leave Requests</h2>
            <p className="text-sm text-slate-600">Track and manage your time off</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowForm(!showForm)}
            className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {showForm ? 'Cancel' : 'New Request'}
          </motion.button>
        </motion.div>

        {/* Leave Request Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-lg p-6 border border-slate-200/80 shadow-xs mb-6 overflow-hidden"
            >
              <h3 className="text-lg font-semibold text-slate-800 mb-4">New Leave Request</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Leave Type
                    </label>
                    <select
                      name="leave_type"
                      value={formData.leave_type}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
                      required
                    >
                      <option value="vacation">Vacation</option>
                      <option value="sick">Sick Leave</option>
                      <option value="personal">Personal</option>
                      <option value="emergency">Emergency</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Duration
                    </label>
                    <input
                      type="text"
                      value={`${workingDays} working day(s)`}
                      disabled
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-600 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      name="start_date"
                      value={formData.start_date}
                      onChange={handleInputChange}
                      min={format(new Date(), 'yyyy-MM-dd')}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      End Date
                    </label>
                    <input
                      type="date"
                      name="end_date"
                      value={formData.end_date}
                      onChange={handleInputChange}
                      min={formData.start_date}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Reason
                  </label>
                  <textarea
                    name="reason"
                    value={formData.reason}
                    onChange={handleInputChange}
                    placeholder="Please provide a reason for your leave request..."
                    rows="3"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm resize-none"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 border border-slate-300 rounded-lg hover:border-slate-400 transition-colors duration-200"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={submitting}
                    className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors duration-200"
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Leave Requests List */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {leaveRequests.length === 0 ? (
            <motion.div
              variants={itemVariants}
              className="bg-white rounded-lg p-8 text-center border border-slate-200/80 shadow-xs"
            >
              <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-base font-medium text-slate-800 mb-2">
                No leave requests
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                You haven't submitted any leave requests yet.
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowForm(true)}
                className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
              >
                Create First Request
              </motion.button>
            </motion.div>
          ) : (
            leaveRequests
              .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
              .map((request) => {
                const status = getStatusVariant(request.status);
                const leaveType = getLeaveTypeVariant(request.leave_type);
                const workingDays = calculateWorkingDays(request.start_date, request.end_date);

                return (
                  <motion.div
                    key={request.id}
                    variants={itemVariants}
                    className="bg-white rounded-lg p-4 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow duration-200"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${leaveType.bg} ${leaveType.text} ${leaveType.border}`}>
                          {leaveType.label}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-800 mb-1">
                            {format(new Date(request.start_date), 'MMM dd')} - {format(new Date(request.end_date), 'MMM dd, yyyy')}
                          </p>
                          <p className="text-sm text-slate-600">
                            {request.reason}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-sm font-medium text-slate-800">{workingDays} days</p>
                          <p className="text-xs text-slate-500">Duration</p>
                        </div>
                        
                        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${status.bg} ${status.text} ${status.border}`}>
                          {status.label}
                        </div>
                        
                        <div className="text-right hidden sm:block">
                          <p className="text-xs text-slate-500">
                            {format(new Date(request.created_at), 'MMM dd, yyyy')}
                          </p>
                          <p className="text-xs text-slate-400">Submitted</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default LeaveRequests;