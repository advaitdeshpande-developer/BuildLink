import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [invitations, setInvitations] = useState([]);

  // Toast builder helper
  const showToast = (title, message, type = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, title, message, type }]);
    
    // Auto-remove toast after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    // Connect to server (proxied automatically via Vite config)
    const newSocket = io({
      transports: ['websocket'],
      autoConnect: true
    });

    newSocket.on('connect', () => {
      console.log('Real-time Socket connected successfully.');
      newSocket.emit('register', { userId: user.id });
    });

    // Real-time notification receiver
    newSocket.on('notification', (data) => {
      showToast(data.title, data.message, data.type);
    });

    // Supplier Invitation receiver
    newSocket.on('booking_invitation', (invite) => {
      setInvitations(prev => {
        // Prevent duplicate invitations
        if (prev.some(i => i.bookingId === invite.bookingId)) return prev;
        showToast('New Job Offer!', `You received a job offer for ${invite.category} worth ₹${invite.price}`, 'info');
        return [...prev, invite];
      });
    });

    newSocket.on('invitation_expired', ({ bookingId }) => {
      setInvitations(prev => prev.filter(i => i.bookingId !== bookingId));
      showToast('Offer Expired', 'Job offer was accepted by another supplier or expired.', 'warning');
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const removeInvitation = (bookingId) => {
    setInvitations(prev => prev.filter(i => i.bookingId !== bookingId));
  };

  return (
    <SocketContext.Provider value={{ socket, toasts, invitations, showToast, removeInvitation }}>
      {children}
      
      {/* Real-time floating Notification Toast Portal */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`p-4 rounded-xl shadow-lg border text-sm transition-all duration-300 transform translate-x-0 ${
              toast.type === 'alert' 
                ? 'bg-red-950/80 border-red-500 text-red-200' 
                : toast.type === 'payment'
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                : toast.type === 'notice'
                ? 'bg-amber-950/80 border-amber-500 text-amber-200'
                : 'bg-slate-900/90 border-slate-700 text-slate-200'
            } backdrop-blur-md`}
          >
            <div className="flex justify-between items-start">
              <h4 className="font-bold flex items-center gap-1.5">
                {toast.type === 'alert' && '⚠️'}
                {toast.type === 'payment' && '💸'}
                {toast.type === 'notice' && '📢'}
                {toast.type === 'info' && '🔔'}
                {toast.title}
              </h4>
              <button 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                className="text-xs opacity-60 hover:opacity-100 px-1 ml-2"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs opacity-90">{toast.message}</p>
          </div>
        ))}
      </div>
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
