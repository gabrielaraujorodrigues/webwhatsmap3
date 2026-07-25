import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { User } from '@workspace/api-client-react';

interface AppContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  socket: Socket | null;
  onlineUsers: User[];
  setOnlineUsers: React.Dispatch<React.SetStateAction<User[]>>;
  presenceMap: Record<number, number | null>; // userId -> roomId
  setPresenceMap: React.Dispatch<React.SetStateAction<Record<number, number | null>>>;
  connectSocket: (userId: number) => void;
  disconnectSocket: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [presenceMap, setPresenceMap] = useState<Record<number, number | null>>({});

  const connectSocket = (userId: number) => {
    if (socket) return; // Already connected
    
    // Connect to the socket server
    const newSocket = io({
      path: '/api/socket.io',
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      console.log('Connected to socket server');
      newSocket.emit('identify', { userId });
    });

    newSocket.on('presence-update', (data: any) => {
      // Assuming data contains presence info or online users
      // We can update onlineUsers and presenceMap
      // Let's assume data is { users: User[], presence: { [userId]: roomId } }
      if (data.users) {
        setOnlineUsers(data.users);
      }
      if (data.presence) {
        setPresenceMap(data.presence);
      }
    });

    setSocket(newSocket);
  };

  const disconnectSocket = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
  };

  // Rehydrate user from localStorage if needed (mock auth)
  useEffect(() => {
    const stored = localStorage.getItem('webwhatsmap-user');
    if (stored) {
      try {
        const user = JSON.parse(stored);
        setCurrentUser(user);
        connectSocket(user.id);
      } catch (e) {
        // invalid
      }
    }
    
    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  // Save current user to localStorage when changed
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('webwhatsmap-user', JSON.stringify(currentUser));
      connectSocket(currentUser.id);
    } else {
      localStorage.removeItem('webwhatsmap-user');
      disconnectSocket();
    }
  }, [currentUser]);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        socket,
        onlineUsers,
        setOnlineUsers,
        presenceMap,
        setPresenceMap,
        connectSocket,
        disconnectSocket,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
