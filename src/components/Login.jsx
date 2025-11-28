// src/components/Login.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [registerData, setRegisterData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    department: '',
    position: '',
    start_date: '',
    end_date: '',
    profile_picture: ''
  });

  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(email, password);
    if (!result.success) {
      setError(result.error);
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate required fields
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    // Check if all required fields are filled
    const requiredFields = ['first_name', 'last_name', 'department', 'position', 'start_date'];
    const missingFields = requiredFields.filter(field => !registerData[field]);
    
    if (missingFields.length > 0) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
          ...registerData
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const loginResult = await login(email, password);
        if (!loginResult.success) {
          setError('Registration successful! Please login.');
          setIsRegister(false);
          resetForm();
        }
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('Network error. Please try again.');
    }
    setLoading(false);
  };

  const handleRegisterChange = (e) => {
    setRegisterData({
      ...registerData,
      [e.target.name]: e.target.value
    });
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setRegisterData({
      first_name: '',
      last_name: '',
      phone: '',
      department: '',
      position: '',
      start_date: '',
      end_date: '',
      profile_picture: ''
    });
    setError('');
  };

  const departments = [
    'Software Engineering',
    'Frontend Development',
    'Backend Development',
    'Full Stack Development',
    'Mobile Development',
    'Data Science',
    'Machine Learning',
    'UI/UX Design',
    'Product Management',
    'Quality Assurance',
    'DevOps',
    'Cloud Engineering',
    'Cybersecurity',
    'Digital Marketing',
    'Content Marketing',
    'Social Media Marketing',
    'Graphic Design',
    'Video Editing',
    'Human Resources',
    'Finance & Accounting',
    'Business Development',
    'Sales',
    'Customer Support',
    'Operations',
    'Research & Development'
  ];

  const positions = [
    'Software Engineering Intern',
    'Frontend Development Intern',
    'Backend Development Intern',
    'Full Stack Development Intern',
    'Mobile Development Intern',
    'Data Science Intern',
    'Machine Learning Intern',
    'UI/UX Design Intern',
    'Product Management Intern',
    'Quality Assurance Intern',
    'DevOps Intern',
    'Cloud Engineering Intern',
    'Cybersecurity Intern',
    'Digital Marketing Intern',
    'Content Marketing Intern',
    'Social Media Marketing Intern',
    'Graphic Design Intern',
    'Video Editing Intern',
    'HR Intern',
    'Finance Intern',
    'Business Development Intern',
    'Sales Intern',
    'Customer Support Intern',
    'Operations Intern',
    'Research & Development Intern'
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-2xl"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-xl">W</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">WorkFlow</h1>
          <p className="text-slate-600 text-sm">
            {isRegister ? 'Complete your internship registration' : 'Sign in to your account'}
          </p>
        </div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm"
        >
          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Toggle Buttons */}
          <div className="flex bg-slate-100 rounded-lg p-1 mb-6">
            <button
              onClick={() => {
                setIsRegister(false);
                resetForm();
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
                !isRegister
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => {
                setIsRegister(true);
                resetForm();
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
                isRegister
                  ? 'bg-white text-slate-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={isRegister ? handleRegister : handleLogin}>
            <div className="space-y-4">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your.email@company.com"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Password *
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                />
                {isRegister && (
                  <p className="mt-1 text-xs text-slate-500">
                    Must be at least 6 characters long
                  </p>
                )}
              </div>

              {/* Registration Fields */}
              <AnimatePresence>
                {isRegister && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.4 }}
                    className="space-y-4 overflow-hidden"
                  >
                    {/* Confirm Password */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        placeholder="Confirm your password"
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                      />
                    </div>

                    {/* Name Row */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          First Name *
                        </label>
                        <input
                          type="text"
                          name="first_name"
                          value={registerData.first_name}
                          onChange={handleRegisterChange}
                          required
                          placeholder="First name"
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Last Name *
                        </label>
                        <input
                          type="text"
                          name="last_name"
                          value={registerData.last_name}
                          onChange={handleRegisterChange}
                          required
                          placeholder="Last name"
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={registerData.phone}
                        onChange={handleRegisterChange}
                        placeholder="+1 (555) 123-4567"
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                      />
                    </div>

                    {/* Department & Position Row */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Department *
                        </label>
                        <select
                          name="department"
                          value={registerData.department}
                          onChange={handleRegisterChange}
                          required
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                        >
                          <option value="">Select Department</option>
                          {departments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Position *
                        </label>
                        <select
                          name="position"
                          value={registerData.position}
                          onChange={handleRegisterChange}
                          required
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                        >
                          <option value="">Select Position</option>
                          {positions.map(pos => (
                            <option key={pos} value={pos}>{pos}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Internship Dates */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Start Date *
                        </label>
                        <input
                          type="date"
                          name="start_date"
                          value={registerData.start_date}
                          onChange={handleRegisterChange}
                          required
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          End Date
                        </label>
                        <input
                          type="date"
                          name="end_date"
                          value={registerData.end_date}
                          onChange={handleRegisterChange}
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                        />
                      </div>
                    </div>

                    {/* Profile Picture URL */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Profile Picture URL (Optional)
                      </label>
                      <input
                        type="url"
                        name="profile_picture"
                        value={registerData.profile_picture}
                        onChange={handleRegisterChange}
                        placeholder="https://example.com/photo.jpg"
                        className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent text-sm transition-colors duration-200"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 mt-2"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    {isRegister ? 'Creating Account...' : 'Signing In...'}
                  </div>
                ) : (
                  isRegister ? 'Complete Registration' : 'Sign In'
                )}
              </button>
            </div>
          </form>

          {/* Required Fields Note */}
          {isRegister && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-700">
                * Required fields must be filled
              </p>
            </div>
          )}

          {/* Toggle Section */}
          <div className="mt-6 pt-4 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-600">
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  resetForm();
                }}
                className="text-slate-800 hover:text-slate-600 font-medium transition-colors duration-200"
              >
                {isRegister ? 'Sign In' : 'Create Account'}
              </button>
            </p>
          </div>
        </motion.div>

        {/* Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-6"
        >
          <p className="text-xs text-slate-500">
            Professional Internship Management System
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Login;