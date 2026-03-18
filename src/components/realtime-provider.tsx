"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import PusherClient from "pusher-js";

type RealtimeContextType = {
  pusher: PusherClient | null;
};

const RealtimeContext = createContext<RealtimeContextType>({ pusher: null });

export const useRealtimeContext = () => useContext(RealtimeContext);

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const [pusher, setPusher] = useState<PusherClient | null>(null);

  useEffect(() => {
    // Only initialize once on mount
    const p = new PusherClient(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      authEndpoint: "/api/pusher/auth",
    });

    setPusher(p);

    return () => {
      p.disconnect();
    };
  }, []);

  return (
    <RealtimeContext.Provider value={{ pusher }}>
      {children}
    </RealtimeContext.Provider>
  );
}
