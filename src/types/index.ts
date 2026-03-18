import type {
  User,
  Submission,
  Comment,
  Reaction,
  Tag,
  ReactionType,
} from "@prisma/client";

// ─── Submission with Author & Tags ───
export type SubmissionWithAuthor = Submission & {
  author: Pick<User, "id" | "username" | "name" | "avatarUrl" | "reputation">;
  tags: Tag[];
  _count?: {
    comments: number;
    reactions: number;
  };
};

// ─── Comment with Author & Replies ───
export type CommentWithAuthor = Comment & {
  author: Pick<User, "id" | "username" | "name" | "avatarUrl">;
  replies?: CommentWithAuthor[];
  reactions: Reaction[];
};

// ─── User Profile ───
export type UserProfile = Pick<
  User,
  "id" | "username" | "name" | "email" | "avatarUrl" | "bio" | "reputation" | "createdAt"
> & {
  badge: string;
  _count: {
    submissions: number;
    comments: number;
  };
};

// ─── Reaction Count ───
export type ReactionCount = {
  type: ReactionType;
  count: number;
  hasReacted: boolean;
};
