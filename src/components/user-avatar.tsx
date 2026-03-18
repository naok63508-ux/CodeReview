import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type UserAvatarProps = {
  url?: string | null;
  name?: string | null;
  username?: string | null;
  className?: string;
};

export function UserAvatar({ url, name, username, className }: UserAvatarProps) {
  const fallback = (name || username || "?").substring(0, 2).toUpperCase();
  return (
    <Avatar className={className}>
      <AvatarImage src={url || undefined} alt={name || username || "User avatar"} />
      <AvatarFallback>{fallback}</AvatarFallback>
    </Avatar>
  );
}
