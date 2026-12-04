import { NavLink } from "react-router-dom";
import { HardHat, LogOut, X } from "lucide-react";
import useAuth from "../hooks/useAuth";
import { navigation } from "../utils/navigation";

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();

  const allowedItems = navigation.filter((item) =>
    item.roles.includes(user?.role)
  );

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-screen w-64
        bg-slate-900 text-white z-50 flex flex-col
        transition-transform duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      >
        {/* Logo */}

        <div className="flex items-center justify-between px-6 py-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <HardHat
              size={32}
              className="text-amber-400"
            />

            <h1 className="text-2xl font-bold">
              BuildWise
            </h1>
          </div>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}

        <nav className="flex-1 overflow-y-auto px-3 py-5">

          <p className="text-xs uppercase text-slate-400 px-3 mb-4 tracking-wider">
            Workspace
          </p>

          <div className="space-y-1">
            {allowedItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3
                    rounded-lg text-sm transition-colors
                    ${
                      isActive
                        ? "bg-slate-700 text-amber-400"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`
                  }
                >
                  <Icon size={20} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </div>

        </nav>

        {/* Logout */}

        <div className="p-4 border-t border-slate-700">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-slate-300 hover:bg-red-600 hover:text-white cursor-pointer transition"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}