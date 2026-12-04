import { Menu, CircleUserRound } from "lucide-react";
import useAuth from "../hooks/useAuth";

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between">

      <div className="flex items-center gap-4">

        <button
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="lg:hidden text-slate-700 cursor-pointer"
        >
          <Menu size={26} />
        </button>

        <div>
          <h2 className="font-semibold text-slate-900">
            BuildWise Workspace
          </h2>

          <p className="hidden sm:block text-xs text-slate-500">
            Construction Management System
          </p>
        </div>

      </div>

      <div className="flex items-center gap-3">

        <CircleUserRound
          size={38}
          className="text-slate-500"
        />

        <div className="hidden sm:block">
          <p className="font-semibold text-sm text-slate-900">
            {user?.full_name}
          </p>

          <p className="text-xs text-slate-500">
            {user?.role}
          </p>
        </div>

      </div>
    </header>
  );
}