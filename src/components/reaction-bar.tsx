"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ThumbsDown, Heart, Flame, Eye } from "lucide-react";
import type { ReactionCount } from "@/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ReactNode> = {
  THUMBS_UP: <ThumbsUp className="w-4 h-4" />,
  THUMBS_DOWN: <ThumbsDown className="w-4 h-4" />,
  HEART: <Heart className="w-4 h-4" />,
  FIRE: <Flame className="w-4 h-4" />,
  EYES: <Eye className="w-4 h-4" />,
};

type ReactionBarProps = {
  reactions: ReactionCount[];
  submissionId?: string;
  commentId?: string;
  className?: string;
};

export function ReactionBar({ reactions, submissionId, commentId, className }: ReactionBarProps) {
  const [localReactions, setLocalReactions] = useState(
    ["THUMBS_UP", "THUMBS_DOWN", "HEART", "FIRE", "EYES"].map((type) => {
      const existing = reactions.find((r) => r.type === type);
      return {
        type,
        count: existing?.count || 0,
        hasReacted: existing?.hasReacted || false,
      };
    })
  );

  const toggleReaction = async (type: string) => {
    // Optimistic UI update
    setLocalReactions((prev) =>
      prev.map((r) => {
        if (r.type === type) {
          return {
            ...r,
            count: r.hasReacted ? r.count - 1 : r.count + 1,
            hasReacted: !r.hasReacted,
          };
        }
        return r;
      })
    );

    try {
      const res = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, submissionId, commentId }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        // Rollback state if it fails silently
        setLocalReactions((prev) =>
          prev.map((r) => {
            if (r.type === type) {
              return {
                ...r,
                count: r.hasReacted ? r.count - 1 : r.count + 1,
                hasReacted: !r.hasReacted,
              };
            }
            return r;
          })
        );
        return;
      }

      // Sync state with server response to be sure
      setLocalReactions((prev) =>
        prev.map((r) =>
          r.type === type
            ? { ...r, count: data.data.count, hasReacted: data.data.reacted }
            : r
        )
      );
    } catch {
      // Ignore errors for brevity, could notify user
    }
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {localReactions.map((r) => (
        <Button
          key={r.type}
          variant={r.hasReacted ? "default" : "outline"}
          size="sm"
          className="rounded-full flex items-center gap-1.5 px-3"
          onClick={() => toggleReaction(r.type)}
          aria-label={`React with ${r.type}`}
        >
          {ICONS[r.type]}
          <span className="text-xs">{r.count > 0 ? r.count : ""}</span>
        </Button>
      ))}
    </div>
  );
}
