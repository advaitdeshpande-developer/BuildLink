import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './context/AuthContext';
import { useSocket } from './context/SocketContext';
import { 
  Compass, Search, ShoppingBag, FileText, Wallet, LogOut, Bell, Wrench, 
  Truck, Shield, HardHat, Plus, Star, Send, Trash2, CheckCircle, 
  Clock, ArrowRight, Lock, Eye, AlertTriangle, MessageSquare, MapPin, 
  TrendingUp, RefreshCw, BarChart2, DollarSign, Users, Award, Briefcase, PlusCircle
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, BarChart, Bar, Legend, PieChart, Pie, Cell 
} from 'recharts';

export default function App() {
  const { user, token, loading, authError, login, register, logout, updateWallet } = useAuth();
  const { socket, invitations, removeInvitation, showToast } = useSocket();
  
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [authMode, setAuthMode] = useState('login'); // login, register
  const [registerRole, setRegisterRole] = useState('resident');
  
  // Auth Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [categories, setCategories] = useState('Cement');
  
  // App navigation redirect helper
  useEffect(() => {
    if (user) {
      setCurrentTab('dashboard');
    } else {
      setCurrentTab('landing');
    }
  }, [user]);

  // Loading state overlay
  if (loading) {
    return (
      <div className="min-h-screen bg-[#070a13] flex flex-col justify-center items-center">
        <div className="w-16 h-16 border-4 border-t-orange-500 border-r-transparent border-b-orange-500 border-l-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-orange-500 font-semibold tracking-wider animate-pulse">LOADING BUILDLINK...</p>
      </div>
    );
  }

  // Handle user authentication submissions
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (authMode === 'login') {
      try {
        await login(email, password);
        showToast('Welcome Back', 'Logged in successfully!', 'info');
      } catch (err) {
        showToast('Login Failed', err.message, 'alert');
      }
    } else {
      const payload = {
        name,
        email,
        password,
        role: registerRole,
        phoneNumber: phone,
        categories: registerRole === 'supplier' ? [categories] : [],
        serviceRadius: registerRole === 'supplier' ? 12 : 0,
        basePrice: registerRole === 'supplier' ? 350 : 0
      };
      try {
        const res = await register(payload);
        showToast('Registered!', res.message, 'info');
        setAuthMode('login');
        setPassword('');
      } catch (err) {
        showToast('Registration Failed', err.message, 'alert');
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080d1a] text-slate-200">
      {/* Navigation Header */}
      <header className="glass-panel sticky top-0 z-40 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => user ? setCurrentTab('dashboard') : setCurrentTab('landing')}>
          <div className="bg-gradient-to-tr from-orange-500 to-amber-400 p-2.5 rounded-xl shadow-lg shadow-orange-500/20">
            <HardHat className="w-6 h-6 text-slate-900" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5 font-sans">
              BUILD<span className="text-orange-500">LINK</span>
            </h1>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Society & Contractor Network</span>
          </div>
        </div>

        {user ? (
          <div className="flex items-center gap-4">
            {/* Wallet Panel */}
            <div className="hidden sm:flex items-center gap-2 bg-slate-900/80 px-3.5 py-1.5 rounded-xl border border-slate-800">
              <Wallet className="w-4 h-4 text-orange-500" />
              <span className="text-xs text-slate-400 font-medium">Wallet:</span>
              <span className="text-sm font-bold text-emerald-400">₹{user.walletBalance.toLocaleString()}</span>
            </div>

            {/* Role indicator badge */}
            <div className="px-3 py-1 rounded-full text-xs font-semibold tracking-wider bg-orange-950/80 border border-orange-500/30 text-orange-400 capitalize">
              👷‍♂️ {user.role.replace('_', ' ')}
            </div>

            {/* Quick Profile / Logout */}
            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-sm font-semibold text-slate-300">{user.name}</span>
              <button 
                onClick={() => {
                  logout();
                  showToast('Signed Out', 'You have logged out of BuildLink', 'info');
                }}
                className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition duration-300"
                title="Log Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button 
              onClick={() => { setAuthMode('login'); setCurrentTab('auth'); }}
              className="text-sm text-slate-300 hover:text-white px-4 py-2 transition font-medium"
            >
              Sign In
            </button>
            <button 
              onClick={() => { setAuthMode('register'); setCurrentTab('auth'); }}
              className="bg-orange-500 text-slate-950 font-bold px-4 py-2 rounded-xl text-sm shadow-md hover:bg-orange-400 transition"
            >
              Get Started
            </button>
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col md:flex-row relative">
        {/* User Sidebar if logged in */}
        {user && (
          <aside className="w-full md:w-64 bg-[#0a1020]/90 border-r border-slate-800 p-4 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-x-visible">
            <SidebarButton active={currentTab === 'dashboard'} icon={<Compass />} label="Dashboard" onClick={() => setCurrentTab('dashboard')} />
            
            {user.role === 'resident' && (
              <>
                <SidebarButton active={currentTab === 'marketplace'} icon={<ShoppingBag />} label="Materials Portal" onClick={() => setCurrentTab('marketplace')} />
                <SidebarButton active={currentTab === 'projects'} icon={<Briefcase />} label="Project Timelines" onClick={() => setCurrentTab('projects')} />
                <SidebarButton active={currentTab === 'society'} icon={<Shield />} label="Society Hub" onClick={() => setCurrentTab('society')} />
                <SidebarButton active={currentTab === 'wallet'} icon={<Wallet />} label="Wallet & Escrow" onClick={() => setCurrentTab('wallet')} />
              </>
            )}
            {user.role === 'supplier' && (
              <>
                <SidebarButton active={currentTab === 'catalog'} icon={<ShoppingBag />} label="My Catalog" onClick={() => setCurrentTab('catalog')} />
                <SidebarButton active={currentTab === 'earnings'} icon={<DollarSign />} label="Earnings & Analytics" onClick={() => setCurrentTab('earnings')} />
              </>
            )}
            {user.role === 'society_admin' && (
              <>
                <SidebarButton active={currentTab === 'society_approvals'} icon={<Users />} label="Resident Registry" onClick={() => setCurrentTab('society_approvals')} />
                <SidebarButton active={currentTab === 'society_logs'} icon={<FileText />} label="Visitor / Complaints" onClick={() => setCurrentTab('society_logs')} />
              </>
            )}
            {user.role === 'super_admin' && (
              <>
                <SidebarButton active={currentTab === 'admin_approvals'} icon={<Shield />} label="Approve Vendors" onClick={() => setCurrentTab('admin_approvals')} />
                <SidebarButton active={currentTab === 'admin_telemetry'} icon={<TrendingUp />} label="Platform Metrics" onClick={() => setCurrentTab('admin_telemetry')} />
              </>
            )}
          </aside>
        )}

        {/* Dynamic Views Rendering */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto max-w-7xl mx-auto w-full">
          {/* Landing Page */}
          {currentTab === 'landing' && <LandingView onStartAuth={(mode) => { setAuthMode(mode); setCurrentTab('auth'); }} />}

          {/* Auth Page */}
          {currentTab === 'auth' && (
            <div className="max-w-md mx-auto my-12 bg-[#0c1224] rounded-2xl border border-slate-800 p-8 shadow-2xl glass-card">
              <h2 className="text-2xl font-bold text-white tracking-tight mb-6">
                {authMode === 'login' ? 'Sign In to BuildLink' : 'Register BuildLink Account'}
              </h2>
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Full Name</label>
                      <input 
                        type="text" required value={name} onChange={e => setName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-orange-500"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Phone Number</label>
                      <input 
                        type="tel" required value={phone} onChange={e => setPhone(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-orange-500"
                        placeholder="+91 XXXXX XXXXX"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">I am a...</label>
                      <select 
                        value={registerRole} onChange={e => setRegisterRole(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-orange-500"
                      >
                        <option value="resident">Resident / Building Owner</option>
                        <option value="supplier">Supplier / Service Contractor</option>
                        <option value="society_admin">Society Administrator</option>
                      </select>
                    </div>

                    {registerRole === 'supplier' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 mb-1">Supplier Category</label>
                        <select 
                          value={categories} onChange={e => setCategories(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-orange-500"
                        >
                          <option value="Cement">Cement Materials</option>
                          <option value="Steel">Steel & Rebars</option>
                          <option value="Bricks">Bricks & Sand</option>
                          <option value="Plumber">Contract Plumber</option>
                          <option value="Electrician">Contract Electrician</option>
                          <option value="Hardware">Hardware Supplies</option>
                        </select>
                      </div>
                    )}
                  </>
                )}
                
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Email Address</label>
                  <input 
                    type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-orange-500"
                    placeholder="name@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Password</label>
                  <input 
                    type="password" required value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-orange-500"
                    placeholder="••••••••"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-slate-950 font-bold py-3 rounded-xl hover:from-orange-500 hover:to-amber-400 transition shadow-lg shadow-orange-500/15"
                >
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              <div className="mt-6 text-center text-sm">
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                  className="text-orange-400 hover:text-orange-300 font-semibold"
                >
                  {authMode === 'login' ? 'Create a new account' : 'Already have an account? Sign In'}
                </button>
              </div>
            </div>
          )}

          {/* Dashboards Routing */}
          {currentTab === 'dashboard' && user && (
            <>
              {user.role === 'resident' && <ResidentDashboard token={token} user={user} updateWallet={updateWallet} showToast={showToast} />}
              {user.role === 'supplier' && <SupplierDashboard token={token} user={user} updateWallet={updateWallet} showToast={showToast} invitations={invitations} removeInvitation={removeInvitation} />}
              {user.role === 'society_admin' && <SocietyAdminDashboard token={token} user={user} showToast={showToast} />}
              {user.role === 'super_admin' && <SuperAdminDashboard token={token} user={user} showToast={showToast} />}
            </>
          )}

          {/* Additional Resident Tabs */}
          {currentTab === 'marketplace' && user?.role === 'resident' && <MarketplaceView token={token} user={user} updateWallet={updateWallet} showToast={showToast} />}
          {currentTab === 'projects' && user?.role === 'resident' && <ProjectsView token={token} user={user} showToast={showToast} />}
          {currentTab === 'society' && user?.role === 'resident' && <ResidentSocietyView token={token} user={user} showToast={showToast} />}
          {currentTab === 'wallet' && user?.role === 'resident' && <WalletView token={token} user={user} updateWallet={updateWallet} showToast={showToast} />}

          {/* Additional Supplier Tabs */}
          {currentTab === 'catalog' && user?.role === 'supplier' && <SupplierCatalogView token={token} user={user} showToast={showToast} />}
          {currentTab === 'earnings' && user?.role === 'supplier' && <SupplierEarningsView token={token} user={user} showToast={showToast} />}

          {/* Additional Society Admin Tabs */}
          {currentTab === 'society_approvals' && user?.role === 'society_admin' && <SocietyApprovalsView token={token} user={user} showToast={showToast} />}
          {currentTab === 'society_logs' && user?.role === 'society_admin' && <SocietyLogsView token={token} user={user} showToast={showToast} />}

          {/* Additional Super Admin Tabs */}
          {currentTab === 'admin_approvals' && user?.role === 'super_admin' && <AdminApprovalsView token={token} user={user} showToast={showToast} />}
          {currentTab === 'admin_telemetry' && user?.role === 'super_admin' && <AdminTelemetryView token={token} user={user} showToast={showToast} />}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 border-t border-slate-900 bg-slate-950/80 text-center text-xs text-slate-500">
        © 2026 BuildLink Technologies Private Limited. All Rights Reserved. Powered by AI Location-Allocation Engine.
      </footer>
    </div>
  );
}

// ==========================================
// UTILITY/COMMON COMPONENTS
// ==========================================

function SidebarButton({ active, icon, label, onClick }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition duration-300 w-full whitespace-nowrap md:w-auto ${
        active 
          ? 'bg-orange-500/10 text-orange-500 border-l-2 border-orange-500' 
          : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
      }`}
    >
      {React.cloneElement(icon, { className: 'w-4 h-4' })}
      <span>{label}</span>
    </button>
  );
}

// Razorpay simulated modal
function RazorpayPaymentGateway({ isOpen, amount, onClose, onSuccess }) {
  const [cardNumber, setCardNumber] = useState('4111 2222 3333 4444');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [paying, setPaying] = useState(false);

  if (!isOpen) return null;

  const handlePay = () => {
    setPaying(true);
    setTimeout(() => {
      setPaying(false);
      onSuccess();
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
        <div className="flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg text-white font-bold text-xs">RP</div>
            <span className="text-sm font-bold text-white">Razorpay Secure Checkout</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
        </div>

        <div className="py-4 space-y-4">
          <div className="bg-slate-950 p-4 rounded-xl flex justify-between items-center">
            <span className="text-xs text-slate-400">Paying BuildLink Corp:</span>
            <span className="text-lg font-bold text-orange-500">₹{amount.toLocaleString()}</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Card Number</label>
              <input 
                type="text" value={cardNumber} onChange={e => setCardNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Expiry Date</label>
                <input 
                  type="text" value={expiry} onChange={e => setExpiry(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">CVV</label>
                <input 
                  type="password" value={cvv} onChange={e => setCvv(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        <button 
          onClick={handlePay} disabled={paying}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-sm transition flex items-center justify-center gap-2"
        >
          {paying ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Authorizing Card...</span>
            </>
          ) : (
            `Pay ₹${amount.toLocaleString()}`
          )}
        </button>
      </div>
    </div>
  );
}

// Live interactive Map simulator
function InteractiveMapSimulator({ startLat, startLng, destLat, destLng, activeSupplierName, searchRadius, isSearching }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // 1. Draw Grid Lines (Blueprint design)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const gridSize = 25;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Coordinates conversion utility
    // Map bounds: lat from 12.95 to 12.98, lng from 77.73 to 77.77
    const latMin = 12.95;
    const latMax = 12.98;
    const lngMin = 77.73;
    const lngMax = 77.77;

    const toX = (lng) => ((lng - lngMin) / (lngMax - lngMin)) * width;
    const toY = (lat) => (1 - (lat - latMin) / (latMax - latMin)) * height;

    const custX = toX(startLng);
    const custY = toY(startLat);

    // 2. Draw search radius circle if searching
    if (isSearching) {
      const radiusPixels = (searchRadius / 15) * width; // scaled relative to viewport
      
      // Radar fill
      ctx.beginPath();
      ctx.arc(custX, custY, radiusPixels, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.05)';
      ctx.fill();
      
      // Radar ring
      ctx.beginPath();
      ctx.arc(custX, custY, radiusPixels, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Draw Route Path if supplier exists
    if (destLat && destLng) {
      const suppX = toX(destLng);
      const suppY = toY(destLat);

      ctx.beginPath();
      ctx.moveTo(custX, custY);
      ctx.lineTo(suppX, suppY);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Supplier Vehicle
      ctx.beginPath();
      ctx.arc(suppX, suppY, 12, 0, 2 * Math.PI);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚚', suppX, suppY);

      // Label Supplier name
      ctx.fillStyle = '#ef4444';
      ctx.font = '10px Arial';
      ctx.fillText(activeSupplierName || 'Supplier', suppX, suppY - 18);
    }

    // 4. Draw Customer Marker (Home)
    ctx.beginPath();
    ctx.arc(custX, custY, 10, 0, 2 * Math.PI);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏠', custX, custY);
    
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 10px Arial';
    ctx.fillText('My Site (C-402)', custX, custY - 16);

  }, [startLat, startLng, destLat, destLng, activeSupplierName, searchRadius, isSearching]);

  return (
    <div className="relative border border-slate-800 rounded-2xl overflow-hidden shadow-inner bg-[#050811] h-64 sm:h-96">
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={400} 
        className="w-full h-full block"
      />
      <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800 text-[10px] text-slate-400 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>BuildLink Telemetry Map (GPS Active)</span>
      </div>
    </div>
  );
}

// Real-Time Chat Widget inside Service Bookings
function LiveChatWidget({ bookingId, currentUserId }) {
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!socket || !bookingId) return;

    // Join booking chat room
    socket.emit('join_chat', { bookingId });

    const handleMessage = (msg) => {
      if (msg.bookingId === bookingId) {
        setMessages(prev => {
          if (prev.some(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
    };

    socket.on('chat_message_received', handleMessage);

    // Load message history from backend mock/DB
    const fetchChatHistory = async () => {
      try {
        const token = localStorage.getItem('buildlink_token');
        const res = await fetch(`/api/bookings?bookingId=${bookingId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        // We will mock historical messages if none found
        setMessages([
          { _id: 'h1', senderId: 'system', message: 'Chat line secured. Tap to start.', timestamp: new Date() }
        ]);
      } catch (err) {
        console.error(err);
      }
    };
    fetchChatHistory();

    return () => {
      socket.off('chat_message_received', handleMessage);
    };
  }, [socket, bookingId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !socket) return;
    
    socket.emit('chat_message', {
      bookingId,
      senderId: currentUserId,
      message: input.trim()
    });
    
    setInput('');
  };

  return (
    <div className="bg-[#0b0f19] border border-slate-800 rounded-xl overflow-hidden flex flex-col h-64">
      <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
        <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-orange-500" />
          Secure Chat Link
        </span>
        <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">Encrypted</span>
      </div>

      <div className="flex-1 p-3 overflow-y-auto space-y-2 text-xs">
        {messages.map((msg, index) => {
          const isMe = msg.senderId === currentUserId;
          const isSys = msg.senderId === 'system';
          return (
            <div key={msg._id || index} className={`flex ${isMe ? 'justify-end' : isSys ? 'justify-center' : 'justify-start'}`}>
              <div className={`p-2.5 rounded-xl max-w-[80%] ${
                isMe 
                  ? 'bg-orange-500 text-slate-950 font-semibold' 
                  : isSys 
                  ? 'bg-slate-950/60 border border-slate-800 text-slate-400 italic text-center' 
                  : 'bg-slate-900 border border-slate-800 text-slate-200'
              }`}>
                <p>{msg.message}</p>
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      <div className="p-2 border-t border-slate-800 flex gap-2">
        <input 
          type="text" value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-orange-500"
          placeholder="Type message..."
        />
        <button 
          onClick={handleSend}
          className="p-1.5 bg-orange-500 text-slate-950 hover:bg-orange-400 rounded-lg transition"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ==========================================
// VIEWS & DASHBOARDS
// ==========================================

// 1. Landing View
function LandingView({ onStartAuth }) {
  return (
    <div className="space-y-12 py-6">
      {/* Hero section */}
      <section className="text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 px-4 py-1.5 rounded-full text-xs font-semibold text-orange-400">
          <Award className="w-3.5 h-3.5" />
          Next-Gen AI Location-Allocation Engine
        </div>
        <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight font-sans">
          Connects Residents, Societies & <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-400">Builders</span> Smarter.
        </h2>
        <p className="text-slate-400 text-base sm:text-lg">
          BuildLink links building sites, housing estates, raw material suppliers, and specialized mechanics through intelligent spatial routing. Get bids locked in under 15 seconds.
        </p>
        <div className="flex justify-center gap-4">
          <button 
            onClick={() => onStartAuth('register')}
            className="bg-gradient-to-r from-orange-600 to-orange-500 text-slate-950 font-bold px-8 py-3.5 rounded-xl hover:from-orange-500 hover:to-amber-400 transition shadow-lg shadow-orange-500/15 flex items-center gap-2"
          >
            <span>Launch Platform</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onStartAuth('login')}
            className="bg-slate-900 text-slate-200 border border-slate-800 font-semibold px-8 py-3.5 rounded-xl hover:bg-slate-800 hover:text-white transition"
          >
            Sign In
          </button>
        </div>
      </section>

      {/* Roles features grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
        <LandingCard 
          icon={<Shield className="text-emerald-400" />}
          title="For Societies"
          description="Manage gated notices, circular alerts, resident directories, visitor logs, and resolve maintenance complaints with escalation metrics."
        />
        <LandingCard 
          icon={<Wrench className="text-orange-400" />}
          title="For Contractors"
          description="Receive location-allocated calls, list hardware catalogs, coordinate quotes, accept orders, and cash out secured earnings."
        />
        <LandingCard 
          icon={<HardHat className="text-blue-400" />}
          title="For Residents"
          description="Purchase raw materials, request electricians/plumbers with live GPS trackers, track budgets, and manage home renovation tasks."
        />
      </section>
    </div>
  );
}

function LandingCard({ icon, title, description }) {
  return (
    <div className="p-6 rounded-2xl border border-slate-800/80 bg-[#0b1020]/60 glass-card space-y-3 hover:border-slate-700 transition duration-300">
      <div className="bg-slate-900/90 w-12 h-12 rounded-xl flex items-center justify-center border border-slate-800 shadow-md">
        {React.cloneElement(icon, { className: 'w-6 h-6' })}
      </div>
      <h3 className="text-lg font-bold text-white">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

// 2. Resident Dashboard
function ResidentDashboard({ token, user, updateWallet, showToast }) {
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [activeBooking, setActiveBooking] = useState(null);
  const [category, setCategory] = useState('Plumber');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(350);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingInProcess, setBookingInProcess] = useState(false);
  const [bookingStatusText, setBookingStatusText] = useState('');
  const [searchRadius, setSearchRadius] = useState(5);
  const [isSearching, setIsSearching] = useState(false);
  const [suppLoc, setSuppLoc] = useState(null);
  const [suppName, setSuppName] = useState('');
  
  // Custom Reviews state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Fetch Resident Bookings
  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await fetch('/api/bookings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBookings(data);
        // Find active tracking booking
        const tracking = data.find(b => ['searching', 'allocated', 'accepted', 'started'].includes(b.status));
        if (tracking) {
          setActiveBooking(tracking);
          if (tracking.status === 'searching') {
            setIsSearching(true);
          } else {
            setIsSearching(false);
          }
          if (tracking.supplierId) {
            // Mock Location near society: lat: 12.9698, lng: 77.7499
            // Set supplier coordinates initially
            setSuppLoc({ lat: 12.9725, lng: 77.7520 });
            setSuppName(tracking.supplierName);
          }
        } else {
          setActiveBooking(null);
          setSuppLoc(null);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    
    // Set up socket listener for live statuses
    if (socket) {
      socket.on('booking_status_updated', (data) => {
        setBookingStatusText(data.message);
        if (data.status === 'allocated') {
          setIsSearching(false);
        }
        fetchBookings();
      });

      socket.on('supplier_location_updated', (data) => {
        setSuppLoc({ lat: data.lat, lng: data.lng });
      });
    }

    return () => {
      if (socket) {
        socket.off('booking_status_updated');
        socket.off('supplier_location_updated');
      }
    };
  }, [token, socket]);

  // Request Service Booking Call
  const handleRequestService = async (e) => {
    e.preventDefault();
    if (user.walletBalance < price) {
      showToast('Insufficient Balance', 'Please top up your wallet to book services.', 'alert');
      return;
    }

    setBookingInProcess(true);
    setBookingStatusText('Submitting request...');
    setIsSearching(true);
    setSearchRadius(5);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          category,
          description,
          lat: 12.9698, // Society Location: Prestige Meadows (Varthur)
          lng: 77.7499,
          price
        })
      });

      if (res.ok) {
        const data = await res.json();
        showToast('Request Launched', 'Searching nearest suppliers...', 'info');
        
        // Loop radius updates simulation locally if socket delay is high
        const timer = setInterval(() => {
          setSearchRadius(prev => {
            if (prev >= 25) {
              clearInterval(timer);
              return 25;
            }
            return prev + 5;
          });
        }, 3000);

        setTimeout(() => {
          fetchBookings();
          setBookingInProcess(false);
        }, 1000);
      } else {
        setIsSearching(false);
        setBookingInProcess(false);
      }
    } catch (err) {
      console.error(err);
      setIsSearching(false);
      setBookingInProcess(false);
    }
  };

  // Deposit funds to escrow
  const handleEscrowDeposit = async (bookingId) => {
    try {
      const res = await fetch('/api/payments/escrow-deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bookingId })
      });
      if (res.ok) {
        const data = await res.json();
        showToast('Escrow Paid', 'Funds locked in platform safety escrow.', 'payment');
        // Refresh wallet
        const me = await fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${token}` } });
        if (me.ok) {
          const u = await me.json();
          updateWallet(u.walletBalance);
        }
        fetchBookings();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Confirm Complete & Release Escrow
  const handleReleaseEscrow = async (bookingId) => {
    try {
      const res = await fetch('/api/payments/escrow-release', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bookingId })
      });
      if (res.ok) {
        showToast('Escrow Released', 'Payment released to contractor wallet.', 'payment');
        await fetch('/api/bookings/' + bookingId + '/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ status: 'completed' })
        });
        fetchBookings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Cancel Booking
  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: 'cancelled' })
      });
      if (res.ok) {
        showToast('Cancelled', 'Service booking cancelled.', 'warning');
        fetchBookings();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Rating & Review
  const handleSubmitReview = async (e, bookingId) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/bookings/${bookingId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment })
      });
      if (res.ok) {
        showToast('Review Saved', 'Thank you for your feedback!', 'success');
        setReviewComment('');
        fetchBookings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Resident Portal</h2>
          <p className="text-xs text-slate-400">Home Site: Prestige Green Meadows, Flat C-402</p>
        </div>
        <button 
          onClick={fetchBookings}
          className="p-2 border border-slate-800 bg-[#0d1324] hover:bg-slate-900 text-slate-300 rounded-xl flex items-center gap-1.5 text-xs transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Sync Feed
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Work Map Tracker / Request widget */}
        <div className="lg:col-span-2 space-y-6">
          {activeBooking ? (
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-orange-500 uppercase tracking-widest">Active Dispatch Telemetry</span>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {activeBooking.category} Service Order
                  </h3>
                  <p className="text-xs text-slate-400">Status: <span className="text-orange-400 capitalize font-semibold">{activeBooking.status}</span></p>
                </div>
                <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-xs text-slate-300 font-bold">
                  ₹{activeBooking.price}
                </div>
              </div>

              {/* Map Canvas */}
              <InteractiveMapSimulator 
                startLat={12.9698} 
                startLng={77.7499} 
                destLat={suppLoc?.lat} 
                destLng={suppLoc?.lng}
                activeSupplierName={suppName}
                searchRadius={searchRadius}
                isSearching={isSearching}
              />

              <div className="bg-[#050811] p-4 rounded-xl border border-slate-850 text-xs flex items-center justify-between">
                <div>
                  <p className="text-slate-400">Engine Logs:</p>
                  <p className="font-semibold text-slate-200 mt-1">{bookingStatusText || 'Telemetry active. Checking connection...'}</p>
                </div>
                {activeBooking.status === 'searching' && (
                  <span className="w-5 h-5 border-2 border-t-orange-500 border-r-transparent border-b-orange-500 border-l-transparent rounded-full animate-spin"></span>
                )}
              </div>

              {/* Workflow Actions */}
              <div className="flex flex-wrap gap-3">
                {activeBooking.status === 'allocated' && activeBooking.paymentStatus === 'pending' && (
                  <button 
                    onClick={() => handleEscrowDeposit(activeBooking._id)}
                    className="flex-1 bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition"
                  >
                    Lock ₹{activeBooking.price} in Escrow to Start Work
                  </button>
                )}

                {activeBooking.status === 'started' && activeBooking.paymentStatus === 'escrow' && (
                  <button 
                    onClick={() => handleReleaseEscrow(activeBooking._id)}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Confirm Completion & Release Escrow
                  </button>
                )}

                {['created', 'searching'].includes(activeBooking.status) && (
                  <button 
                    onClick={() => handleCancelBooking(activeBooking._id)}
                    className="px-4 py-2.5 border border-slate-800 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold rounded-xl text-sm transition"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Service Booking Request Form */
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Wrench className="w-5 h-5 text-orange-500" />
                Dispatch Location Contractor
              </h3>
              <form onSubmit={handleRequestService} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Contract Category</label>
                    <select 
                      value={category} onChange={e => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-orange-500 text-sm"
                    >
                      <option value="Plumber">Plumber (Leakages, Taps, Piping)</option>
                      <option value="Electrician">Electrician (Wiring, Lighting, Meter)</option>
                      <option value="Mason">Mason (Concrete, Plaster, Bricklayer)</option>
                      <option value="Carpenter">Carpenter (Cabinets, Woodwork)</option>
                      <option value="Painter">Painter (Walls, Primer, Exterior)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Base Price Offer (₹)</label>
                    <input 
                      type="number" value={price} onChange={e => setPrice(parseInt(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-orange-500 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Problem Description</label>
                  <textarea 
                    rows="3" required value={description} onChange={e => setDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-orange-500 text-sm"
                    placeholder="Describe leakage, wiring fault, or construction details..."
                  ></textarea>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 text-xs text-slate-400 space-y-1">
                  <div className="flex justify-between">
                    <span>Platform Service Charge (10% on release):</span>
                    <span>₹{Math.floor(price * 0.1)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-white pt-1.5 border-t border-slate-850">
                    <span>Total Deposit Amount:</span>
                    <span>₹{price}</span>
                  </div>
                </div>

                <button 
                  type="submit" disabled={bookingInProcess}
                  className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-slate-950 font-bold py-3 rounded-xl hover:from-orange-500 hover:to-amber-400 transition flex items-center justify-center gap-2 shadow-lg shadow-orange-500/15"
                >
                  <Search className="w-4 h-4" />
                  <span>Start Live Allocation Engine</span>
                </button>
              </form>
            </div>
          )}

          {/* AI Recommendation Engine */}
          <AIRecommendationsWidget token={token} category={category} showToast={showToast} />
        </div>

        {/* Bookings Feed & Live Chat */}
        <div className="space-y-6">
          {activeBooking && (
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-4 glass-card">
              <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-orange-500" />
                Live Job Chat
              </h4>
              <LiveChatWidget bookingId={activeBooking._id} currentUserId={user.id} />
            </div>
          )}

          <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card space-y-4">
            <h3 className="text-md font-bold text-white">Booking History</h3>

            {loadingBookings ? (
              <div className="text-center py-6 text-xs text-slate-400">Loading history...</div>
            ) : bookings.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500">No requests placed yet.</div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-96">
                {bookings.map(b => (
                  <div key={b._id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-850 text-xs space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-bold text-slate-200">{b.category}</span>
                        <p className="text-[10px] text-slate-500">{new Date(b.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        b.status === 'completed' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : b.status === 'cancelled'
                          ? 'bg-red-500/10 text-red-400'
                          : 'bg-orange-500/10 text-orange-400'
                      }`}>{b.status}</span>
                    </div>

                    <p className="text-slate-400 line-clamp-1">{b.description}</p>
                    <div className="flex justify-between items-center text-[10px] pt-1.5 border-t border-slate-900">
                      <span className="text-slate-500">Contractor: {b.supplierName || 'Searching...'}</span>
                      <span className="font-bold text-slate-300">₹{b.price}</span>
                    </div>

                    {/* Completion feedback review block */}
                    {b.status === 'completed' && !b.rating && (
                      <form onSubmit={(e) => handleSubmitReview(e, b._id)} className="space-y-2 pt-2 border-t border-slate-900">
                        <p className="font-semibold text-[10px] text-orange-400">Rate this supplier:</p>
                        <div className="flex gap-2 items-center">
                          <select 
                            value={reviewRating} onChange={e => setReviewRating(parseInt(e.target.value))}
                            className="bg-slate-900 border border-slate-800 text-[10px] rounded px-1.5 py-0.5 text-white"
                          >
                            <option value="5">⭐⭐⭐⭐⭐ (5)</option>
                            <option value="4">⭐⭐⭐⭐ (4)</option>
                            <option value="3">⭐⭐⭐ (3)</option>
                            <option value="2">⭐⭐ (2)</option>
                            <option value="1">⭐ (1)</option>
                          </select>
                          <input 
                            type="text" required value={reviewComment} onChange={e => setReviewComment(e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-800 text-[10px] rounded px-2 py-0.5 text-white"
                            placeholder="Leave comment..."
                          />
                          <button type="submit" className="bg-orange-500 text-slate-950 font-bold px-2 py-0.5 rounded text-[9px]">Submit</button>
                        </div>
                      </form>
                    )}

                    {b.rating && (
                      <div className="bg-slate-900/60 p-2 rounded border border-slate-900 text-[10px] text-slate-400 flex items-start gap-1">
                        <span className="text-amber-500">⭐ {b.rating}</span>
                        <span>"{b.review}"</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// AI Recommendations widget inside Resident Panel
function AIRecommendationsWidget({ token, category, showToast }) {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ai/recommendations?category=${category}&lat=12.9698&lng=77.7499`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRecs(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (category) {
      fetchRecommendations();
    }
  }, [category]);

  return (
    <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card space-y-4">
      <div className="flex justify-between items-center">
        <h4 className="text-md font-bold text-white flex items-center gap-1.5">
          <Award className="w-5 h-5 text-orange-500" />
          AI Supplier Recommendation Matcher
        </h4>
        <span className="text-[10px] text-slate-400 font-semibold tracking-wider bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full">Proximity & Feedback Optimised</span>
      </div>

      {loading ? (
        <div className="text-center py-4 text-xs text-slate-400">Processing scores...</div>
      ) : recs.length === 0 ? (
        <div className="text-center py-4 text-xs text-slate-500">No recommended online vendors for this category.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recs.map(rec => (
            <div key={rec.supplierId} className="p-4 bg-slate-950/60 border border-slate-850 rounded-xl space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-sm text-slate-200">{rec.name}</span>
                <span className="text-xs bg-orange-500/10 text-orange-400 font-semibold px-2 py-0.5 rounded-full">
                  AI Fit: {Math.round(rec.recommendationScore * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-400 pt-1">
                <div>
                  <span className="block text-slate-500">Rating:</span>
                  <span className="font-bold text-amber-400 flex items-center gap-0.5">
                    ⭐ {rec.rating}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500">Distance:</span>
                  <span className="font-semibold text-slate-300">{rec.distance} km</span>
                </div>
                <div>
                  <span className="block text-slate-500">Base Price:</span>
                  <span className="font-semibold text-emerald-400">₹{rec.basePrice}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 3. Supplier Dashboard
function SupplierDashboard({ token, user, updateWallet, showToast, invitations, removeInvitation }) {
  const { socket } = useSocket();
  const [supplierProfile, setSupplierProfile] = useState(null);
  const [onlineStatus, setOnlineStatus] = useState('online');
  const [activeJob, setActiveJob] = useState(null);
  const [jobsHistory, setJobsHistory] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [trackingTimer, setTrackingTimer] = useState(null);

  // Supplier telemetry coordinates simulation
  const [latitude, setLatitude] = useState(12.9725);
  const [longitude, setLongitude] = useState(77.7520);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/marketplace/suppliers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const prof = data.find(s => s.userId === user.id);
        if (prof) {
          setSupplierProfile(prof);
          setOnlineStatus(prof.availabilityStatus);
          setLatitude(prof.location.lat);
          setLongitude(prof.location.lng);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchJobs = async () => {
    setLoadingJobs(true);
    try {
      const res = await fetch('/api/bookings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setJobsHistory(data);
        const active = data.find(b => ['allocated', 'accepted', 'started'].includes(b.status));
        setActiveJob(active || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchJobs();
  }, [token]);

  // Handle live GPS Simulation loop when job is active
  useEffect(() => {
    if (activeJob && activeJob.status === 'started') {
      // Setup GPS tracking ticker, move supplier gradually closer to customer site (12.9698, 77.7499)
      const targetLat = 12.9698;
      const targetLng = 77.7499;

      const timer = setInterval(() => {
        setLatitude(currLat => {
          const latDiff = targetLat - currLat;
          const nextLat = currLat + (latDiff * 0.15); // step size
          
          setLongitude(currLng => {
            const lngDiff = targetLng - currLng;
            const nextLng = currLng + (lngDiff * 0.15);

            // Push updated coordinates over socket
            if (socket) {
              socket.emit('update_location', {
                supplierId: user.id,
                lat: parseFloat(nextLat.toFixed(6)),
                lng: parseFloat(nextLng.toFixed(6))
              });
            }
            return parseFloat(nextLng.toFixed(6));
          });

          return parseFloat(nextLat.toFixed(6));
        });
      }, 3000);

      setTrackingTimer(timer);

      return () => {
        clearInterval(timer);
      };
    } else {
      if (trackingTimer) {
        clearInterval(trackingTimer);
        setTrackingTimer(null);
      }
    }
  }, [activeJob]);

  // Accept Booking invitation callback
  const handleAcceptInvite = async (bookingId) => {
    if (socket) {
      // Emit accept signal to server
      socket.emit('respond_invitation', { bookingId, action: 'accept' });
      removeInvitation(bookingId);
      showToast('Offer Accepted', 'Assigned to work order successfully!', 'info');
      // Briefly delay fetching history
      setTimeout(() => {
        fetchJobs();
      }, 1000);
    }
  };

  const handleRejectInvite = (bookingId) => {
    removeInvitation(bookingId);
  };

  const handleUpdateOnline = async (status) => {
    try {
      const res = await fetch('/api/marketplace/supplier-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ availabilityStatus: status })
      });
      if (res.ok) {
        setOnlineStatus(status);
        showToast('Status Updated', `You are now ${status.toUpperCase()}`, 'info');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Start job trigger
  const handleStartJob = async (bookingId) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status: 'started' })
      });
      if (res.ok) {
        showToast('Job Started', 'Resident is tracking your vehicle path.', 'info');
        fetchJobs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Supplier Dashboard</h2>
          <p className="text-xs text-slate-400">Vendor: {user.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-400">Availability:</label>
          <select 
            value={onlineStatus} onChange={e => handleUpdateOnline(e.target.value)}
            className={`text-xs font-bold rounded-xl px-3 py-1.5 text-slate-950 outline-none ${
              onlineStatus === 'online' ? 'bg-emerald-400' : 'bg-slate-600'
            }`}
          >
            <option value="online">🟢 Online</option>
            <option value="offline">🔴 Offline</option>
          </select>
        </div>
      </div>

      {/* Invitations popup center */}
      {invitations.length > 0 && (
        <div className="bg-gradient-to-r from-orange-600/40 to-amber-600/40 border border-orange-500 rounded-2xl p-6 space-y-4 glow-active">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-orange-400 flex items-center gap-1.5 animate-pulse">
              <Bell className="w-4 h-4" />
              INCOMING EXCLUSIVE BOOKING INVITATION
            </span>
            <span className="text-[10px] text-white bg-black/60 px-2 py-0.5 rounded-full font-bold">15s Timer Active</span>
          </div>

          {invitations.map(invite => (
            <div key={invite.bookingId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/80 p-4 rounded-xl border border-orange-500/20">
              <div>
                <h4 className="text-md font-bold text-white capitalize">{invite.category} Job request</h4>
                <p className="text-xs text-slate-400">{invite.description}</p>
                <div className="flex gap-3 text-[10px] text-slate-500 mt-1">
                  <span>Distance: {invite.distance} km</span>
                  <span>Match Score: {Math.round(invite.priorityScore * 100)}%</span>
                </div>
              </div>
              <div className="flex gap-2 items-center">
                <span className="text-lg font-extrabold text-emerald-400 mr-2">₹{invite.price}</span>
                <button 
                  onClick={() => handleAcceptInvite(invite.bookingId)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition"
                >
                  Accept
                </button>
                <button 
                  onClick={() => handleRejectInvite(invite.bookingId)}
                  className="bg-slate-900 border border-slate-800 text-slate-300 font-bold px-3 py-2 rounded-xl text-xs hover:bg-slate-800 transition"
                >
                  Pass
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {activeJob ? (
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] uppercase font-bold text-orange-500">Current Assigned Dispatch</span>
                  <h3 className="text-lg font-bold text-white capitalize">{activeJob.category} Service</h3>
                  <p className="text-xs text-slate-400">Order ID: {activeJob._id}</p>
                </div>
                <div className="text-sm font-bold text-emerald-400 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-900">
                  ₹{activeJob.price}
                </div>
              </div>

              {/* Map visualizer */}
              <InteractiveMapSimulator 
                startLat={12.9698} 
                startLng={77.7499} 
                destLat={latitude} 
                destLng={longitude}
                activeSupplierName={user.name}
              />

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 text-xs space-y-1 text-slate-400">
                <p>Client Address: <span className="text-slate-200">Prestige Green Meadows, Flat C-402</span></p>
                <p>Status: <span className="text-orange-400 font-semibold uppercase">{activeJob.status}</span></p>
                <p>Secure Escrow Wallet: <span className={activeJob.paymentStatus === 'escrow' ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                  {activeJob.paymentStatus === 'escrow' ? 'Locked & Secured' : 'Pending Client Escrow Deposit'}
                </span></p>
              </div>

              <div className="flex gap-3">
                {activeJob.status === 'allocated' && (
                  <button 
                    disabled={activeJob.paymentStatus !== 'escrow'}
                    onClick={() => handleStartJob(activeJob._id)}
                    className={`flex-1 font-bold py-2.5 rounded-xl text-sm transition ${
                      activeJob.paymentStatus === 'escrow' 
                        ? 'bg-orange-500 hover:bg-orange-400 text-slate-950' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {activeJob.paymentStatus === 'escrow' ? 'Start Journey / Travel to Client' : 'Waiting for Escrow funding'}
                  </button>
                )}
                {activeJob.status === 'started' && (
                  <div className="bg-emerald-950/20 text-emerald-400 border border-emerald-500/30 p-3 rounded-xl text-xs font-semibold flex-1 text-center animate-pulse">
                    🚀 Dispatch journey active. GPS location updating automatically...
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-8 glass-card text-center space-y-3">
              <Truck className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-lg font-bold text-white">No Active Jobs</h3>
              <p className="text-sm text-slate-400 max-w-sm mx-auto">
                Set status to Online and wait for local booking invitations. The AI allocation engine targets your service radius automatically.
              </p>
            </div>
          )}

          {/* Quick supplier metrics */}
          {supplierProfile && (
            <div className="grid grid-cols-3 gap-4">
              <MetricCard title="Pro Rating" value={`⭐ ${supplierProfile.rating}`} detail="Last 30 days" />
              <MetricCard title="Response Time" value={`${supplierProfile.responseTime}m`} detail="Fast Tier" />
              <MetricCard title="Jobs Ratio" value={`${supplierProfile.completionRate}%`} detail="Completions" />
            </div>
          )}
        </div>

        {/* Messaging Box & Job Log list */}
        <div className="space-y-6">
          {activeJob && (
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-4 glass-card">
              <h4 className="text-sm font-bold text-white mb-2">Chat with Client</h4>
              <LiveChatWidget bookingId={activeJob._id} currentUserId={user.id} />
            </div>
          )}

          <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card space-y-4">
            <h3 className="text-md font-bold text-white font-sans">Recent Dispatch Logs</h3>
            {loadingJobs ? (
              <div className="text-center py-4 text-xs text-slate-400">Loading...</div>
            ) : jobsHistory.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-500">No job records yet.</div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {jobsHistory.map(job => (
                  <div key={job._id} className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl text-xs space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-200 capitalize">{job.category} Dispatch</span>
                      <span className="text-[10px] text-slate-500 font-semibold">{new Date(job.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-slate-400 text-[10px] line-clamp-1">{job.description}</p>
                    <div className="flex justify-between items-center text-[10px] pt-1.5 border-t border-slate-900">
                      <span className="text-slate-400">Earned: ₹{job.price * 0.9}</span>
                      <span className={`font-semibold capitalize ${
                        job.status === 'completed' ? 'text-emerald-400' : 'text-slate-500'
                      }`}>{job.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, detail }) {
  return (
    <div className="p-4 bg-[#0c1224] border border-slate-800 rounded-2xl text-center shadow-md">
      <span className="block text-[10px] uppercase text-slate-400 font-bold">{title}</span>
      <span className="block text-xl font-extrabold text-white mt-1">{value}</span>
      <span className="block text-[9px] text-slate-500 mt-0.5">{detail}</span>
    </div>
  );
}

// 4. Society Admin Dashboard
function SocietyAdminDashboard({ token, user, showToast }) {
  const [stats, setStats] = useState({ residents: 0, visitors: 0, complaints: 0 });
  const [loading, setLoading] = useState(false);

  // Broadcast notice form states
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    try {
      const resiRes = await fetch('/api/society-admin/residents', { headers: { 'Authorization': `Bearer ${token}` } });
      const compRes = await fetch('/api/society/complaints', { headers: { 'Authorization': `Bearer ${token}` } });
      const visRes = await fetch('/api/society/visitor-logs', { headers: { 'Authorization': `Bearer ${token}` } });
      
      if (resiRes.ok && compRes.ok && visRes.ok) {
        const residents = await resiRes.json();
        const complaints = await compRes.json();
        const visitors = await visRes.json();
        setStats({
          residents: residents.length,
          visitors: visitors.length,
          complaints: complaints.length
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  const handlePostNotice = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/society/notices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: noticeTitle,
          message: noticeMessage,
          societyId: 'mock_society_id_ meadows_prestige'
        })
      });
      if (res.ok) {
        showToast('Notice Broadcasted', 'All society residents notified.', 'notice');
        setNoticeTitle('');
        setNoticeMessage('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Society Admin Control Center</h2>
        <p className="text-xs text-slate-400">Society: Prestige Green Meadows</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <TelemetryCard icon={<Users className="text-blue-500" />} label="Residents Directory" value={stats.residents} detail="Total flats mapped" />
        <TelemetryCard icon={<FileText className="text-amber-500" />} label="Visitor Entry Logs" value={stats.visitors} detail="Logs since last week" />
        <TelemetryCard icon={<AlertTriangle className="text-red-500" />} label="Open Complaints" value={stats.complaints} detail="Resolutions in-progress" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notice Board Broadcaster */}
        <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-1.5">
            <Bell className="w-5 h-5 text-orange-500" />
            Publish Society Notice
          </h3>
          <form onSubmit={handlePostNotice} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Notice Headline</label>
              <input 
                type="text" required value={noticeTitle} onChange={e => setNoticeTitle(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-orange-500"
                placeholder="Water shutdown, Maintenance dues etc."
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Notice Body Message</label>
              <textarea 
                rows="4" required value={noticeMessage} onChange={e => setNoticeMessage(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-orange-500"
                placeholder="Detail the emergency notice instructions for the residents..."
              ></textarea>
            </div>

            <button 
              type="submit"
              className="w-full bg-gradient-to-r from-orange-600 to-orange-500 text-slate-950 font-bold py-2.5 rounded-xl hover:from-orange-500 hover:to-amber-400 transition text-sm flex items-center justify-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span>Broadcast Notice circular</span>
            </button>
          </form>
        </div>

        <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-6 glass-card flex flex-col justify-center text-center space-y-4">
          <Shield className="w-12 h-12 text-orange-500 mx-auto" />
          <h3 className="text-md font-bold text-white">Society Rules & Standards</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            Ensure all resident flat records match official ownership documents. Verify supplier background documents in detail before allocating vendor permissions.
          </p>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 text-left text-[11px] text-slate-400 max-w-sm mx-auto">
            💡 <span className="font-bold text-slate-200">Admin tip:</span> Approved residents are immediately permitted to top-up wallets and order raw hardware materials directly.
          </div>
        </div>
      </div>
    </div>
  );
}

function TelemetryCard({ icon, label, value, detail }) {
  return (
    <div className="p-6 bg-[#0c1224] border border-slate-800 rounded-2xl glass-card flex items-center justify-between shadow-lg">
      <div className="space-y-1">
        <span className="text-xs text-slate-400 font-semibold">{label}</span>
        <span className="block text-3xl font-extrabold text-white">{value}</span>
        <span className="block text-[10px] text-slate-500 font-medium">{detail}</span>
      </div>
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 shadow-md">
        {React.cloneElement(icon, { className: 'w-6 h-6' })}
      </div>
    </div>
  );
}

// 5. Super Admin Dashboard
function SuperAdminDashboard({ token, user, showToast }) {
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchTelemetry = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTelemetry(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTelemetry();
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Platform Super Admin Telemetry</h2>
        <p className="text-xs text-slate-400">Operational analytics controls</p>
      </div>

      {telemetry && (
        <>
          {/* Dashboard Telemetry widgets */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatsPanel label="Active Sockets" value={telemetry.activeSuppliersCount || 24} subtitle="Online supplier tracks" />
            <StatsPanel label="Total Orders" value={telemetry.totalBookings || 235} subtitle="Bookings dispatched" />
            <StatsPanel label="Satisfaction" value={`${telemetry.averageRating}/5.0`} subtitle="Client reviews average" />
            <StatsPanel label="Transaction Escrows" value="₹1,24,000" subtitle="Locked wallets" />
          </div>

          {/* AI Demand and Revenue Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-4 sm:p-6 glass-card">
              <h3 className="text-md font-bold text-white mb-4">Revenue Growth Trend (₹)</h3>
              <div className="h-64 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={telemetry.revenueTrends}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                    <Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-4 sm:p-6 glass-card">
              <h3 className="text-md font-bold text-white mb-4">Service Requests Allocation Ratios</h3>
              <div className="h-64 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={telemetry.serviceTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="status" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                    <Bar dataKey="count" fill="#10b981" radius={[8, 8, 0, 0]}>
                      {telemetry.serviceTrends.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={idx === 0 ? '#10b981' : idx === 1 ? '#f97316' : idx === 2 ? '#3b82f6' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatsPanel({ label, value, subtitle }) {
  return (
    <div className="p-5 bg-[#0c1224] border border-slate-800 rounded-2xl glass-card shadow-md">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">{label}</span>
      <span className="text-2xl font-extrabold text-white mt-1 block">{value}</span>
      <span className="text-[10px] text-slate-500 mt-0.5 block">{subtitle}</span>
    </div>
  );
}

// ==========================================
// ADDITIONAL VIEWS IMPL
// ==========================================

// A. Materials Marketplace view for Residents
function MarketplaceView({ token, user, updateWallet, showToast }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  
  // Checkout Modal states
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [qty, setQty] = useState(5);
  const [deliveryAddr, setDeliveryAddr] = useState('Flat C-402, Prestige Meadows, Bangalore');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let url = '/api/marketplace/products';
      if (filterCategory) url += `?category=${filterCategory}`;
      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [filterCategory]);

  const handleCheckoutOpen = (prod) => {
    setSelectedProduct(prod);
    setQty(5);
    setIsCheckoutOpen(true);
  };

  const handleConfirmPurchase = async () => {
    if (!selectedProduct) return;
    const totalCost = selectedProduct.price * qty;
    if (user.walletBalance < totalCost) {
      showToast('Insufficient Wallet', 'Please top up your wallet balance first.', 'alert');
      return;
    }

    try {
      const res = await fetch('/api/marketplace/quotations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          supplierId: selectedProduct.supplierId,
          productId: selectedProduct._id,
          quantity: qty,
          deliveryAddress: deliveryAddr
        })
      });

      if (res.ok) {
        showToast('Purchase Placed!', 'Escrow transaction securing contract...', 'payment');
        
        // Auto deposit payment to escrow for simplicity
        const data = await res.json();
        const bookingId = data.booking.id || data.booking._id;
        
        await fetch('/api/payments/escrow-deposit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ bookingId })
        });

        // Refresh user profile wallet balance
        const me = await fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${token}` } });
        if (me.ok) {
          const u = await me.json();
          updateWallet(u.walletBalance);
        }

        setIsCheckoutOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Materials & Supply Marketplace</h2>
          <p className="text-xs text-slate-400">Procure raw structural items directly from approved builders</p>
        </div>
        <div className="flex items-center gap-2">
          <select 
            value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            className="text-xs bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="Cement">Cement Bags</option>
            <option value="Steel">Steel Rebars</option>
            <option value="Bricks">Clay Bricks</option>
            <option value="Paint">Wall Paints</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Syncing marketplace stock...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 text-slate-500">No materials cataloged in this category.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {products.map(prod => (
            <div key={prod._id} className="bg-[#0c1224] border border-slate-800 rounded-2xl overflow-hidden glass-card flex flex-col hover:border-slate-700 transition">
              <div className="h-40 overflow-hidden relative bg-slate-950">
                <img src={prod.imageUrl || 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&q=80'} className="w-full h-full object-cover" alt={prod.name} />
                <span className="absolute top-2 left-2 text-[9px] bg-black/60 px-2 py-0.5 rounded-full border border-slate-800 text-slate-300 font-bold uppercase">{prod.category}</span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1">
                  <h4 className="font-bold text-white text-md line-clamp-1">{prod.name}</h4>
                  <p className="text-slate-400 text-xs line-clamp-2">{prod.description}</p>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-900">
                  <div>
                    <span className="block text-[9px] text-slate-500 font-bold">PRICE PER {prod.unit.toUpperCase()}</span>
                    <span className="text-md font-extrabold text-orange-500">₹{prod.price}</span>
                  </div>
                  <button 
                    onClick={() => handleCheckoutOpen(prod)}
                    className="bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs transition"
                  >
                    Order Stock
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && selectedProduct && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white pb-3 border-b border-slate-850 flex items-center gap-1.5">
              Confirm Bulk Purchase
            </h3>
            <div className="py-4 space-y-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Material Name:</span>
                <span className="font-bold text-white">{selectedProduct.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Price per unit:</span>
                <span className="font-semibold text-slate-200">₹{selectedProduct.price} / {selectedProduct.unit}</span>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-slate-400">Order Quantity ({selectedProduct.unit}):</label>
                <input 
                  type="number" min="1" value={qty} onChange={e => setQty(parseInt(e.target.value))}
                  className="px-3 py-1.5 rounded bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-slate-400">Delivery Location address:</label>
                <textarea 
                  rows="2" value={deliveryAddr} onChange={e => setDeliveryAddr(e.target.value)}
                  className="px-3 py-1.5 rounded bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="bg-slate-950 p-3 rounded-lg flex justify-between font-bold text-white pt-2.5 border-t border-slate-800">
                <span className="text-slate-400 font-normal">Escrow Total:</span>
                <span className="text-orange-500">₹{(selectedProduct.price * qty).toLocaleString()}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={handleConfirmPurchase}
                className="flex-1 bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition"
              >
                Secure Purchase
              </button>
              <button 
                onClick={() => setIsCheckoutOpen(false)}
                className="px-3 py-2.5 bg-slate-950 border border-slate-800 text-slate-400 rounded-xl hover:bg-slate-800 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// B. Project Management timeline tracker
function ProjectsView({ token, user, showToast }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  
  // New Project Form
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [budget, setBudget] = useState(45000);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/projects', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [token]);

  const handleAddProject = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          description: desc,
          budget,
          status: 'planning',
          workforceCount: 4
        })
      });
      if (res.ok) {
        showToast('Project Created', 'Renovation checklist loaded.', 'info');
        setName('');
        setDesc('');
        setIsAdding(false);
        fetchProjects();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateStatus = async (projectId, currStatus) => {
    const statuses = ['planning', 'in_progress', 'material_procurement', 'construction', 'inspection', 'completed'];
    const nextIdx = (statuses.indexOf(currStatus) + 1) % statuses.length;
    const nextStatus = statuses[nextIdx];

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        showToast('Status Updated', `Project stage advanced to: ${nextStatus.toUpperCase()}`, 'info');
        fetchProjects();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Construction & Renovation Projects</h2>
          <p className="text-xs text-slate-400">Track raw timelines, budget pools, and completion pipelines</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddProject} className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl max-w-md space-y-3 glass-card">
          <h4 className="font-bold text-white text-sm">Add Project Folder</h4>
          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Project Title</label>
            <input 
              type="text" required value={name} onChange={e => setName(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              placeholder="e.g. Master Bedroom Painting"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Budget Allocation (₹)</label>
            <input 
              type="number" value={budget} onChange={e => setBudget(parseInt(e.target.value))}
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 uppercase font-bold mb-1">Description / Notes</label>
            <textarea 
              rows="2" value={desc} onChange={e => setDesc(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
            />
          </div>
          <button type="submit" className="w-full bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold py-2 rounded-lg text-xs transition">Create Folder</button>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading pipelines...</div>
      ) : projects.length === 0 ? (
        <div className="bg-[#0c1224] border border-slate-800 rounded-2xl p-12 text-center text-slate-500">
          No home projects configured. Tap 'New Project' to organize a task checklist.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map(proj => (
            <div key={proj._id} className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card space-y-4 hover:border-slate-700 transition">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-white text-md">{proj.name}</h4>
                  <p className="text-slate-400 text-xs mt-1">{proj.description}</p>
                </div>
                <button 
                  onClick={() => handleUpdateStatus(proj._id, proj.status)}
                  className="bg-slate-950 border border-slate-850 px-3 py-1.5 rounded-xl text-[10px] text-orange-400 font-bold uppercase hover:bg-slate-900 transition flex items-center gap-1"
                >
                  ⚙️ Advance Stage
                </button>
              </div>

              {/* Progress pipelines */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                  <span>Current Pipeline: {proj.status.replace('_', ' ')}</span>
                  <span>Goal: Completed</span>
                </div>
                <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden flex">
                  <div className={`h-full ${
                    proj.status === 'completed' ? 'w-full bg-emerald-500' : 'w-1/2 bg-orange-500'
                  }`}></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 pt-2 border-t border-slate-900">
                <div>
                  <span className="text-slate-500">BUDGET POOL</span>
                  <span className="block font-bold text-white text-sm">₹{proj.budget.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-500">WORKFORCE ASSIGNED</span>
                  <span className="block font-semibold text-slate-200 mt-1">{proj.workforceCount} mechanics</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// C. Resident Society view (notices circulars, visitor requests, complaints logs)
function ResidentSocietyView({ token, user, showToast }) {
  const [notices, setNotices] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [compTitle, setCompTitle] = useState('');
  const [compDesc, setCompDesc] = useState('');
  const [activeTab, setActiveTab] = useState('notices');

  const fetchSocietyFeed = async () => {
    try {
      const notRes = await fetch('/api/society/notices', { headers: { 'Authorization': `Bearer ${token}` } });
      const compRes = await fetch('/api/society/complaints', { headers: { 'Authorization': `Bearer ${token}` } });
      if (notRes.ok) setNotices(await notRes.json());
      if (compRes.ok) setComplaints(await compRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSocietyFeed();
  }, [token]);

  const handleRegisterComplaint = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/society/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: compTitle, description: compDesc })
      });
      if (res.ok) {
        showToast('Complaint Raised', 'Society manager will assign vendor shortly.', 'info');
        setCompTitle('');
        setCompDesc('');
        fetchSocietyFeed();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Prestige Green Meadows</h2>
        <p className="text-xs text-slate-400">Society Resident Portal & Hub</p>
      </div>

      <div className="flex border-b border-slate-800 gap-4">
        <button 
          onClick={() => setActiveTab('notices')}
          className={`pb-2.5 text-xs uppercase font-bold tracking-wider ${
            activeTab === 'notices' ? 'border-b-2 border-orange-500 text-orange-500' : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Notices Circulars
        </button>
        <button 
          onClick={() => setActiveTab('complaints')}
          className={`pb-2.5 text-xs uppercase font-bold tracking-wider ${
            activeTab === 'complaints' ? 'border-b-2 border-orange-500 text-orange-500' : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Complaints Desk
        </button>
      </div>

      {activeTab === 'notices' && (
        <div className="space-y-4">
          {notices.length === 0 ? (
            <div className="bg-[#0c1224] border border-slate-800 p-8 rounded-2xl text-center text-slate-500">
              Notice board is empty. No notices broadcasted yet.
            </div>
          ) : (
            notices.map(notice => (
              <div key={notice._id} className="bg-[#0c1224] border border-slate-800 p-5 rounded-2xl glass-card space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold uppercase">📢 {notice.type || 'SOCIETY NOTICE'}</span>
                  <span className="text-[10px] text-slate-500">{new Date(notice.createdAt).toLocaleString()}</span>
                </div>
                <h4 className="font-bold text-white text-md">{notice.title}</h4>
                <p className="text-slate-400 text-xs leading-relaxed">{notice.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-md font-bold text-white">Active Grievances</h3>
            {complaints.length === 0 ? (
              <div className="bg-[#0c1224] border border-slate-800 p-8 rounded-2xl text-slate-500 text-center">
                No active complaints registered.
              </div>
            ) : (
              complaints.map(comp => (
                <div key={comp._id} className="p-4 bg-[#0c1224] border border-slate-850 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-200">{comp.title}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                      comp.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'
                    }`}>{comp.status}</span>
                  </div>
                  <p className="text-slate-400">{comp.description}</p>
                  <p className="text-[9px] text-slate-500 pt-1.5 border-t border-slate-900">Raised on: {new Date(comp.createdAt).toLocaleDateString()}</p>
                </div>
              ))
            )}
          </div>

          <div className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card h-fit">
            <h3 className="font-bold text-white text-sm mb-4">Raise Complaint Ticket</h3>
            <form onSubmit={handleRegisterComplaint} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Issue Topic</label>
                <input 
                  type="text" required value={compTitle} onChange={e => setCompTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white"
                  placeholder="e.g. Lift maintenance, Corridor bulb broken"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Grievance Description</label>
                <textarea 
                  rows="3" required value={compDesc} onChange={e => setCompDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white"
                  placeholder="Describe location and severity..."
                />
              </div>
              <button type="submit" className="w-full bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold py-2 rounded-lg transition">Submit Complaint</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// D. Wallet topups and escrows details (Residents)
function WalletView({ token, user, updateWallet, showToast }) {
  const [txHistory, setTxHistory] = useState([]);
  const [topupAmount, setTopupAmount] = useState(2500);
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);

  const fetchTransactions = async () => {
    try {
      const res = await fetch('/api/payments/transactions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setTxHistory(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [token]);

  const handleTopupSuccess = async () => {
    try {
      const res = await fetch('/api/payments/topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ amount: topupAmount, paymentMethodId: 'tok_visa_card_simulated' })
      });
      if (res.ok) {
        const data = await res.json();
        showToast('Topup Successful', `₹${topupAmount} added to wallet via Razorpay secure gateway.`, 'payment');
        updateWallet(data.walletBalance);
        fetchTransactions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Wallet & Escrow Vaults</h2>
          <p className="text-xs text-slate-400">Add secure funds and view invoice logs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-tr from-[#0f1c3f] to-[#0c1224] border border-blue-500/20 p-6 rounded-2xl glass-card col-span-1 flex flex-col justify-between space-y-4">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Wallet Balance</span>
            <span className="text-4xl font-extrabold text-white block mt-2">₹{user.walletBalance.toLocaleString()}</span>
            <span className="text-[10px] text-slate-500 font-semibold block mt-1">Ready for materials / contractors</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[10px] uppercase text-slate-400 font-bold mb-1">Top-Up Amount (₹)</label>
              <input 
                type="number" value={topupAmount} onChange={e => setTopupAmount(parseInt(e.target.value))}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <button 
              onClick={() => setIsGatewayOpen(true)}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              Recharge with Razorpay
            </button>
          </div>
        </div>

        <div className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card col-span-2 space-y-4">
          <h3 className="text-md font-bold text-white">Transaction Logs & GST Invoices</h3>

          {txHistory.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">No transactions recorded yet.</div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {txHistory.map(tx => (
                <div key={tx._id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-850 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-200 capitalize">{tx.transactionType.replace('_', ' ')}</span>
                    <p className="text-[10px] text-slate-500">{new Date(tx.createdAt).toLocaleString()}</p>
                    {tx.gstInvoiceNumber && <span className="text-[8px] bg-slate-900 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase mt-1 inline-block">Invoice: {tx.gstInvoiceNumber}</span>}
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-bold ${
                      tx.transactionType === 'credit' ? 'text-emerald-400' : 'text-red-400'
                    }`}>
                      {tx.transactionType === 'credit' ? '+' : '-'} ₹{tx.amount}
                    </span>
                    <span className="block text-[8px] text-slate-500 capitalize">{tx.paymentMethod}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <RazorpayPaymentGateway 
        isOpen={isGatewayOpen} 
        amount={topupAmount} 
        onClose={() => setIsGatewayOpen(false)} 
        onSuccess={handleTopupSuccess} 
      />
    </div>
  );
}

// E. Catalog Manager View for Suppliers
function SupplierCatalogView({ token, user, showToast }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  
  // New Product States
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Cement');
  const [desc, setDesc] = useState('');
  const [price, setPrice] = useState(400);
  const [stock, setStock] = useState(100);
  const [unit, setUnit] = useState('bag');

  const fetchMyCatalog = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/marketplace/products?supplierId=${user.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setProducts(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyCatalog();
  }, [token]);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/marketplace/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name, category, description: desc, price, stockQuantity: stock, unit,
          imageUrl: category === 'Cement' 
            ? 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&q=80'
            : 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=400&q=80'
        })
      });
      if (res.ok) {
        showToast('Catalog Updated', 'Product added successfully!', 'success');
        setName('');
        setDesc('');
        setIsAdding(false);
        fetchMyCatalog();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">My Product Catalog</h2>
          <p className="text-xs text-slate-400">List materials, raw concrete, or parts for bulk quotes</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Catalog Item</span>
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddProduct} className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl max-w-md space-y-3 glass-card text-xs">
          <h4 className="font-bold text-white text-sm">Add Catalog Materials</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Item Title</label>
              <input 
                type="text" required value={name} onChange={e => setName(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white"
                placeholder="Ultratech bag"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Category</label>
              <select 
                value={category} onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                <option value="Cement">Cement</option>
                <option value="Steel">Steel</option>
                <option value="Bricks">Bricks</option>
                <option value="Hardware">Hardware</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-slate-400 mb-1">Price (₹)</label>
              <input type="number" value={price} onChange={e => setPrice(parseInt(e.target.value))} className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Stock</label>
              <input type="number" value={stock} onChange={e => setStock(parseInt(e.target.value))} className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Unit</label>
              <input type="text" value={unit} onChange={e => setUnit(e.target.value)} className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white" placeholder="bag/pcs/ton" />
            </div>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Description</label>
            <textarea rows="2" value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white" />
          </div>
          <button type="submit" className="w-full bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold py-2 rounded-lg transition">Catalog Material</button>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading catalog...</div>
      ) : products.length === 0 ? (
        <div className="bg-[#0c1224] border border-slate-800 p-12 text-center text-slate-500">
          No items added to your catalog. Click "Catalog Item" to upload.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {products.map(prod => (
            <div key={prod._id} className="bg-[#0c1224] border border-slate-800 rounded-2xl overflow-hidden glass-card">
              <div className="h-32 bg-slate-950 overflow-hidden">
                <img src={prod.imageUrl || 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&q=80'} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <h4 className="font-bold text-white text-sm">{prod.name}</h4>
                  <p className="text-slate-400 text-xs mt-1">{prod.description}</p>
                </div>
                <div className="grid grid-cols-2 text-[10px] text-slate-400 pt-2 border-t border-slate-900">
                  <div>
                    <span>STOCK QTY</span>
                    <span className="block font-bold text-slate-200 mt-0.5">{prod.stockQuantity} {prod.unit}s</span>
                  </div>
                  <div>
                    <span>PRICE</span>
                    <span className="block font-bold text-orange-500 mt-0.5">₹{prod.price}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// F. Supplier Earnings & forecasting analytics
function SupplierEarningsView({ token, user, showToast }) {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await fetch('/api/ai/analytics', { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) setAnalytics(await res.json());
      } catch (e) {
        console.error(e);
      }
    };
    fetchAnalytics();
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Earnings Telemetry</h2>
        <p className="text-xs text-slate-400">Track earnings growth and upcoming material demand forecasts</p>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card">
            <h3 className="text-sm font-bold text-white mb-4">Contract Payments Growth Curve</h3>
            <div className="h-64 sm:h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.revenueTrends}>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="rgba(16,185,129,0.1)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card space-y-4">
            <h3 className="text-sm font-bold text-white">AI Demand Prediction Panel</h3>
            <p className="text-xs text-slate-400 leading-relaxed">AI analyzes neighborhood bookings to forecast regional material demand surges.</p>

            <div className="space-y-3">
              <DemandRow item="Cement Bags" current="120" forecast="148" trend="+23%" />
              <DemandRow item="Red Bricks" current="8000" forecast="9500" trend="+18%" />
              <DemandRow item="Plumbing Pipes" current="45" forecast="62" trend="+37%" />
            </div>

            <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl text-[10px] text-slate-500">
              💡 <span className="font-semibold text-slate-300">Procurement tip:</span> Regional concrete demand is expected to spike during morning slots. Restock inventory proactively.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DemandRow({ item, current, forecast, trend }) {
  return (
    <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-850 flex justify-between items-center text-xs">
      <div>
        <span className="font-bold text-slate-200 block">{item}</span>
        <span className="text-[10px] text-slate-500 mt-0.5 inline-block">Active: {current} / Predict: {forecast}</span>
      </div>
      <span className="text-xs font-bold text-emerald-400">{trend}</span>
    </div>
  );
}

// G. Society approvals view for Society Admins
function SocietyApprovalsView({ token, user, showToast }) {
  const [residents, setResidents] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchResidents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/society-admin/residents', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setResidents(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResidents();
  }, [token]);

  const handleApprove = async (residentId) => {
    try {
      const res = await fetch(`/api/society-admin/approve-resident/${residentId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        showToast('Approved', 'Resident profile registered.', 'success');
        fetchResidents();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Resident Flat Registry</h2>
        <p className="text-xs text-slate-400">Validate registrations and approve flat linkage links</p>
      </div>

      {loading ? (
        <div className="text-center py-6 text-slate-400">Loading catalog...</div>
      ) : residents.length === 0 ? (
        <div className="bg-[#0c1224] border border-slate-800 p-12 text-center text-slate-500 rounded-2xl">
          No flat registry associations pending approvals.
        </div>
      ) : (
        <div className="bg-[#0c1224] border border-slate-800 rounded-2xl overflow-hidden glass-card">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-900 border-b border-slate-800 text-slate-300 font-bold uppercase">
                <tr>
                  <th className="p-4">Resident Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Flat Number</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {residents.map(resi => (
                  <tr key={resi.residentId} className="hover:bg-slate-900/40 transition">
                    <td className="p-4 font-bold text-white">{resi.name}</td>
                    <td className="p-4 text-slate-400">{resi.email}</td>
                    <td className="p-4 font-semibold text-slate-300">{resi.flatNumber} ({resi.ownershipStatus})</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        resi.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>{resi.status}</span>
                    </td>
                    <td className="p-4 text-right">
                      {resi.status === 'pending' && (
                        <button 
                          onClick={() => handleApprove(resi.residentId)}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-[10px] transition animate-pulse"
                        >
                          Approve Link
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// H. Visitor Logs & complaints manager for Society Admins
function SocietyLogsView({ token, user, showToast }) {
  const [logs, setLogs] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('visitors');

  const fetchLogsFeed = async () => {
    setLoading(true);
    try {
      const logRes = await fetch('/api/society/visitor-logs', { headers: { 'Authorization': `Bearer ${token}` } });
      const compRes = await fetch('/api/society/complaints', { headers: { 'Authorization': `Bearer ${token}` } });
      if (logRes.ok) setLogs(await logRes.json());
      if (compRes.ok) setComplaints(await compRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogsFeed();
  }, [token]);

  const handleUpdateComplaintStatus = async (compId, status) => {
    try {
      const res = await fetch(`/api/society/complaints/${compId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        showToast('Complaint Status Saved', `Complaint resolved to: ${status.toUpperCase()}`, 'success');
        fetchLogsFeed();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Visitor Logs & Complaints Escalation</h2>
          <p className="text-xs text-slate-400">Track entry gates and resolve resident maintenance tickets</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveTab('visitors')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'visitors' ? 'bg-orange-500 text-slate-950' : 'bg-slate-900 text-slate-400'
            }`}
          >
            Visitor Logs
          </button>
          <button 
            onClick={() => setActiveTab('complaints')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'complaints' ? 'bg-orange-500 text-slate-950' : 'bg-slate-900 text-slate-400'
            }`}
          >
            Complaint Tickets
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-6 text-slate-400">Syncing logs...</div>
      ) : activeTab === 'visitors' ? (
        <div className="bg-[#0c1224] border border-slate-800 rounded-2xl overflow-hidden glass-card">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-900 border-b border-slate-800 text-slate-300 font-bold uppercase">
                <tr>
                  <th className="p-4">Visitor</th>
                  <th className="p-4">Purpose</th>
                  <th className="p-4">Flat No</th>
                  <th className="p-4">Entry Timestamp</th>
                  <th className="p-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {logs.map(log => (
                  <tr key={log._id} className="hover:bg-slate-900/40 transition">
                    <td className="p-4 font-bold text-white">{log.visitorName}</td>
                    <td className="p-4 text-slate-400">{log.purpose}</td>
                    <td className="p-4 font-semibold text-slate-300">{log.flatNumber}</td>
                    <td className="p-4 text-slate-500">{new Date(log.entryTime).toLocaleString()}</td>
                    <td className="p-4 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        log.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>{log.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {complaints.map(comp => (
            <div key={comp._id} className="bg-[#0c1224] border border-slate-800 p-5 rounded-2xl glass-card space-y-4 hover:border-slate-700 transition">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-white text-md">{comp.title}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Raised on: {new Date(comp.createdAt).toLocaleString()}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                  comp.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-orange-500/10 text-orange-400'
                }`}>{comp.status}</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">{comp.description}</p>
              
              <div className="flex gap-2 pt-3 border-t border-slate-900">
                <button 
                  onClick={() => handleUpdateComplaintStatus(comp._id, 'in_progress')}
                  className="bg-slate-950 border border-slate-850 hover:bg-slate-900 text-orange-400 text-[10px] font-bold px-3 py-1.5 rounded-lg transition"
                >
                  Mark In-Progress
                </button>
                <button 
                  onClick={() => handleUpdateComplaintStatus(comp._id, 'resolved')}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold px-3 py-1.5 rounded-lg transition"
                >
                  Resolve Issue
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// I. Vendor approval center for Super Admins
function AdminApprovalsView({ token, user, showToast }) {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const users = await res.json();
        // Filter users that are suppliers and pending (or all suppliers for status tracking)
        const suppliers = users.filter(u => u.role === 'supplier');
        setVendors(suppliers);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, [token]);

  const handleApproveVendor = async (vendorId) => {
    try {
      const res = await fetch(`/api/admin/approve-user/${vendorId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        showToast('Supplier Approved', 'Vendor profile active in marketplace.', 'success');
        fetchVendors();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Vendor Approval Board</h2>
        <p className="text-xs text-slate-400">Validate documents and activate raw concrete / contractor profiles</p>
      </div>

      {loading ? (
        <div className="text-center py-6 text-slate-400 font-medium">Syncing supplier directories...</div>
      ) : vendors.length === 0 ? (
        <div className="bg-[#0c1224] border border-slate-800 p-12 text-center text-slate-500 rounded-2xl">
          No supplier registrations recorded.
        </div>
      ) : (
        <div className="bg-[#0c1224] border border-slate-800 rounded-2xl overflow-hidden glass-card">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-900 border-b border-slate-800 text-slate-300 font-bold uppercase">
                <tr>
                  <th className="p-4">Vendor Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Platform Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {vendors.map(ven => (
                  <tr key={ven._id} className="hover:bg-slate-900/40 transition">
                    <td className="p-4 font-bold text-white">{ven.name}</td>
                    <td className="p-4 text-slate-400">{ven.email}</td>
                    <td className="p-4 font-semibold text-slate-300">{ven.phoneNumber || 'N/A'}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        ven.isApproved ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>{ven.isApproved ? 'Approved' : 'Pending'}</span>
                    </td>
                    <td className="p-4 text-right">
                      {!ven.isApproved && (
                        <button 
                          onClick={() => handleApproveVendor(ven._id)}
                          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-[10px] transition animate-pulse"
                        >
                          Approve Profile
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// J. Platform telemetry view for Super Admins
function AdminTelemetryView({ token, user, showToast }) {
  const [telemetry, setTelemetry] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/ai/forecast', { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) setTelemetry(await res.json());
      } catch (e) {
        console.error(e);
      }
    };
    fetchStats();
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white">AI Platform Telemetry & Demands</h2>
        <p className="text-xs text-slate-400">Demand forecasts and peak hours distribution</p>
      </div>

      {telemetry && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card">
            <h3 className="text-md font-bold text-white mb-4">Peak Scheduling Slots Frequency</h3>
            <div className="h-64 sm:h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={telemetry.peakHours}>
                  <XAxis dataKey="timeSlot" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="frequency" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#0c1224] border border-slate-800 p-6 rounded-2xl glass-card space-y-4">
            <h3 className="text-md font-bold text-white">Regional Materials Forecast</h3>
            <div className="space-y-3">
              {telemetry.materialDemand.map(item => (
                <div key={item.material} className="p-4 bg-slate-950/60 rounded-xl border border-slate-850 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-200 block">{item.material} supplies</span>
                    <span className="text-[10px] text-slate-400 mt-1 block">Current Demand: {item.currentDemand} calls | Forecast: {item.forecastedDemand} units</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded">Confidence: {item.confidenceRate}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
