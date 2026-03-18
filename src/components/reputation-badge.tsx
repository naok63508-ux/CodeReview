import { Badge } from "@/components/ui/badge";
import { getBadge } from "@/lib/reputation";

type RankBadgeProps = {
  reputation: number;
};

// Novato (cinza), Revisor (azul), Especialista (roxo), Mentor (dourado)
export function ReputationBadge({ reputation }: RankBadgeProps) {
  const label = getBadge(reputation);
  let colorClass = "bg-gray-500 hover:bg-gray-600 text-white";

  if (label === "Mentor") {
    colorClass = "bg-yellow-500 hover:bg-yellow-600 text-white";
  } else if (label === "Especialista") {
    colorClass = "bg-purple-500 hover:bg-purple-600 text-white";
  } else if (label === "Revisor") {
    colorClass = "bg-blue-500 hover:bg-blue-600 text-white";
  }

  return <Badge className={colorClass}>{label}</Badge>;
}
