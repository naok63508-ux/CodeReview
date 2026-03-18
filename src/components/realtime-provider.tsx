"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import PusherClient from "pusher-js";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type RealtimeContextType = {
  pusher: PusherClient | null;
};

const RealtimeContext = createContext<RealtimeContextType>({ pusher: null });

export const useRealtimeContext = () => useContext(RealtimeContext);

export function RealtimeProvider({ children, userId }: { children: React.ReactNode; userId?: string }) {
  const [pusher, setPusher] = useState<PusherClient | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Only initialize once on mount
    const p = new PusherClient(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      authEndpoint: "/api/pusher/auth",
    });

    setPusher(p);

    if (userId) {
      const channelName = `private-user-${userId}`;
      const channel = p.subscribe(channelName);
      
      channel.bind("project:invite", (data: { projectId: string; projectName: string; ownerUsername: string }) => {
        toast(`Você foi convidado para o projeto ${data.projectName}`, {
          description: `Por ${data.ownerUsername}`,
          action: {
            label: "Ver",
            onClick: () => router.push(`/projects/${data.projectId}`),
          },
        });
      });
    }

    return () => {
      if (userId) {
        p.unsubscribe(`private-user-${userId}`);
      }
      p.disconnect();
    };
  }, [userId, router]);

  return (
    <RealtimeContext.Provider value={{ pusher }}>
      {children}
    </RealtimeContext.Provider>
  );
}
