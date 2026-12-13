"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { useAuth } from "@/context/auth-context";
import { createSocket, type OrbitSocket } from "@/services/socket.service";

interface SocketContextValue {
  socket: OrbitSocket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps) {
  const { user } = useAuth();

  const [socket, setSocket] = useState<OrbitSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      setSocket(null);
      setIsConnected(false);
      return;
    }

    const socketInstance = createSocket();

    const handleConnect = () => {
      setIsConnected(true);
      console.log("Connected to Orbit Socket.IO server.");
    };

    const handleDisconnect = (reason: string) => {
      setIsConnected(false);
      console.log("Disconnected from Socket.IO server:", reason);
    };

    const handleConnectError = (error: Error) => {
      setIsConnected(false);
      console.error("Socket connection error:", error.message);
    };

    socketInstance.on("connect", handleConnect);
    socketInstance.on("disconnect", handleDisconnect);
    socketInstance.on("connect_error", handleConnectError);

    setSocket(socketInstance);

    socketInstance.connect();

    return () => {
      socketInstance.off("connect", handleConnect);
      socketInstance.off("disconnect", handleDisconnect);
      socketInstance.off("connect_error", handleConnectError);

      socketInstance.disconnect();

      setSocket(null);
      setIsConnected(false);
    };
  }, [user?.id]);

  const value = useMemo(
    () => ({
      socket,
      isConnected,
    }),
    [socket, isConnected],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }

  return context;
}
