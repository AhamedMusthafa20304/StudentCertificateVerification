import React, { useState } from 'react';
import { UserRole } from '../types';
import { ShieldCheck, User, LayoutDashboard, ArrowRight, Loader2, KeyRound, Building2, Mail } from 'lucide-react';
import { blockchainService } from '../services/blockchain';

interface AuthPageProps {
  onLogin: (user: any) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [activeTab, setActiveTab] = useState<UserRole>('ADMIN');
  const [isLoading, setIsLoading] = useState(false);

  // Form States
  const [adminForm, setAdminForm] = useState({ id: 'asdf@gmail.com', password: 'password123', institution: 'abcd' });
  const [verifierForm, setVerifierForm] = useState({ name: '', org: '' });
  const [studentForm, setStudentForm] = useState({ id: '', password: '' });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      let name = '';
      let extraId = '';

      if (activeTab === 'ADMIN') {
        if (!adminForm.id || !adminForm.password || !adminForm.institution) {
           setIsLoading(false); return;
        }
        name = adminForm.id;
        extraId = adminForm.institution;
      } else if (activeTab === 'VERIFIER') {
        if (!verifierForm.name) {
            setIsLoading(false); return;
        }
        name = verifierForm.name;
        extraId = verifierForm.org || 'Independent Verifier';
      } else {
        if (!studentForm.id || !studentForm.password) {
            setIsLoading(false); return;
        }
        name = studentForm.id; // Using ID as name for the mock
        extraId = studentForm.id;
      }

      const user = await blockchainService.login(activeTab, name, extraId);
      onLogin(user);
    } catch (error) {
      console.error("Login failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleIcon = () => {
    switch(activeTab) {
      case 'ADMIN': return <LayoutDashboard className="w-8 h-8 text-indigo-600" />;
      case 'VERIFIER': return <ShieldCheck className="w-8 h-8 text-blue-600" />;
      case 'STUDENT': return <User className="w-8 h-8 text-emerald-600" />;
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="bg-slate-50 p-6 text-center border-b border-slate-100">
          <h2 className="text-2xl font-bold text-slate-800">Welcome Back</h2>
          <p className="text-slate-500 text-sm mt-1">Select your role to access your wallet</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100">
          {(['ADMIN', 'VERIFIER', 'STUDENT'] as UserRole[]).map((role) => (
            <button
              key={role}
              onClick={() => setActiveTab(role)}
              className={`flex-1 py-4 text-sm font-bold transition-colors ${
                activeTab === role 
                  ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/30' 
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              {role.charAt(0) + role.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Login Form */}
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-slate-50 rounded-full ring-4 ring-slate-100">
              {getRoleIcon()}
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            
            {activeTab === 'ADMIN' && (
                <>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Admin ID / Email</label>
                        <div className="relative">
                            <input
                                type="text"
                                required
                                value={adminForm.id}
                                onChange={e => setAdminForm({...adminForm, id: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                            <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <div className="relative">
                            <input
                                type="password"
                                required
                                value={adminForm.password}
                                onChange={e => setAdminForm({...adminForm, password: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                            <KeyRound className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Institution Name</label>
                        <div className="relative">
                            <input
                                type="text"
                                required
                                value={adminForm.institution}
                                onChange={e => setAdminForm({...adminForm, institution: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                            <Building2 className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'VERIFIER' && (
                <>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Verifier Name</label>
                        <div className="relative">
                            <input
                                type="text"
                                required
                                value={verifierForm.name}
                                onChange={e => setVerifierForm({...verifierForm, name: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                             <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Organization <span className="text-slate-400 font-normal">(Optional)</span></label>
                        <div className="relative">
                            <input
                                type="text"
                                value={verifierForm.org}
                                onChange={e => setVerifierForm({...verifierForm, org: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                             <Building2 className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                    <div className="text-xs text-slate-500 text-center py-2 bg-slate-50 rounded">
                        No password required for public verification access.
                    </div>
                </>
            )}

            {activeTab === 'STUDENT' && (
                <>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
                        <div className="relative">
                            <input
                                type="text"
                                required
                                value={studentForm.id}
                                onChange={e => setStudentForm({...studentForm, id: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                            <User className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <div className="relative">
                             <input
                                type="password"
                                required
                                value={studentForm.password}
                                onChange={e => setStudentForm({...studentForm, password: e.target.value})}
                                className="w-full px-4 py-3 pl-10 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
                                placeholder=""
                            />
                            <KeyRound className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                        </div>
                    </div>
                </>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-lg text-white font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all mt-6 bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  {activeTab === 'VERIFIER' ? 'Access Verifier' : 'Connect Wallet'}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
          
          <div className="mt-6 text-center">
             <p className="text-xs text-slate-400">
               By connecting, you agree to our Terms. A mock wallet address will be generated for this session.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};