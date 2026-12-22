import {
  Archive, Bell, BookOpen, Briefcase, Building2, Calendar, Camera, Clock, Code, Coffee, Contact,
  Dumbbell, FileText, Flag, Folder, Globe, GraduationCap, Hash, Heart, House, Inbox, Layers,
  LayoutGrid, Lightbulb, Map, MessageSquare, Monitor, Music, Palette, Pin, Plane, Rocket,
  ShoppingBag, Sparkles, Star, Tag, Target, Users, Wallet, Zap, Workflow, Waypoints, GitBranch, CreditCard, Database, Mail, ShieldCheck, Server, Webhook,
  type LucideIcon,
} from "lucide-react";

// Las secciones guardan el nombre del icono, no el componente.
export const ICONS: Record<string, LucideIcon> = {
  House, LayoutGrid, Calendar, Folder, Inbox, Rocket, Users, Briefcase, Building2, Contact,
  MessageSquare, Tag, FileText, BookOpen, Lightbulb, Target, Star, Heart, Sparkles, Zap, Flag,
  Archive, Layers, Pin, Clock, Bell, Hash, Globe, Map, Code, Monitor, Palette, Camera, Music,
  Coffee, Wallet, ShoppingBag, GraduationCap, Dumbbell, Plane, Workflow, Waypoints, GitBranch, CreditCard,
  Database, Mail, ShieldCheck, Server, Webhook,
};

export const ICON_NAMES = Object.keys(ICONS);

export const QUICK_ICONS = ["House", "LayoutGrid", "Calendar", "Folder", "Inbox", "Rocket", "Users", "Briefcase", "Workflow"];

export function getIcon(name: string): LucideIcon {
  // hasOwn evita que "constructor" o "__proto__" devuelvan miembros de Object.prototype.
  return typeof name === "string" && Object.hasOwn(ICONS, name) ? ICONS[name] : FileText;
}
