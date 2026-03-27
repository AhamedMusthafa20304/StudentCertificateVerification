import React, { useState } from 'react';
import { LayoutDashboard, CheckSquare, User, Box, Menu, X, ChevronRight, LogOut } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { VerifierComponent } from './components/VerifierComponent';
import { StudentDashboard } from './components/StudentDashboard';
import { AuthPage } from './components/AuthPage';
import { LandingPage, FeaturesPage, HowItWorksPage, AboutPage, ContactPage } from './components/MarketingPages';
import { UserRole, UserProfile } from './types';

type PageView = 'home' | 'features' | 'how-it-works' | 'about' | 'contact' | 'dashboard';

function App() {
  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [activeRole, setActiveRole] = useState<UserRole>('ADMIN'); // Only used for pre-selecting auth tab
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigateTo = (page: PageView, role?: string) => {
    setCurrentPage(page);
    if (role) {
      setActiveRole(role as UserRole);
    }
    setIsMobileMenuOpen(false);
    window.scrollTo(0, 0);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    navigateTo('home');
  };

  const renderDashboard = () => {
    // If not logged in, show Auth
    if (!currentUser) {
       return <AuthPage onLogin={setCurrentUser} />;
    }

    // If logged in, show specific dashboard based on role
    if (currentUser.role === 'ADMIN') return <AdminDashboard user={currentUser} />;
    if (currentUser.role === 'VERIFIER') return <VerifierComponent user={currentUser} />;
    if (currentUser.role === 'STUDENT') return <StudentDashboard user={currentUser} />;
    
    return null;
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'home': return <LandingPage onNavigate={navigateTo} />;
      case 'features': return <FeaturesPage />;
      case 'how-it-works': return <HowItWorksPage />;
      case 'about': return <AboutPage />;
      case 'contact': return <ContactPage />;
      case 'dashboard': return renderDashboard();
      default: return <LandingPage onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => navigateTo('home')}>
            <div className="bg-indigo-600 p-2 rounded-lg group-hover:bg-indigo-700 transition-colors">
              <Box className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-indigo-500">
              CertiVerifier
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <button onClick={() => navigateTo('home')} className={`hover:text-indigo-600 transition-colors ${currentPage === 'home' && 'text-indigo-600'}`}>Home</button>
            <button onClick={() => navigateTo('features')} className={`hover:text-indigo-600 transition-colors ${currentPage === 'features' && 'text-indigo-600'}`}>Features</button>
            <button onClick={() => navigateTo('how-it-works')} className={`hover:text-indigo-600 transition-colors ${currentPage === 'how-it-works' && 'text-indigo-600'}`}>How It Works</button>
            <button onClick={() => navigateTo('about')} className={`hover:text-indigo-600 transition-colors ${currentPage === 'about' && 'text-indigo-600'}`}>About</button>
          </nav>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-4">
                <span className="text-sm font-bold text-slate-700 hidden md:inline-block">
                  Hi, {currentUser.name}
                </span>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-bold transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <button 
                onClick={() => navigateTo('dashboard', 'ADMIN')}
                className="hidden md:flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-md shadow-indigo-100"
              >
                Launch App
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            
            <button className="md:hidden p-2 text-slate-600" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="mb-4 text-slate-500">© 2024 CertiVerifier. Blockchain Certificate Validation System.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
