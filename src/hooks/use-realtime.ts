"use client";

import { useEffect } from "react";
import { useRealtimeContext } from "@/components/realtime-provider";

type RealtimeCallbacks = {
  onCommentNew?: (data: any) => void;
  onCommentResolved?: (data: any) => void;
  onCommentDeleted?: (data: any) => void;
  onReactionUpdate?: (data: any) => void;
  onAiReady?: (data: any) => void;
};

export function useRealtime(submissionId: string, callbacks: RealtimeCallbacks) {
  const { pusher } = useRealtimeContext();

  useEffect(() => {
    if (!pusher || !submissionId) return;

    const channelName = `private-submission-${submissionId}`;
    const channel = pusher.subscribe(channelName);

    if (callbacks.onCommentNew) channel.bind("comment:new", callbacks.onCommentNew);
    if (callbacks.onCommentResolved) channel.bind("comment:resolved", callbacks.onCommentResolved);
    if (callbacks.onCommentDeleted) channel.bind("comment:deleted", callbacks.onCommentDeleted);
    if (callbacks.onReactionUpdate) channel.bind("reaction:update", callbacks.onReactionUpdate);
    if (callbacks.onAiReady) channel.bind("ai:ready", callbacks.onAiReady);

    return () => {
      if (callbacks.onCommentNew) channel.unbind("comment:new", callbacks.onCommentNew);
      if (callbacks.onCommentResolved) channel.unbind("comment:resolved", callbacks.onCommentResolved);
      if (callbacks.onCommentDeleted) channel.unbind("comment:deleted", callbacks.onCommentDeleted);
      if (callbacks.onReactionUpdate) channel.unbind("reaction:update", callbacks.onReactionUpdate);
      if (callbacks.onAiReady) channel.unbind("ai:ready", callbacks.onAiReady);
      
      pusher.unsubscribe(channelName);
    };
  }, [pusher, submissionId, callbacks]);
}
