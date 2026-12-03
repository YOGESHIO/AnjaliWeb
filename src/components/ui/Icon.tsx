import {
  BookOpen,
  Briefcase,
  Building2,
  Crown,
  GraduationCap,
  Mic,
  School,
  Sparkles,
  UserRound,
  Users,
  MessageSquare,
  Target,
  type LucideIcon,
} from "lucide-react";

export const COURSE_ICONS: Record<string, LucideIcon> = {
  BookOpen,
  Briefcase,
  Building2,
  Crown,
  GraduationCap,
  Mic,
  School,
  Sparkles,
  UserRound,
  Users,
  MessageSquare,
  Target,
};

export function CourseIcon({ name, className }: { name: string; className?: string }) {
  const Icon = COURSE_ICONS[name] ?? BookOpen;
  return <Icon className={className} aria-hidden />;
}
