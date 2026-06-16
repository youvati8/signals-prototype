import {
  Briefcase,
  Building,
  Shield,
  Store,
  Truck,
  GraduationCap,
  Wrench,
  Leaf,
  Circle,
} from "lucide-react";
import type { DotIcon as DotIconType } from "@/lib/mapData";

const iconMap: Record<string, React.ElementType> = {
  bank: Building,
  government: Building,
  compliance: Shield,
  market: Store,
  logistics: Truck,
  training: GraduationCap,
  handicraft: Wrench,
  agro: Leaf,
  default: Circle,
  briefcase: Briefcase,
};

interface Props {
  icon: DotIconType;
  size?: number;
}

const DotIconComponent = ({ icon, size = 20 }: Props) => {
  const Icon = iconMap[icon] || iconMap.default || Briefcase;
  return <Icon size={size} strokeWidth={2.2} />;
};

export default DotIconComponent;
