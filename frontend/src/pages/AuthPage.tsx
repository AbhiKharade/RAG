import { useState } from 'react';
import { MessageSquare, ArrowRight, Mail, Lock, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser, registerUser, resetPassword } from '../services/api';
import { cn } from '../lib/utils';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const data = await loginUser({ email, password, full_name: "" });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('isAuthenticated', 'true');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const data = await registerUser({ email, password, full_name: fullName });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('isAuthenticated', 'true');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    setIsLoading(true);
    try {
      const data = await resetPassword(email);
      setResetMessage(data.message || 'Password reset link sent to your email.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to send reset link');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden selection:bg-blue-500/30">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-600/30 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-violet-600/20 blur-[120px] rounded-full pointer-events-none" />

      {/* Back to Home */}
      <Link to="/" className="absolute top-8 left-8 text-slate-400 hover:text-white flex items-center gap-2 font-medium transition-colors z-20">
        <ArrowRight className="rotate-180" size={20} /> Back to Home
      </Link>

      {/* 3D Perspective Container */}
      <div className="w-full max-w-md" style={{ perspective: '1200px' }}>
        
        {/* Flipping Card */}
        <div 
          className="relative w-full transition-all duration-1000 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ 
            transformStyle: 'preserve-3d',
            transform: isLogin ? 'rotateY(0deg)' : 'rotateY(180deg)',
            height: '560px'
          }}
        >
          {/* ---------------- FRONT SIDE: LOGIN ---------------- */}
          <div 
            className="absolute inset-0 w-full h-full p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl flex flex-col justify-center"
            style={{ backfaceVisibility: 'hidden' }}
          >
            {isForgotPassword ? (
              <>
                <div className="flex justify-center mb-6">
                  <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-500/20">
                    <Lock className="text-white" size={28} />
                  </div>
                </div>
                <h2 className="text-3xl font-extrabold text-white text-center mb-2">Reset Password</h2>
                <p className="text-slate-400 text-center mb-4">Enter your email to receive a reset link.</p>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg text-sm mb-4 text-center">
                    {error}
                  </div>
                )}
                {resetMessage && (
                  <div className="bg-green-500/10 border border-green-500/50 text-green-400 px-4 py-2 rounded-lg text-sm mb-4 text-center">
                    {resetMessage}
                  </div>
                )}

                <form onSubmit={handleForgotPassword} className="space-y-5">
                  <div>
                    <label className="text-sm font-medium text-slate-300 block mb-1.5">Email Address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Mail size={18} className="text-slate-500" />
                      </div>
                      <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <button disabled={isLoading} type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-900/30 transition-all active:scale-[0.98] disabled:opacity-50">
                    {isLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </form>

                <div className="mt-8 flex items-center justify-center gap-2 text-slate-400 text-sm">
                  Remember your password? 
                  <button type="button" onClick={() => { setIsForgotPassword(false); setError(''); setResetMessage(''); }} className="text-white font-bold hover:text-blue-400 transition-colors">
                    Sign in
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-center mb-6">
                  <div className="bg-blue-600 p-3 rounded-2xl shadow-lg shadow-blue-500/20">
                    <MessageSquare className="text-white" size={28} />
                  </div>
                </div>
                <h2 className="text-3xl font-extrabold text-white text-center mb-2">Welcome Back</h2>
                <p className="text-slate-400 text-center mb-4">Sign in to continue to RAG Assistant.</p>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg text-sm mb-4 text-center">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <label className="text-sm font-medium text-slate-300 block mb-1.5">Email Address</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Mail size={18} className="text-slate-500" />
                      </div>
                      <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-sm font-medium text-slate-300">Password</label>
                      <button type="button" onClick={() => { setIsForgotPassword(true); setError(''); }} className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors">Forgot Password?</button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Lock size={18} className="text-slate-500" />
                      </div>
                      <input 
                        type="password" 
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <button disabled={isLoading} type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-900/30 transition-all active:scale-[0.98] disabled:opacity-50">
                    {isLoading ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>

                <div className="mt-8 flex items-center justify-center gap-2 text-slate-400 text-sm">
                  Don't have an account? 
                  <button type="button" onClick={() => { setIsLogin(false); setError(''); }} className="text-white font-bold hover:text-blue-400 transition-colors">
                    Sign up
                  </button>
                </div>
              </>
            )}
          </div>


          {/* ---------------- BACK SIDE: SIGNUP ---------------- */}
          <div 
            className="absolute inset-0 w-full h-full p-8 rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/10 shadow-2xl flex flex-col justify-center"
            style={{ 
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)' 
            }}
          >
            <div className="flex justify-center mb-6">
              <div className="bg-violet-600 p-3 rounded-2xl shadow-lg shadow-violet-500/20">
                <User className="text-white" size={28} />
              </div>
            </div>
            <h2 className="text-3xl font-extrabold text-white text-center mb-2">Create Account</h2>
            <p className="text-slate-400 text-center mb-4">Join RAG Assistant and supercharge your docs.</p>

            {error && !isLogin && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg text-sm mb-4 text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-300 block mb-1.5">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User size={18} className="text-slate-500" />
                  </div>
                  <input 
                    type="text" 
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                    placeholder="John Doe"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 block mb-1.5">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail size={18} className="text-slate-500" />
                  </div>
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 block mb-1.5">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock size={18} className="text-slate-500" />
                  </div>
                  <input 
                    type="password" 
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                    placeholder="Create a strong password"
                  />
                </div>
              </div>

              <button disabled={isLoading} type="submit" className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-violet-900/30 transition-all active:scale-[0.98] mt-2 disabled:opacity-50">
                {isLoading ? 'Creating...' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 text-slate-400 text-sm">
              Already have an account? 
              <button type="button" onClick={() => { setIsLogin(true); setError(''); }} className="text-white font-bold hover:text-violet-400 transition-colors">
                Sign in
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
