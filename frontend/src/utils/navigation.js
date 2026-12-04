import {
  LayoutDashboard,
  Building2,
  Users,
  CalendarCheck,
  Wallet,
  HardHat,
  FileText,
  ClipboardList,
  ListChecks,
  Receipt,
  ChartNoAxesCombined,
  ShieldCheck,
} from "lucide-react";

import { ROLES } from "./roles";

const {
  ADMIN,
  PROJECT_MANAGER,
  SITE_ENGINEER,
  LABOUR_MANAGER,
  CONTRACTOR,
} = ROLES;

export const navigation = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    roles: Object.values(ROLES),
  },
  {
    name: "Projects",
    path: "/projects",
    icon: Building2,
    roles: Object.values(ROLES),
  },
  {
    name: "Labourers",
    path: "/labourers",
    icon: Users,
    roles: [
      ADMIN,
      PROJECT_MANAGER,
      SITE_ENGINEER,
      LABOUR_MANAGER,
    ],
  },
  {
    name: "Attendance",
    path: "/attendance",
    icon: CalendarCheck,
    roles: [
      ADMIN,
      PROJECT_MANAGER,
      SITE_ENGINEER,
      LABOUR_MANAGER,
    ],
  },
  {
    name: "Payments",
    path: "/payments",
    icon: Wallet,
    roles: [ADMIN, PROJECT_MANAGER, LABOUR_MANAGER],
  },
  {
    name: "Contractors",
    path: "/contractors",
    icon: HardHat,
    roles: [ADMIN, PROJECT_MANAGER],
  },
  {
    name: "Tenders",
    path: "/tenders",
    icon: FileText,
    roles: [
      ADMIN,
      PROJECT_MANAGER,
      SITE_ENGINEER,
      CONTRACTOR,
    ],
  },
  {
    name: "Tender Applications",
    path: "/tender-applications",
    icon: ClipboardList,
    roles: [ADMIN, PROJECT_MANAGER],
  },
  {
    name: "Contracts",
    path: "/contracts",
    icon: ClipboardList,
    roles: [ADMIN, PROJECT_MANAGER],
  },
  {
    name: "BOQ",
    path: "/boq",
    icon: ListChecks,
    roles: [ADMIN, PROJECT_MANAGER, SITE_ENGINEER],
  },
  {
    name: "Expenses",
    path: "/expenses",
    icon: Receipt,
    roles: [ADMIN, PROJECT_MANAGER, SITE_ENGINEER],
  },
  {
    name: "Reports",
    path: "/reports",
    icon: ChartNoAxesCombined,
    roles: [ADMIN, PROJECT_MANAGER],
  },
  {
    name: "User Management",
    path: "/users",
    icon: ShieldCheck,
    roles: [ADMIN],
  },
];