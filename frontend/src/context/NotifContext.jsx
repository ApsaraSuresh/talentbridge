// frontend/src/context/NotifContext.jsx
import { createContext, useContext, useState } from 'react';

const NotifContext = createContext(null);

export function NotifProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifs, setNotifs] = useState([]);
  const [toast, setToast] = useState({ show: false, icon: '', text: '' });

  const showToast = (icon, text) => {
    setToast({ show: true, icon, text });
    setTimeout(() => setToast({ show: false, icon: '', text: '' }), 3500);
  };

  return (
    <NotifContext.Provider value={{ unreadCount, setUnreadCount, notifs, setNotifs, showToast }}>
      {children}
      {/* Global toast */}
      <div className={`notification ${toast.show ? 'show' : ''}`}>
        <span className="notif-icon">{toast.icon}</span>
        <span>{toast.text}</span>
      </div>
    </NotifContext.Provider>
  );
}

export const useNotif = () => useContext(NotifContext);