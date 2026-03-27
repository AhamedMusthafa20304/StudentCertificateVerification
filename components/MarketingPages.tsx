import React from 'react';
import { ShieldCheck, Database, QrCode, Zap, Lock, Globe, CheckCircle, ArrowRight, Server, FileCheck, Users, Mail } from 'lucide-react';

interface PageProps {
  onNavigate: (page: string, role?: string) => void;
}

export const LandingPage: React.FC<PageProps> = ({ onNavigate }) => (
  <div className="animate-fade-in">
    {/* Hero Section */}
    <div className="relative overflow-hidden bg-slate-900 text-white pt-20 pb-32">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1639322537228-f710d846310a?q=80&w=2832&auto=format&fit=crop')] bg-cover bg-center opacity-10"></div>
      <div className="max-w-6xl mx-auto px-6 relative z-10 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-400/30 rounded-full px-4 py-1.5 mb-8 backdrop-blur-sm">
          <span className="flex h-2 w-2 rounded-full bg-indigo-400 animate-pulse"></span>
          <span className="text-sm font-medium text-indigo-200">Live on Testnet</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          Blockchain-Powered <br /> Certificate Validation
        </h1>
        <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
          Issue tamper-proof digital credentials that are instantly verifiable, transparent, and immutable using decentralized technology.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => onNavigate('dashboard', 'ADMIN')}
            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold transition-all shadow-lg shadow-indigo-900/50 flex items-center justify-center gap-2"
          >
            Issue Certificate
            <ArrowRight className="w-5 h-5" />
          </button>
          <button 
            onClick={() => onNavigate('dashboard', 'VERIFIER')}
            className="px-8 py-4 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-lg font-bold transition-all flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-5 h-5" />
            Verify Now
          </button>
        </div>
      </div>
    </div>

    {/* Quick Stats */}
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="text-center">
          <p className="text-4xl font-bold text-slate-900">100%</p>
          <p className="text-sm text-slate-500 mt-1 uppercase tracking-wide">Tamper Proof</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-bold text-slate-900">0s</p>
          <p className="text-sm text-slate-500 mt-1 uppercase tracking-wide">Downtime</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-bold text-slate-900">24/7</p>
          <p className="text-sm text-slate-500 mt-1 uppercase tracking-wide">Verification</p>
        </div>
        <div className="text-center">
          <p className="text-4xl font-bold text-slate-900">SHA-256</p>
          <p className="text-sm text-slate-500 mt-1 uppercase tracking-wide">Security</p>
        </div>
      </div>
    </div>
  </div>
);

export const FeaturesPage: React.FC = () => (
  <div className="max-w-6xl mx-auto px-6 py-20 animate-fade-in">
    <div className="text-center mb-16">
      <h2 className="text-3xl font-bold text-slate-900 mb-4">Why Choose Blockchain Validation?</h2>
      <p className="text-slate-500 max-w-2xl mx-auto">Traditional paper certificates are easily forged and hard to verify. Our decentralized solution offers a superior alternative.</p>
    </div>

    <div className="grid md:grid-cols-3 gap-8">
      {[
        {
          icon: <Lock className="w-8 h-8 text-indigo-600" />,
          title: "Secure Storage",
          desc: "Certificates are hashed using SHA-256 and stored on an immutable blockchain ledger."
        },
        {
          icon: <CheckCircle className="w-8 h-8 text-emerald-600" />,
          title: "Tamper-Proof",
          desc: "Once issued, records cannot be altered or deleted by anyone, ensuring absolute integrity."
        },
        {
          icon: <QrCode className="w-8 h-8 text-blue-600" />,
          title: "Instant Verification",
          desc: "Verifiers can scan a QR code to instantly check the authenticity of any document."
        },
        {
          icon: <Zap className="w-8 h-8 text-amber-500" />,
          title: "Real-Time Validation",
          desc: "No manual backend checks needed. The smart contract validates data in milliseconds."
        },
        {
          icon: <Globe className="w-8 h-8 text-cyan-600" />,
          title: "Global Access",
          desc: "Certificates can be verified from anywhere in the world without third-party dependency."
        },
        {
          icon: <Database className="w-8 h-8 text-purple-600" />,
          title: "Decentralized",
          desc: "No single point of failure. Data is distributed across the blockchain network."
        }
      ].map((feature, idx) => (
        <div key={idx} className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="mb-4 bg-slate-50 w-16 h-16 rounded-xl flex items-center justify-center">
            {feature.icon}
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
          <p className="text-slate-500 leading-relaxed">
            {feature.desc}
          </p>
        </div>
      ))}
    </div>
  </div>
);

