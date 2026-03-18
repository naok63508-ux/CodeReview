import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true, username: true },
        });

        if (dbUser) {
          session.user.id = dbUser.id;
          (session.user as unknown as Record<string, unknown>).username = dbUser.username;
        }
      }
      return session;
    },
    async signIn({ user, profile }) {
      if (profile) {
        const githubProfile = profile as unknown as { id: number; login: string; avatar_url: string; bio?: string };

        await prisma.user.upsert({
          where: { email: user.email! },
          update: {
            avatarUrl: githubProfile.avatar_url,
            name: user.name,
          },
          create: {
            githubId: githubProfile.id,
            username: githubProfile.login,
            name: user.name,
            email: user.email!,
            avatarUrl: githubProfile.avatar_url,
            bio: githubProfile.bio ?? null,
          },
        });
      }
      return true;
    },
  },
  pages: {
    signIn: "/login",
  },
});
