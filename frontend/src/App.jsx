import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Contractors from "./pages/Contractors";
import Tenders from "./pages/Tenders";
import TenderApplications from "./pages/TenderApplications";
import BOQ from "./pages/BOQ";
import Expenses from "./pages/Expenses";
import Users from "./pages/Users";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Unauthorized from "./pages/Unauthorized";
import Dashboard from "./pages/Dashboard";

import Projects from "./pages/Projects";
import Labourers from "./pages/Labourers";
import Attendance from "./pages/Attendance";
import Payments from "./pages/Payments";
import Contracts from "./pages/Contracts";

import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";

import DashboardLayout from "./layouts/DashboardLayout";
import { navigation } from "./utils/navigation";
import Reports from "./pages/Reports";


const modulePages = {
  "/projects": Projects,
  "/labourers": Labourers,
  "/attendance": Attendance,
  "/payments": Payments,
  "/contracts": Contracts,
  "/contractors": Contractors,
  "/tenders": Tenders,
  "/tender-applications": TenderApplications,
  "/boq": BOQ,
  "/expenses": Expenses,
  "/users": Users,
  "/reports": Reports,
};

function ModulePlaceholder({ name }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">

      <h1 className="text-2xl font-bold text-slate-900">
        {name}
      </h1>

      <p className="text-slate-500 mt-3">
        This module is under development.
      </p>

    </div>
  );
}

function App() {
  return (
    <Routes>

      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      {/* Public Routes */}

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Protected Routes */}

      <Route element={<ProtectedRoute />}>

        <Route
          path="/unauthorized"
          element={<Unauthorized />}
        />

        <Route element={<DashboardLayout />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {navigation
            .filter((item) => item.path !== "/dashboard")
            .map((item) => {
              const Page = modulePages[item.path];

              return (
                <Route
                  key={item.path}
                  element={
                    <ProtectedRoute
                      allowedRoles={item.roles}
                    />
                  }
                >

                  <Route
                    path={item.path}
                    element={
                      Page ? (
                        <Page />
                      ) : (
                        <ModulePlaceholder name={item.name} />
                      )
                    }
                  />

                </Route>
              );
            })}

        </Route>

      </Route>

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />

    </Routes>
  );
}

export default App;