export const HowItWorksPage: React.FC = () => (
  <div className="max-w-6xl mx-auto px-6 py-20 animate-fade-in">
    <div className="text-center mb-16">
      <h2 className="text-3xl font-bold text-slate-900 mb-4">How It Works</h2>
      <p className="text-slate-500 max-w-2xl mx-auto">A seamless process for institutions, students, and verifiers.</p>
    </div>

    <div className="relative">
      {/* Connector Line */}
      <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -z-10 transform -translate-y-1/2"></div>

      <div className="grid md:grid-cols-4 gap-8">
        {[
          {
            step: "01",
            title: "Issue",
            desc: "Institution uploads certificate details & file."
          },
          {
            step: "02",
            title: "Hash",
            desc: "System generates a unique SHA-256 digital fingerprint."
          },
          {
            step: "03",
            title: "Store",
            desc: "Hash is stored permanently on the Blockchain."
          },
          {
            step: "04",
            title: "Verify",
            desc: "Employers scan QR to match hash against the chain."
          }
        ].map((item, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center">
            <div className="w-12 h-12 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4 ring-4 ring-indigo-50">
              {item.step}
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
            <p className="text-sm text-slate-500">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
    
    {/* Visual Flow Representation */}
    <div className="mt-20 bg-slate-900 rounded-3xl p-8 md:p-12 overflow-hidden relative">
       <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
       <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
       
       <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 text-white">
          <div className="text-center md:text-left">
             <h3 className="text-2xl font-bold mb-4">Ready to secure your credentials?</h3>
             <p className="text-indigo-200 max-w-md">Start issuing or verifying certificates on the blockchain today with our easy-to-use platform.</p>
          </div>
          <div className="flex gap-4">
             <div className="bg-white/10 backdrop-blur p-4 rounded-lg border border-white/10 text-center">
                <FileCheck className="w-8 h-8 mx-auto mb-2 text-indigo-400"/>
                <span className="text-sm font-medium">Issue</span>
             </div>
             <ArrowRight className="w-6 h-6 self-center text-slate-500"/>
             <div className="bg-white/10 backdrop-blur p-4 rounded-lg border border-white/10 text-center">
                <Server className="w-8 h-8 mx-auto mb-2 text-indigo-400"/>
                <span className="text-sm font-medium">Blockchain</span>
             </div>
             <ArrowRight className="w-6 h-6 self-center text-slate-500"/>
             <div className="bg-white/10 backdrop-blur p-4 rounded-lg border border-white/10 text-center">
                <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-emerald-400"/>
                <span className="text-sm font-medium">Valid</span>
             </div>
          </div>
       </div>
    </div>
  </div>
);

export const AboutPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-6 py-20 animate-fade-in">
    <div className="mb-16">
      <h2 className="text-3xl font-bold text-slate-900 mb-6">About the System</h2>
      <div className="prose prose-slate max-w-none">
        <p className="text-lg text-slate-600 mb-6">
          The <strong>CertiVerifier Student Certificate Validation System</strong> addresses the growing problem of educational certificate forgery. 
          By leveraging blockchain technology, we create a decentralized trust layer that eliminates the need for manual background checks or third-party verification agencies.
        </p>
      </div>
    </div>

    <div className="grid md:grid-cols-2 gap-12">
      <div>
        <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
           <Database className="w-5 h-5 text-indigo-600" />
           What is Blockchain?
        </h3>
        <p className="text-slate-500 mb-6">
          A blockchain is a distributed ledger that records transactions across many computers so that the record cannot be altered retroactively. 
          This makes it the perfect technology for storing high-value proofs like educational degrees.
        </p>
        
        <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
           <Users className="w-5 h-5 text-indigo-600" />
           Who is it for?
        </h3>
        <ul className="space-y-3 text-slate-500">
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 mt-1 shrink-0" />
            <span><strong>Universities:</strong> To streamline issuance and protect reputation.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 mt-1 shrink-0" />
            <span><strong>Students:</strong> To have permanent, portable proof of achievement.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-500 mt-1 shrink-0" />
            <span><strong>Employers:</strong> To instantly verify candidate claims.</span>
          </li>
        </ul>
      </div>

      <div className="bg-slate-50 p-8 rounded-2xl border border-slate-200">
        <h3 className="text-xl font-bold text-slate-900 mb-6">Technical Architecture</h3>
        <div className="space-y-6">
          <div>
            <div className="flex justify-between text-sm font-medium text-slate-700 mb-2">
              <span>Frontend (React)</span>
              <span className="text-indigo-600">User Interface</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full w-full"></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm font-medium text-slate-700 mb-2">
              <span>Smart Contract (Solidity)</span>
              <span className="text-indigo-600">Logic Layer</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full w-full"></div>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-sm font-medium text-slate-700 mb-2">
              <span>IPFS Storage</span>
              <span className="text-indigo-600">File Storage</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-indigo-600 h-2 rounded-full w-full"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const ContactPage: React.FC = () => (
  <div className="max-w-xl mx-auto px-6 py-20 animate-fade-in">
    <div className="text-center mb-10">
      <h2 className="text-3xl font-bold text-slate-900">Get in Touch</h2>
      <p className="text-slate-500 mt-2">Have questions about integrating CertiVerifier at your institution?</p>
    </div>

    <form className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
        <input type="text" className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="John Doe" />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
        <input type="email" className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="john@example.com" />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
        <textarea rows={4} className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="How can we help?"></textarea>
      </div>
      <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2">
        <Mail className="w-5 h-5" />
        Send Message
      </button>
    </form>
  </div>
);