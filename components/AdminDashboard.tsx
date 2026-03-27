import React, { useState, useEffect, useRef } from 'react';
import { Upload, CheckCircle, Loader2, QrCode, LayoutDashboard, History, Copy, Download, MousePointer2 } from 'lucide-react';
import { generateCertificateHash } from '../utils/crypto';
import { blockchainService } from '../services/blockchain';
import { StudentCertificate, UserProfile } from '../types';
import { jsPDF } from "jspdf";
import QRCode from 'qrcode';

interface AdminDashboardProps {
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

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'ISSUE' | 'HISTORY'>('ISSUE');
  const [history, setHistory] = useState<StudentCertificate[]>([]);
  
  // Issue Form State
  const [formData, setFormData] = useState({
    studentName: '',
    studentId: '',
    course: '',
    year: '',
  });
  
  // Template & Config State
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [templatePreview, setTemplatePreview] = useState<string | null>(null);
  // Position for A4 Portrait (210x297mm). Default to bottom-right area.
  // Fixed QR position — do not change. Verifier crops this exact spot.
  const qrConfig = { x: 137.1, y: 223.4, size: 45 };
  const previewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isIssuing, setIsIssuing] = useState(false);
  const [issuedCert, setIssuedCert] = useState<StudentCertificate | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load history when tab changes
  useEffect(() => {
    if (activeTab === 'HISTORY') {
      loadHistory();
    }
  }, [activeTab]);

  const loadHistory = async () => {
    const data = await blockchainService.getIssuedCertificates(user.walletAddress);
    setHistory(data);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleTemplateChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setTemplateFile(file);
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setTemplatePreview(base64);
        
        if (file.type === 'application/pdf') {
          // Render PDF preview using pdfjs
          try {
            const pdfjs = await import('pdfjs-dist');
            pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
            
            const loadingTask = pdfjs.getDocument(base64);
            const pdf = await loadingTask.promise;
            const page = await pdf.getPage(1);
            
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = canvasRef.current;
            if (canvas) {
              const context = canvas.getContext('2d');
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              
              if (context) {
                await page.render({ canvasContext: context, viewport } as any).promise;
              }
            }
          } catch (err) {
            console.error("PDF Preview Error:", err);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Robust format extraction
  const getImageFormat = (dataUrl: string): string => {
    const match = dataUrl.match(/^data:image\/(\w+);base64,/);
    let format = match ? match[1].toUpperCase() : 'PNG';
    if (format === 'JPG') format = 'JPEG';
    return format;
  };

  // Helper to generate the final PDF
  const generateFinalPDF = async (cert: StudentCertificate, download = false) => {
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
          qrConfig: cert.qrConfig || qrConfig // Use stored config or current UI config
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate PDF from backend');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (download) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `${cert.studentName}_Certificate.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      
      return url;
    } catch (e) {
      console.error("PDF Generation Error", e);
      alert("Failed to generate PDF via backend.");
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIssuedCert(null);

    if (!templatePreview || !formData.studentName || !formData.studentId) {
      setError("Please fill all fields and upload a certificate template.");
      return;
    }

    try {
      setIsIssuing(true);
      
      const uniqueData = `${formData.studentId}-${formData.course}-${formData.year}-${Date.now()}`;
      const hash = await generateCertificateHash(uniqueData);

      const newCert = await blockchainService.issueCertificate({
        studentId: formData.studentId,
        studentName: formData.studentName,
        course: formData.course,
        year: formData.year,
        certificateHash: hash,
        issuerId: user.walletAddress,
        issuerName: user.organization || user.name,
        templateImage: templatePreview, 
        qrConfig: qrConfig
      });

      setIssuedCert(newCert);
    } catch (err: any) {
      setError(err.message || "Failed to issue certificate");
    } finally {
      setIsIssuing(false);
    }
  };

  const handlePreviewClick = (_e: React.MouseEvent) => {
    // QR position is fixed — no repositioning needed
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 animate-fade-in">
      
      {/* Wallet Profile Header */}
      <div className="bg-[#1e1b4b] rounded-2xl p-8 text-white shadow-xl relative overflow-hidden border border-white/10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div className="flex items-center gap-6">
              <div className="p-4 bg-indigo-500/20 rounded-2xl border border-white/10 backdrop-blur-sm">
                <LayoutDashboard className="w-10 h-10 text-indigo-300" />
              </div>
              <div>
                <h2 className="text-4xl font-bold tracking-tight">{user.organization}</h2>
                <div className="flex items-center gap-3 text-indigo-200/70 text-sm mt-2">
                   <span className="font-medium">Admin: {user.name}</span>
                   <span className="w-1 h-1 bg-indigo-500/50 rounded-full"></span>
                   <span className="font-mono bg-white/10 px-3 py-1 rounded-full flex items-center gap-2 border border-white/5">
                     {user.walletAddress.substring(0, 8)}...{user.walletAddress.substring(36)}
                     <Copy className="w-3.5 h-3.5 cursor-pointer hover:text-white transition-colors" />
                   </span>
                </div>
              </div>
           </div>
           
           <div className="flex items-center gap-4">
              <div className="text-right">
                 <p className="text-5xl font-black text-white/90 leading-none">{history.length}</p>
                 <p className="text-[10px] text-indigo-300/60 uppercase tracking-[0.2em] font-bold mt-1">Issued</p>
              </div>
           </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px]">
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setActiveTab('ISSUE')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 ${activeTab === 'ISSUE' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/10' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <CheckCircle className="w-4 h-4" />
            Issue Certificate
          </button>
          <button
            onClick={() => setActiveTab('HISTORY')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 ${activeTab === 'HISTORY' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/10' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <History className="w-4 h-4" />
            Issuance History
          </button>
        </div>

        <div className="p-8">
          {activeTab === 'ISSUE' ? (
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
               <form onSubmit={handleSubmit} className="space-y-6 border-2 border-indigo-500/30 rounded-2xl p-8 relative bg-white shadow-sm">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-500 rounded-l-2xl"></div>
                  
                  <div className="border-b border-slate-100 pb-6 mb-6">
                     <h3 className="text-xl font-bold text-slate-900">1. Credential Details</h3>
                     <p className="text-sm text-slate-500 mt-1">Enter student and course information.</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Student Name</label>
                    <input 
                        type="text" 
                        name="studentName" 
                        value={formData.studentName} 
                        onChange={handleInputChange} 
                        className="w-full px-4 py-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500" 
                        placeholder="" 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
                      <input 
                        type="text" 
                        name="studentId" 
                        value={formData.studentId} 
                        onChange={handleInputChange} 
                        className="w-full px-4 py-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500" 
                        placeholder="" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                      <input 
                        type="number" 
                        name="year" 
                        value={formData.year} 
                        onChange={handleInputChange} 
                        className="w-full px-4 py-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500" 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Course Name</label>
                    <input 
                        type="text" 
                        name="course" 
                        value={formData.course} 
                        onChange={handleInputChange} 
                        className="w-full px-4 py-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500" 
                        placeholder="" 
                    />
                  </div>

                  <div className="border-t border-indigo-100 pt-6 mt-6">
                    <h3 className="text-lg font-bold text-slate-800 mb-1">2. Template & QR Placement</h3>
                    <p className="text-xs text-slate-500 mb-4">Upload a background (Image or PDF). QR code is fixed at X: 137.1mm, Y: 223.4mm.</p>
                    
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-slate-700 mb-1">Certificate Template (Image or PDF)</label>
                        {!templatePreview ? (
                          <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-center hover:bg-slate-50 cursor-pointer relative transition-colors bg-slate-50">
                              <input type="file" accept="image/png, image/jpeg, application/pdf" onChange={handleTemplateChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                              <Upload className="w-8 h-8 text-slate-400 mb-2" />
                              <p className="text-sm font-medium text-slate-600">Click to upload template</p>
                              <p className="text-xs text-slate-400 mt-1">Recommended: A4 Portrait (210x297mm)</p>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div 
                              ref={previewRef}
                              onClick={handlePreviewClick}
                              className="relative border-2 border-indigo-200 rounded-lg overflow-hidden cursor-default bg-slate-200 aspect-[210/297] group"
                            >
                              {templateFile?.type === 'application/pdf' ? (
                                <canvas ref={canvasRef} className="w-full h-full object-contain" />
                              ) : (
                                <img 
                                  src={templatePreview} 
                                  alt="Template Preview" 
                                  className="w-full h-full object-contain"
                                />
                              )}
                              
                              {/* QR Placement Overlay */}
                              <div 
                                className="absolute border-2 border-indigo-500 bg-indigo-500/20 flex items-center justify-center pointer-events-none shadow-lg"
                                style={{
                                  left: `${(qrConfig.x / 210) * 100}%`,
                                  top: `${(qrConfig.y / 297) * 100}%`,
                                  width: `${(qrConfig.size / 210) * 100}%`,
                                  height: `${(qrConfig.size / 297) * 100}%`,
                                }}
                              >
                                <QrCode className="w-1/2 h-1/2 text-indigo-600 opacity-80" />
                              </div>
                              <div className="absolute inset-0 bg-indigo-900/0 group-hover:bg-indigo-900/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                                <div className="bg-white/90 px-3 py-1 rounded-full text-[10px] font-bold text-indigo-600 flex items-center gap-1 shadow-sm">
                                  <MousePointer2 className="w-3 h-3" />
                                  QR Fixed Position: X: 137.1mm, Y: 223.4mm
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-100 p-2 rounded border border-slate-200">
                              <div className="flex gap-4">
                                <span>X: {qrConfig.x.toFixed(1)}mm</span>
                                <span>Y: {qrConfig.y.toFixed(1)}mm</span>
                              </div>
                              <button 
                                onClick={() => { setTemplateFile(null); setTemplatePreview(null); }}
                                className="text-red-500 hover:text-red-600 font-bold"
                              >
                                Remove Template
                              </button>
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                  
                  {error && <div className="p-3 bg-red-50 text-red-600 text-sm rounded">{error}</div>}

                  <button type="submit" disabled={isIssuing} className="w-full bg-indigo-600 text-white py-4 rounded-lg font-bold hover:bg-indigo-700 transition-colors flex justify-center items-center gap-2 shadow-lg shadow-indigo-200">
                    {isIssuing ? <Loader2 className="animate-spin w-5 h-5" /> : 'Mint & Generate Certificate'}
                  </button>
               </form>

               {/* Result Side */}
               <div className="bg-slate-50 rounded-xl border border-slate-200 p-8 flex flex-col items-center justify-center text-center min-h-[500px] relative">
                  {issuedCert ? (
                    <div className="animate-fade-in space-y-6 w-full max-w-sm">
                      <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                        <CheckCircle className="w-10 h-10" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-slate-800">Certificate Minted!</h3>
                        <p className="text-slate-500 text-sm mt-1">ID: {issuedCert.certificateId}</p>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Blockchain Hash</p>
                          <p className="text-xs font-mono break-all text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                            {issuedCert.certificateHash}
                          </p>
                      </div>

                      <div className="space-y-3">
                          <button 
                            onClick={() => generateFinalPDF(issuedCert, true)}
                            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors shadow-md"
                          >
                             <Download className="w-5 h-5" />
                             Download Official PDF
                          </button>
                          
                          <p className="text-xs text-slate-400">
                            The student can also access this certificate via their dashboard.
                          </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-400 space-y-4">
                        <div className="relative inline-block">
                             <div className="w-32 h-20 border-2 border-dashed border-slate-300 rounded bg-white"></div>
                             <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-slate-200 rounded-md border border-slate-300 flex items-center justify-center">
                                 <QrCode className="w-6 h-6 opacity-50" />
                             </div>
                        </div>
                      <p className="max-w-xs mx-auto">Upload a template, fill details, and the system will auto-embed the QR code.</p>
                    </div>
                  )}
               </div>
             </div>
          ) : (
            // History Tab
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-bold text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Student</th>
                    <th className="px-6 py-4">Course</th>
                    <th className="px-6 py-4">Date Issued</th>
                    <th className="px-6 py-4">Hash</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((cert) => (
                    <tr key={cert.certificateHash} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {cert.studentName} <span className="text-slate-400 font-normal ml-1">({cert.studentId})</span>
                      </td>
                      <td className="px-6 py-4">{cert.course}</td>
                      <td className="px-6 py-4">{new Date(cert.issueDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-mono text-xs">{cert.certificateHash.substring(0, 10)}...</td>
                      <td className="px-6 py-4 text-right">
                        <button 
                            onClick={() => generateFinalPDF(cert, true)}
                            className="text-indigo-600 hover:text-indigo-800 font-medium text-xs flex items-center gap-1 justify-end ml-auto"
                        >
                            <Download className="w-3 h-3" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400">No certificates issued yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};