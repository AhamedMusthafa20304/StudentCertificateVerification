import React, { useState, useEffect, useRef } from 'react';
import { Search, ShieldCheck, ShieldAlert, ScanLine, ArrowRight, History, Wallet, Camera, X, FileUp, Loader2 } from 'lucide-react';
import { blockchainService } from '../services/blockchain';
import { StudentCertificate, UserProfile, VerificationLog } from '../types';
import { Html5QrcodeScanner } from 'html5-qrcode';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface VerifierProps {
  user: UserProfile;
}

export const VerifierComponent: React.FC<VerifierProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'VERIFY' | 'LOGS'>('VERIFY');
  const [hashInput, setHashInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [result, setResult] = useState<{ valid: boolean; data?: StudentCertificate } | null>(null);
  const [logs, setLogs] = useState<VerificationLog[]>([]);

  // Use a ref to track the scanner instance to handle cleanup manually
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (activeTab === 'LOGS') {
      loadLogs();
    }
  }, [activeTab]);

  useEffect(() => {
    // Only initialize if isScanning is true
    if (!isScanning) return;

    const timer = setTimeout(() => {
      // Ensure element exists and we don't have an active scanner
      const element = document.getElementById("qr-reader");
      if (element && !scannerRef.current) {
        try {
          const scanner = new Html5QrcodeScanner(
            "qr-reader",
            { 
              fps: 10, 
              qrbox: { width: 250, height: 250 },
              aspectRatio: 1.0,
              showTorchButtonIfSupported: true
            },
            false
          );
          
          scannerRef.current = scanner;

          scanner.render(
            (decodedText) => {
              handleScanSuccess(decodedText);
            },
            (error) => {
              // Ignore frame errors
            }
          );
        } catch (e) {
          console.error("Failed to initialize scanner", e);
          setIsScanning(false);
        }
      }
    }, 100);

    // Cleanup function
    return () => {
      clearTimeout(timer);
      if (scannerRef.current) {
        try {
          scannerRef.current.clear().catch(err => console.warn("Cleanup clear error", err));
        } catch (e) {
          console.warn("Scanner cleanup failed", e);
        }
        scannerRef.current = null;
      }
    };
  }, [isScanning]);

  const handleScanSuccess = async (decodedText: string) => {
    setHashInput(decodedText);
    
    // Crucial: Clear scanner BEFORE unmounting the div (setting isScanning false)
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear();
        scannerRef.current = null; // Mark as cleared
      } catch (e) {
        console.error("Failed to clear scanner on success", e);
      }
    }
    
    setIsScanning(false);
    triggerVerification(decodedText);
  };

  const handleStopScanning = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear();
        scannerRef.current = null;
      } catch (e) {
        console.error("Failed to clear scanner on stop", e);
      }
    }
    setIsScanning(false);
  };

  const loadLogs = async () => {
    const data = await blockchainService.getVerificationLogs(user.walletAddress);
    setLogs(data);
  };

  const triggerVerification = async (hash: string) => {
    if (!hash) return;

    setIsVerifying(true);
    setResult(null);

    try {
      const cert = await blockchainService.verifyCertificate(hash.trim(), user.walletAddress);
      if (cert) {
        setResult({ valid: true, data: cert });
      } else {
        setResult({ valid: false });
      }
    } catch (error) {
      setResult({ valid: false });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    triggerVerification(hashInput);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setFileError(null);
    setResult(null);

    try {
      let decodedText: string | null = null;

      // ── METHOD 1: Extract hash from PDF text/metadata layer (most reliable) ──
      // server.ts embeds "CERT_HASH:0x..." as invisible text + PDF subject metadata
      if (file.type === 'application/pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

        // Check PDF metadata (subject field) - used when template is a PDF
        try {
          const meta = await pdf.getMetadata();
          const subject = (meta?.info as any)?.Subject || '';
          const metaMatch = subject.match(/CERT_HASH:(0x[a-fA-F0-9]+)/);
          if (metaMatch) {
            decodedText = metaMatch[1];
          }
        } catch (_) {}

        // Check text content of page - used when template is an image
        if (!decodedText) {
          try {
            const page = await pdf.getPage(1);
            const textContent = await page.getTextContent();
            const fullText = textContent.items.map((item: any) => item.str).join(' ');
            const textMatch = fullText.match(/CERT_HASH:(0x[a-fA-F0-9]+)/);
            if (textMatch) {
              decodedText = textMatch[1];
            }
          } catch (_) {}
        }

        // ── METHOD 2: QR scan fallback (canvas pixel reading with jsQR) ──
        if (!decodedText) {
          // Load jsQR from CDN — pure pixel scanner, zero DOM requirements
          const jsQR: any = await new Promise((resolve) => {
            if ((window as any).jsQR) return resolve((window as any).jsQR);
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js';
            s.onload = () => resolve((window as any).jsQR ?? null);
            s.onerror = () => resolve(null);
            document.head.appendChild(s);
          });

          if (jsQR) {
            const QR_X_MM = 137.1, QR_Y_MM = 223.4, QR_SIZE_MM = 45;
            const A4_W_MM = 210, A4_H_MM = 297;

            const decodeCanvas = (c: HTMLCanvasElement): string | null => {
              const ctx = c.getContext('2d');
              if (!ctx) return null;
              const d = ctx.getImageData(0, 0, c.width, c.height);
              const r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
              return r ? r.data : null;
            };

            // Crop the known fixed QR region
            const cropQR = (page: HTMLCanvasElement): HTMLCanvasElement => {
              const sx = page.width / A4_W_MM, sy = page.height / A4_H_MM;
              const pad = 1.5;
              const qw = QR_SIZE_MM * sx * pad, qh = QR_SIZE_MM * sy * pad;
              const qx = QR_X_MM * sx - (qw - QR_SIZE_MM * sx) / 2;
              const qy = QR_Y_MM * sy - (qh - QR_SIZE_MM * sy) / 2;
              const c = document.createElement('canvas');
              c.width = Math.ceil(qw); c.height = Math.ceil(qh);
              const ctx = c.getContext('2d');
              if (ctx) ctx.drawImage(page, qx, qy, qw, qh, 0, 0, c.width, c.height);
              return c;
            };

            // Upscale nearest-neighbor (keeps QR edges crisp)
            const upscale = (src: HTMLCanvasElement, f: number): HTMLCanvasElement => {
              const c = document.createElement('canvas');
              c.width = src.width * f; c.height = src.height * f;
              const ctx = c.getContext('2d');
              if (ctx) { ctx.imageSmoothingEnabled = false; ctx.drawImage(src, 0, 0, c.width, c.height); }
              return c;
            };

            const tryDecode = (src: HTMLCanvasElement): string | null => {
              return decodeCanvas(src)
                || decodeCanvas(upscale(src, 3))
                || decodeCanvas(upscale(src, 5));
            };

            const arrayBuffer2 = await file.arrayBuffer();
            const pdf2 = await pdfjsLib.getDocument({ data: arrayBuffer2 }).promise;
            const page = await pdf2.getPage(1);

            for (const scale of [6, 4, 8, 2]) {
              const vp = page.getViewport({ scale });
              const pageCanvas = document.createElement('canvas');
              pageCanvas.width = vp.width;
              pageCanvas.height = vp.height;
              const ctx = pageCanvas.getContext('2d');
              if (!ctx) continue;
              await (page.render({ canvasContext: ctx, viewport: vp } as any)).promise;

              // Try cropped QR region first
              decodedText = tryDecode(cropQR(pageCanvas));
              if (decodedText) break;
              // Try full page
              decodedText = tryDecode(pageCanvas);
              if (decodedText) break;
            }
          }
        }
      }

      // ── IMAGE files: QR scan only ────────────────────────────────
      if (!decodedText && file.type.startsWith('image/')) {
        const jsQR: any = await new Promise((resolve) => {
          if ((window as any).jsQR) return resolve((window as any).jsQR);
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js';
          s.onload = () => resolve((window as any).jsQR ?? null);
          s.onerror = () => resolve(null);
          document.head.appendChild(s);
        });

        if (jsQR) {
          const img = new Image();
          const url = URL.createObjectURL(file);
          await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = rej; img.src = url; });
          URL.revokeObjectURL(url);

          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const d = ctx.getImageData(0, 0, c.width, c.height);
            const r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
            if (r) decodedText = r.data;
          }
        }
      }

      if (decodedText) {
        setHashInput(decodedText);
        triggerVerification(decodedText);
      } else {
        setFileError("No QR code found. Please ensure the QR code is clearly visible, high-contrast, and not cut off. If it's a photo, try taking it from directly above with good lighting.");
      }

    } catch (err) {
      console.error("File processing error:", err);
      setFileError("Failed to process the document. Please try a different file or use the camera.");
    } finally {
      setIsProcessingFile(false);
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8 animate-fade-in">
       {/* Wallet Header */}
       <div className="bg-blue-900 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full opacity-20 -mr-16 -mt-16"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
           <div className="flex items-center gap-4">
              <div className="p-4 bg-blue-800 rounded-xl border border-blue-700">
                <ShieldCheck className="w-8 h-8 text-blue-200" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{user.organization}</h2>
                <div className="flex items-center gap-2 text-blue-300 text-sm mt-1">
                   <span>Verifier: {user.name}</span>
                   <span className="w-1 h-1 bg-blue-500 rounded-full"></span>
                   <span className="font-mono bg-blue-950/50 px-2 py-0.5 rounded">
                     {user.walletAddress.substring(0, 8)}...
                   </span>
                </div>
              </div>
           </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px]">
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setActiveTab('VERIFY')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 ${activeTab === 'VERIFY' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/10' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <ScanLine className="w-4 h-4" />
            Verify Document
          </button>
          <button
            onClick={() => setActiveTab('LOGS')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 ${activeTab === 'LOGS' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/10' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <History className="w-4 h-4" />
            Verification Logs
          </button>
        </div>

        <div className="p-8">
          {activeTab === 'VERIFY' ? (
            <div className="max-w-xl mx-auto">
              <div className="text-center mb-8">
                <h3 className="text-xl font-bold text-slate-800">Check Authenticity</h3>
                <p className="text-slate-500 text-sm">Enter the SHA-256 hash or Certificate ID below.</p>
              </div>

              {isScanning ? (
                <div className="mb-8 bg-slate-100 p-4 rounded-xl border border-slate-200 animate-fade-in">
                  <div id="qr-reader" className="w-full overflow-hidden rounded-lg bg-white border border-slate-200 shadow-inner"></div>
                  <button 
                    onClick={handleStopScanning}
                    className="mt-4 w-full py-3 bg-white text-slate-700 font-bold rounded-lg hover:bg-slate-50 border border-slate-300 transition-colors flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" /> Cancel Scan
                  </button>
                  <p className="text-center text-xs text-slate-400 mt-2">Point camera at the verification QR code</p>
                </div>
              ) : (
                <div className="space-y-6 mb-8">
                  <form onSubmit={handleVerify} className="relative">
                    <input
                      type="text"
                      value={hashInput}
                      onChange={(e) => setHashInput(e.target.value)}
                      placeholder=""
                      className="w-full pl-4 pr-32 py-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-lg shadow-sm font-mono"
                    />
                    <button
                      type="submit"
                      disabled={isVerifying || !hashInput}
                      className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-lg font-medium transition-colors disabled:bg-slate-300 flex items-center gap-2"
                    >
                      {isVerifying ? 'Checking...' : 'Verify'}
                    </button>
                  </form>

                  <div className="relative py-4">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200"></div>
                    </div>
                    <div className="relative flex justify-center">
                      <span className="px-4 bg-white text-sm text-slate-500">Or scan a code</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button 
                      onClick={() => setIsScanning(true)}
                      className="py-12 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center gap-3 text-slate-600 font-bold hover:bg-slate-50 hover:border-blue-400 hover:text-blue-600 transition-all bg-slate-50/50 group"
                    >
                      <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                        <Camera className="w-6 h-6" />
                      </div>
                      <span>Open Camera Scanner</span>
                    </button>

                    <div className="relative group">
                      <input 
                        type="file" 
                        accept="image/*,application/pdf" 
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        disabled={isProcessingFile}
                      />
                      <div className={`py-12 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center gap-3 text-slate-600 font-bold group-hover:bg-slate-50 group-hover:border-blue-400 group-hover:text-blue-600 transition-all bg-slate-50/50 h-full ${isProcessingFile ? 'opacity-50' : ''}`}>
                        <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                          {isProcessingFile ? <Loader2 className="w-6 h-6 animate-spin" /> : <FileUp className="w-6 h-6" />}
                        </div>
                        <span>{isProcessingFile ? 'Processing...' : 'Upload Certificate'}</span>
                      </div>
                    </div>
                  </div>

                  {fileError && (
                    <p className="text-center text-red-500 text-sm mt-2 animate-fade-in">{fileError}</p>
                  )}


                </div>
              )}

              {result && (
                <div className={`rounded-xl p-6 border-2 animate-fade-in ${result.valid ? 'border-green-100 bg-green-50/50' : 'border-red-100 bg-red-50/50'}`}>
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-full ${result.valid ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {result.valid ? <ShieldCheck className="w-8 h-8" /> : <ShieldAlert className="w-8 h-8" />}
                    </div>
                    
                    <div className="flex-1">
                      <h3 className={`text-lg font-bold ${result.valid ? 'text-green-800' : 'text-red-800'}`}>
                        {result.valid ? 'Certificate is VALID' : 'Certificate is INVALID'}
                      </h3>
                      <p className={`text-sm mt-1 ${result.valid ? 'text-green-700' : 'text-red-700'}`}>
                        {result.valid 
                          ? 'This document is authentically signed and present on the blockchain.' 
                          : 'No matching record found. The hash may be incorrect or the document forged.'}
                      </p>

                      {result.valid && result.data && (
                        <div className="mt-4 bg-white/80 rounded-lg p-4 border border-green-200/50">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><p className="text-xs text-slate-500 uppercase">Student</p><p className="font-medium">{result.data.studentName}</p></div>
                            <div><p className="text-xs text-slate-500 uppercase">Course</p><p className="font-medium">{result.data.course}</p></div>
                            <div><p className="text-xs text-slate-500 uppercase">Issued By</p><p className="font-medium">{result.data.issuerName}</p></div>
                            <div><p className="text-xs text-slate-500 uppercase">Date</p><p className="font-medium">{new Date(result.data.issueDate).toLocaleDateString()}</p></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // LOGS
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-bold text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Time</th>
                    <th className="px-6 py-4">Hash Queried</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="px-6 py-4 font-mono text-xs">{log.certificateHash.substring(0, 16)}...</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${log.isValid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {log.isValid ? 'Valid' : 'Invalid'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && <tr><td colSpan={3} className="px-6 py-12 text-center text-slate-400">No verification history yet.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};