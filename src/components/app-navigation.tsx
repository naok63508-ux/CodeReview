"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, PlusCircle, Trophy, User as UserIcon, LogOut, Folder } from "lucide-react";
import { signOut } from "next-auth/react";
import { UserAvatar } from "@/components/user-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export function AppNavigation({ user }: { user: { name?: string | null; email?: string | null; image?: string | null; id?: string; username?: string } }) {
  const pathname = usePathname();

  const navLinks = [
    { name: "Feed", href: "/", icon: List },
    { name: "Projetos", href: "/projects", icon: Folder },
    { name: "Submeter", href: "/submit", icon: PlusCircle },
    { name: "Leaderboard", href: "/leaderboard", icon: Trophy },
    { name: "Perfil", href: `/profile/${(user as any).username || "me"}`, icon: UserIcon },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-60 min-h-screen sticky top-0 border-r bg-card p-4 gap-6">
        <div className="px-2 py-1">
          <span className="font-mono font-bold text-lg tracking-tight">
            Code<span className="text-accent">flow</span>
          </span>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <Icon className="w-4 h-4" />
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 pt-4 border-t">
          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start h-auto p-2 hover:bg-secondary">
                <div className="flex items-center gap-3 text-left w-full">
                  <UserAvatar url={user.image} name={user.name} className="w-8 h-8" />
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut()} className="text-destructive focus:text-destructive">
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t bg-card pb-[env(safe-area-inset-bottom)] pt-2 h-16">
        {navLinks.map((link) => {
          const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
          const Icon = link.icon;
          return (
            <Link
              key={link.name}
              href={link.href}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-lg min-w-[56px]",
                isActive ? "text-accent" : "text-muted-foreground"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{link.name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
