import { describe, it, expect, vi, beforeEach } from "vitest";
import { 
  awardSubmissionCreated, 
  awardSubmissionResolved, 
  awardCommentReceived, 
  awardCommentResolved, 
  awardReactionOnComment 
} from "@/lib/reputation";

// Hoist mock setup
vi.mock("@/lib/prisma", () => {
  const mockUpdate = vi.fn();
  const mockTxClient = {
    user: { update: mockUpdate }
  };
  return {
    prisma: {
      user: { update: mockUpdate },
      $transaction: vi.fn(async (cb) => cb(mockTxClient)),
    }
  };
});

import { prisma } from "@/lib/prisma";

describe("Reputation System (award functions)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("awardSubmissionCreated increments by 10", async () => {
    await awardSubmissionCreated("user-1");
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { reputation: { increment: 10 } }
    });
  });

  it("awardSubmissionResolved increments by 25", async () => {
    await awardSubmissionResolved("user-1");
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { reputation: { increment: 25 } }
    });
  });

  it("awardCommentReceived increments by 5", async () => {
    await awardCommentReceived("user-1");
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { reputation: { increment: 5 } }
    });
  });

  it("awardCommentResolved increments by 15", async () => {
    await awardCommentResolved("user-1");
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { reputation: { increment: 15 } }
    });
  });

  it("awardReactionOnComment increments by 2", async () => {
    await awardReactionOnComment("user-1");
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { reputation: { increment: 2 } }
    });
  });
});
