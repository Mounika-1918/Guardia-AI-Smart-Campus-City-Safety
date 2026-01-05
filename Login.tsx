
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Shield, Mail, Phone, Lock, ChevronRight, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LoginProps {
  onLogin: (user: User) => void;
  isAdmin?: boolean;
}

const Login: React.FC<LoginProps> = ({ onLogin, isAdmin }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const validateEmail = (email: string) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier) {
      setError('Please enter your credentials.');
      return;
    }

    const trimmedId = identifier.trim();
    const isEmail = trimmedId.includes('@');
    const isNumeric = /^\d+$/.test(trimmedId);

    // Validation Logic
    if (isEmail) {
      if (!validateEmail(trimmedId)) {
        setError('Please enter a valid email address.');
        return;
      }
    } else if (isNumeric) {
      if (trimmedId.length !== 10) {
        setError('Mobile number must be exactly 10 digits.');
        return;
      }
    } else {
      setError('Enter a valid 10-digit mobile number or email.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    // Generate a deterministic ID based on the identifier to ensure persistence across logins.
    // We use the raw input for case sensitivity as requested.
    const stableId = isAdmin ? 'admin1' : `user_${btoa(trimmedId).replace(/=/g, '').slice(0, 12)}`;

    const mockUser: User = {
      id: stableId,
      name: isAdmin ? 'Authority Officer' : (isEmail ? trimmedId.split('@')[0] : 'Citizen'),
      contact: trimmedId,
      role: isAdmin ? 'ADMIN' : 'USER'
    };
    
    onLogin(mockUser);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden transition-all">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="bg-blue-600 p-4 rounded-2xl shadow-lg shadow-blue-200">
              <Shield size={40} className="text-white" />
            </div>
          </div>
          
          <h2 className="text-center text-3xl font-extrabold text-gray-900 mb-2">
            {isAdmin ? 'Authority Portal' : 'Welcome to Guardia-AI'}
          </h2>
          <p className="text-center text-gray-500 mb-8 text-sm">
            {isAdmin 
              ? 'Authorized personnel only. Access surveillance and incident management.' 
              : 'Sign in to report safety concerns and keep your campus safe.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">
                {isAdmin ? 'Service Identifier' : 'Mobile (10 Digits) or Email'}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  {identifier.includes('@') ? <Mail size={18} /> : <Phone size={18} />}
                </div>
                <input
                  type="text"
                  required
                  className={`block w-full pl-11 pr-3 py-3.5 border ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'} rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none font-medium text-gray-900 placeholder:text-gray-400`}
                  placeholder={isAdmin ? 'officer@police.gov' : 'Email or 10-digit number'}
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  required
                  className={`block w-full pl-11 pr-3 py-3.5 border ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'} rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none font-medium text-gray-900 placeholder:text-gray-400`}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-1">
                <AlertCircle size={16} className="shrink-0" />
                <span className="text-xs font-bold leading-tight">{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-4 px-4 border border-transparent rounded-xl shadow-lg text-sm font-black uppercase tracking-widest text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all active:scale-[0.98]"
            >
              Secure Access <ChevronRight size={18} />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-100 flex justify-center">
            {isAdmin ? (
              <Link to="/login" className="text-xs font-black text-blue-600 hover:text-blue-500 uppercase tracking-widest">
                Back to Citizen Access
              </Link>
            ) : (
              <Link to="/admin-login" className="text-xs font-black text-gray-400 hover:text-blue-600 uppercase tracking-widest group">
                Department login? <span className="text-blue-600 group-hover:underline">Click Here</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
