import { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, FileText, MessageSquare, Search, BarChart, Settings, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { cn } from './lib/utils';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import AskAIPage from './pages/AskAIPage';
import SearchPage from './pages/SearchPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import AuthPage from './pages/AuthPage';

function Sidebar() {
  const location = useLocation();
  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Documents', path: '/documents', icon: FileText },
    { name: 'Ask AI', path: '/ask', icon: MessageSquare },
    { name: 'Search', path: '/search', icon: Search },
    { name: 'Analytics', path: '/analytics', icon: BarChart },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const [isCollapsed, setIsCollapsed] = useState(false);

  const getEmailFromToken = () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return 'User';
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.sub || 'User';
    } catch {
      return 'User';
    }
  };

  const email = getEmailFromToken();
  const avatarUrl = `https://ui-avatars.com/api/?name=${email}&background=3b82f6&color=fff&rounded=true&bold=true`;

  return (
    <div className={cn("bg-slate-900 text-white min-h-screen flex flex-col relative transition-all duration-300", isCollapsed ? "w-20" : "w-64")}>
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-8 bg-slate-800 text-slate-300 rounded-full p-1 border border-slate-700 hover:text-white hover:bg-slate-700 z-10"
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      <div className={cn("p-6 font-bold text-xl flex items-center gap-2", isCollapsed ? "justify-center px-0" : "")}>
        <span className="bg-blue-600 p-2 rounded-lg shrink-0"><MessageSquare size={20} /></span>
        {!isCollapsed && <span className="whitespace-nowrap">RAG Assistant</span>}
      </div>
      <nav className="flex-1 px-4 space-y-2 mt-4">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            title={isCollapsed ? item.name : undefined}
            className={cn(
              "flex items-center rounded-lg transition-colors",
              isCollapsed ? "justify-center p-3" : "gap-3 px-4 py-3",
              location.pathname === item.path ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
            )}
          >
            <item.icon size={20} className="shrink-0" />
            {!isCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
          </Link>
        ))}
      </nav>

      <div className="p-4 mt-auto space-y-4 border-t border-slate-800">
        <div className={cn("flex items-center", isCollapsed ? "justify-center" : "gap-3 px-2")}>
          <img src={avatarUrl} alt="Profile" className="w-10 h-10 rounded-full shrink-0 border-2 border-slate-700" />
          {!isCollapsed && (
            <div className="flex flex-col min-w-0 overflow-hidden">
              <span className="text-sm font-semibold text-white truncate">My Account</span>
              <span className="text-xs text-slate-400 truncate">{email}</span>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            localStorage.removeItem('isAuthenticated');
            localStorage.removeItem('token');
            window.location.href = '/';
          }}
          title={isCollapsed ? "Sign Out" : undefined}
          className={cn(
            "w-full flex items-center rounded-lg transition-colors text-slate-400 hover:bg-slate-800 hover:text-white",
            isCollapsed ? "justify-center p-3" : "gap-3 px-4 py-3"
          )}
        >
          <LogOut size={20} className="shrink-0" />
          {!isCollapsed && <span className="whitespace-nowrap">Sign Out</span>}
        </button>
      </div>
    </div>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  if (location.pathname === '/' || location.pathname === '/auth') return <>{children}</>;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto max-h-screen">
        {children}
      </main>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute><DocumentsPage /></ProtectedRoute>} />
          <Route path="/ask" element={<ProtectedRoute><AskAIPage /></ProtectedRoute>} />
          <Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
