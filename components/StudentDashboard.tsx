import React, { useState, useEffect } from 'react';
import { GraduationCap, Calendar, Download, Loader2, User, Award, Plus, FileText, FolderOpen, Copy, Check, Key } from 'lucide-react';
import { blockchainService } from '../services/blockchain';
import { StudentCertificate, StudentUpload, UserProfile } from '../types';
import { jsPDF } from "jspdf";
import QRCode from 'qrcode';

interface StudentDashboardProps {
  user: UserProfile;
}

// Helper to safely load an image for PDF generation
const loadImage = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = url;
    img.crossOrigin = "Anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
  });
};

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'OFFICIAL' | 'PORTFOLIO'>('OFFICIAL');
  const [certs, setCerts] = useState<StudentCertificate[]>([]);
  const [uploads, setUploads] = useState<StudentUpload[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Upload Form State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    issuer: '',
    category: 'COURSE',
    date: '',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setIsLoading(true);
    if (activeTab === 'OFFICIAL') {
      const data = await blockchainService.getStudentCertificates(user.studentId || '');
      setCerts(data);
    } else {
      const data = await blockchainService.getStudentUploads(user.studentId || '');
      setUploads(data);
    }
    setIsLoading(false);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.studentId) return;
    
    await blockchainService.uploadStudentDocument({
      studentId: user.studentId,
      title: uploadForm.title,
      issuer: uploadForm.issuer,
      category: uploadForm.category as any,
      date: uploadForm.date,
      description: uploadForm.description
    });
    
    setShowUploadModal(false);
    loadData(); // Refresh
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedHash(text);
      setTimeout(() => setCopiedHash(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Robust format extraction
  const getImageFormat = (dataUrl: string): string => {
    const match = dataUrl.match(/^data:image\/(\w+);base64,/);
    let format = match ? match[1].toUpperCase() : 'PNG';
    if (format === 'JPG') format = 'JPEG';
    return format;
  };

  const generatePDF = async (cert: StudentCertificate) => {
    setIsGeneratingPdf(true);
    try {
      // Call the new backend API for high-resolution PDF generation with PDFKit
      const response = await fetch('/api/generate-certificate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentName: cert.studentName,
          course: cert.course,
          issuerName: cert.issuerName,
          certificateHash: cert.certificateHash,
          templateBase64: cert.templateImage, // The stored template image
          qrConfig: cert.qrConfig
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate PDF from backend');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cert.studentId}_${cert.course.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("Failed to generate PDF via backend.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8 animate-fade-in">
       {/* Wallet Header */}
       <div className="bg-emerald-900 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500 rounded-full opacity-20 -mr-16 -mt-16"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div className="flex items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold">{user.name}</h2>
                <div className="flex items-center gap-2 text-emerald-300 text-sm mt-1">
                   <span className="bg-emerald-800/50 px-2 py-0.5 rounded">ID: {user.studentId}</span>
                   <span className="w-1 h-1 bg-emerald-500 rounded-full"></span>
                   <span className="font-mono opacity-80">{user.walletAddress.substring(0, 10)}...</span>
                </div>
              </div>
           </div>
           
           <div className="flex gap-8">
              {certs.length > 0 && (
                <div className="text-center">
                   <p className="text-2xl font-bold">{certs.length}</p>
                   <p className="text-xs text-emerald-300 uppercase">Verified</p>
                </div>
              )}
              {uploads.length > 0 && (
                <div className="text-center">
                   <p className="text-2xl font-bold">{uploads.length}</p>
                   <p className="text-xs text-emerald-300 uppercase">Uploaded</p>
                </div>
              )}
           </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-4 border-b border-slate-200">
        <button onClick={() => setActiveTab('OFFICIAL')} className={`pb-4 px-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'OFFICIAL' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
           Blockchain Credentials
        </button>
        <button onClick={() => setActiveTab('PORTFOLIO')} className={`pb-4 px-2 text-sm font-bold border-b-2 transition-colors ${activeTab === 'PORTFOLIO' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
           Self-Reported Portfolio
        </button>
      </div>

      {isLoading ? (
        <div className="py-20 text-center"><Loader2 className="w-8 h-8 text-emerald-500 animate-spin mx-auto"/></div>
      ) : activeTab === 'OFFICIAL' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           {certs.map(cert => (
             <div key={cert.certificateHash} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow relative">
                <div className="flex justify-between items-start mb-6">
                   <div className="bg-emerald-50 p-3 rounded-xl">
                      <GraduationCap className="w-8 h-8 text-emerald-600" />
                   </div>
                   <div className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                      Verified
                   </div>
                </div>
                
                <div className="mb-6">
                   <h3 className="font-bold text-2xl text-slate-900 mb-2 capitalize">{cert.course}</h3>
                   <p className="text-sm text-slate-500 font-medium">{cert.issuerName} <span className="text-slate-300 mx-2">•</span> Class of {cert.year}</p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg mb-6 border border-slate-100 group">
                   <Key className="w-4 h-4 text-slate-400 shrink-0" />
                   <div className="flex-1 font-mono text-xs text-slate-500 truncate">
                      Hash: {cert.certificateHash}
                   </div>
                   <button 
                      onClick={() => copyToClipboard(cert.certificateHash)}
                      className="p-1.5 hover:bg-white rounded-md transition-colors text-slate-400 hover:text-slate-600 hover:shadow-sm"
                      title="Copy Hash"
                   >
                      {copiedHash === cert.certificateHash ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                   </button>
                </div>

                <button 
                   onClick={() => generatePDF(cert)}
                   disabled={isGeneratingPdf}
                   className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                   {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin"/> : <Download className="w-4 h-4" />}
                   {isGeneratingPdf ? 'Generating...' : 'Download Certificate'}
                </button>
             </div>
           ))}
           {certs.length === 0 && <div className="col-span-2 text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">No official certificates found.</div>}
        </div>
      ) : (
        // PORTFOLIO TAB
        <div>
           <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800">My External Achievements</h3>
              <button onClick={() => setShowUploadModal(true)} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-emerald-700 flex items-center gap-2">
                 <Plus className="w-4 h-4" /> Add New
              </button>
           </div>
           
           <div className="space-y-4">
              {uploads.map(item => (
                <div key={item.id} className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
                   <div className="bg-slate-100 p-3 rounded-lg text-slate-500">
                      <FileText className="w-6 h-6" />
                   </div>
                   <div className="flex-1">
                      <h4 className="font-bold text-slate-800">{item.title}</h4>
                      <p className="text-sm text-slate-500">{item.issuer} • {item.date}</p>
                   </div>
                   <div className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full uppercase">{item.category}</div>
                </div>
              ))}
              {uploads.length === 0 && <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">Upload your internships, workshops, and other certs here.</div>}
           </div>
        </div>
      )}

      {/* Simple Upload Modal */}
      {showUploadModal && (
         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 animate-fade-in">
               <h3 className="text-xl font-bold mb-4">Add Achievement</h3>
               <form onSubmit={handleUploadSubmit} className="space-y-4">
                  <input type="text" required placeholder="" className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" value={uploadForm.title} onChange={e => setUploadForm({...uploadForm, title: e.target.value})} />
                  <input type="text" required placeholder="" className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" value={uploadForm.issuer} onChange={e => setUploadForm({...uploadForm, issuer: e.target.value})} />
                  <select className="w-full px-4 py-2 border rounded-lg outline-none" value={uploadForm.category} onChange={e => setUploadForm({...uploadForm, category: e.target.value})}>
                     <option value="COURSE">Course</option>
                     <option value="INTERNSHIP">Internship</option>
                     <option value="WORKSHOP">Workshop</option>
                     <option value="OTHER">Other</option>
                  </select>
                  <input type="text" placeholder="" className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" value={uploadForm.date} onChange={e => setUploadForm({...uploadForm, date: e.target.value})} />
                  <div className="flex gap-2 mt-6">
                     <button type="button" onClick={() => setShowUploadModal(false)} className="flex-1 py-2 border border-slate-300 rounded-lg text-slate-600 font-bold">Cancel</button>
                     <button type="submit" className="flex-1 py-2 bg-emerald-600 text-white rounded-lg font-bold">Save</button>
                  </div>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};