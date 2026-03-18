"use client";

import { useEffect } from "react";
import { useRealtimeContext } from "@/components/realtime-provider";

type RealtimeCallbacks = {
  onCommentNew?: (data: any) => void;
  onCommentResolved?: (data: any) => void;
  onCommentDeleted?: (data: any) => void;
  onReactionUpdate?: (data: any) => void;
  onAiReady?: (data: any) => void;
  onVersionNew?: (data: any) => void;
};

export function useRealtime(
  options: { submissionId?: string; projectId?: string },
  callbacks: RealtimeCallbacks
) {
  const { pusher } = useRealtimeContext();

  useEffect(() => {
    if (!pusher) return;

    // Listen to Submission channel
    if (options.submissionId) {
      const channelName = `private-submission-${options.submissionId}`;
      const channel = pusher.subscribe(channelName);

      if (callbacks.onCommentNew) channel.bind("comment:new", callbacks.onCommentNew);
      if (callbacks.onCommentResolved) channel.bind("comment:resolved", callbacks.onCommentResolved);
      if (callbacks.onCommentDeleted) channel.bind("comment:deleted", callbacks.onCommentDeleted);
      if (callbacks.onReactionUpdate) channel.bind("reaction:update", callbacks.onReactionUpdate);
      if (callbacks.onAiReady) channel.bind("ai:ready", callbacks.onAiReady);
    }

    // Listen to Project channel
    if (options.projectId) {
      const channelName = `private-project-${options.projectId}`;
      const channel = pusher.subscribe(channelName);

      if (callbacks.onVersionNew) channel.bind("version:new", callbacks.onVersionNew);
      if (callbacks.onAiReady) channel.bind("ai:ready", callbacks.onAiReady);
    }

    return () => {
      if (options.submissionId) {
        const channelName = `private-submission-${options.submissionId}`;
        const channel = pusher.channel(channelName);
        if (channel) {
          if (callbacks.onCommentNew) channel.unbind("comment:new", callbacks.onCommentNew);
          if (callbacks.onCommentResolved) channel.unbind("comment:resolved", callbacks.onCommentResolved);
          if (callbacks.onCommentDeleted) channel.unbind("comment:deleted", callbacks.onCommentDeleted);
          if (callbacks.onReactionUpdate) channel.unbind("reaction:update", callbacks.onReactionUpdate);
          if (callbacks.onAiReady) channel.unbind("ai:ready", callbacks.onAiReady);
          pusher.unsubscribe(channelName);
        }
      }

      if (options.projectId) {
        const channelName = `private-project-${options.projectId}`;
        const channel = pusher.channel(channelName);
        if (channel) {
          if (callbacks.onVersionNew) channel.unbind("version:new", callbacks.onVersionNew);
          if (callbacks.onAiReady) channel.unbind("ai:ready", callbacks.onAiReady);
          pusher.unsubscribe(channelName);
        }
      }
    };
  }, [pusher, options.submissionId, options.projectId, callbacks]);
}
