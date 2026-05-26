import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { AuthContext } from '../context/AuthContext';

const Dashboard = () => {
  const { user, token } = useContext(AuthContext);
  const [subscriptions, setSubscriptions] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    sourceUrl: '',
    callbackUrl: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subsRes, eventsRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL}/webhooks`),
          axios.get(`${import.meta.env.VITE_API_URL}/events`)
        ]);
        setSubscriptions(subsRes.data);
        setEvents(eventsRes.data);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Setup Socket.io
  useEffect(() => {
    if (!user) return;

    // Use a robust URL format for socket.io connection that works in dev mode
    const socketUrl = import.meta.env.VITE_API_URL.replace('/api', '');
    const socket = io(socketUrl);

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
      socket.emit('join', user.id);
    });

    socket.on('webhookEvent', (newEvent) => {
      console.log('Received new event:', newEvent);
      // Update events list
      setEvents((prev) => {
        // Check if event already exists (for updates vs new)
        const exists = prev.find(e => e.id === newEvent.id);
        if (exists) {
          return prev.map(e => e.id === newEvent.id ? { ...e, ...newEvent } : e);
        }
        return [newEvent, ...prev];
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/webhooks/subscribe`, formData);
      setSubscriptions([...subscriptions, res.data]);
      setSuccess('Successfully subscribed to webhook!');
      setFormData({ sourceUrl: '', callbackUrl: '' });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to subscribe');
      setTimeout(() => setError(''), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this subscription?')) return;
    
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/webhooks/${id}`);
      setSubscriptions(subscriptions.map(s => s.id === id ? { ...s, isActive: false } : s));
    } catch (err) {
      alert('Failed to cancel subscription');
    }
  };

  const getStatusBadge = (status) => {
    const classes = {
      PENDING: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      SUCCESS: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50',
      FAILED: 'bg-red-500/20 text-red-400 border-red-500/50'
    };
    
    return (
      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${classes[status] || classes.PENDING}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div></div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-4">
      {/* Sidebar: Form & Subscriptions */}
      <div className="lg:col-span-1 space-y-8">
        
        {/* Subscribe Form */}
        <div className="bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-700">
          <h2 className="text-xl font-bold mb-4 text-white flex items-center">
            <svg className="w-5 h-5 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
            New Subscription
          </h2>
          
          {error && <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-3 py-2 rounded mb-4 text-sm">{error}</div>}
          {success && <div className="bg-emerald-500/10 border border-emerald-500/50 text-emerald-400 px-3 py-2 rounded mb-4 text-sm">{success}</div>}
          
          <form onSubmit={handleSubscribe} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Source URL</label>
              <input
                type="url"
                required
                value={formData.sourceUrl}
                onChange={e => setFormData({...formData, sourceUrl: e.target.value})}
                placeholder="https://example.com"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">The URL providing events</p>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Callback URL</label>
              <input
                type="url"
                required
                value={formData.callbackUrl}
                onChange={e => setFormData({...formData, callbackUrl: e.target.value})}
                placeholder="https://your-api.com/webhook"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">Where to send the webhook</p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={`w-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium py-2 rounded-lg transition-colors ${submitting ? 'opacity-50' : ''}`}
            >
              {submitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>

        {/* Subscriptions List */}
        <div className="bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-700">
          <h2 className="text-xl font-bold mb-4 text-white flex items-center">
            <svg className="w-5 h-5 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
            My Subscriptions
          </h2>
          
          <div className="space-y-3">
            {subscriptions.length === 0 ? (
              <p className="text-gray-500 text-sm">No active subscriptions</p>
            ) : (
              subscriptions.map(sub => (
                <div key={sub.id} className="bg-gray-900 border border-gray-700 rounded-xl p-3 relative overflow-hidden group">
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${sub.isActive ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                  <div className="pl-2">
                    <div className="flex justify-between items-start">
                      <p className="text-sm font-medium text-white truncate pr-6" title={sub.sourceUrl}>
                        {sub.sourceUrl}
                      </p>
                      {sub.isActive && (
                        <button 
                          onClick={() => handleCancel(sub.id)}
                          className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity absolute right-2 top-2"
                          title="Cancel subscription"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1 truncate" title={sub.callbackUrl}>
                      → {sub.callbackUrl}
                    </p>
                    <div className="mt-2 text-xs">
                      <span className={sub.isActive ? 'text-emerald-400' : 'text-red-400'}>
                        {sub.isActive ? 'Active' : 'Cancelled'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Content: Events List */}
      <div className="lg:col-span-2">
        <div className="bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-700 h-full flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <svg className="w-5 h-5 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              Event Log (Realtime)
            </h2>
            <div className="flex items-center space-x-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-xs text-gray-400">Live</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[700px] custom-scrollbar">
            {events.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-gray-500">
                <svg className="w-12 h-12 mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg>
                <p>Waiting for incoming events...</p>
              </div>
            ) : (
              events.map((event) => (
                <div key={event.id} className="bg-gray-900 border border-gray-700 rounded-xl p-4 transition-all hover:border-gray-600">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-3">
                      <span className="bg-indigo-500/20 text-indigo-400 px-2.5 py-1 rounded-md text-xs font-mono font-bold tracking-wider">
                        {event.eventType.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(event.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3">
                      {event.attempts > 0 && (
                        <span className="text-xs text-gray-500">
                          Attempt {event.attempts}/3
                        </span>
                      )}
                      {getStatusBadge(event.status)}
                    </div>
                  </div>
                  
                  <div className="bg-black/40 rounded-lg p-3 overflow-x-auto border border-gray-800">
                    <pre className="text-xs text-gray-300 font-mono">
                      {JSON.stringify(event.payload, null, 2)}
                    </pre>
                  </div>
                  
                  <div className="mt-3 flex justify-between items-center text-xs text-gray-500 border-t border-gray-800 pt-3">
                    <span>Sub ID: {event.subscriptionId}</span>
                    <span className="truncate max-w-[250px]" title={event.WebhookSubscription?.callbackUrl || 'Unknown'}>
                      Target: {event.WebhookSubscription?.callbackUrl || 'Unknown'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
