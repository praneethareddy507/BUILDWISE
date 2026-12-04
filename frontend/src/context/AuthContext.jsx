import {
  createContext,
  useState,
  useEffect,
} from "react";

import {
  login as loginAPI,
  logout as logoutAPI,
  getCurrentUser,
} from "../services/authService";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Handle expired authentication

  useEffect(() => {
    const handleExpiredSession = () => {
      logoutAPI();
      setUser(null);
    };

    window.addEventListener(
      "auth:expired",
      handleExpiredSession
    );

    return () => {
      window.removeEventListener(
        "auth:expired",
        handleExpiredSession
      );
    };
  }, []);

  // Restore authentication

  useEffect(() => {
    let cancelled = false;

    const initializeAuth = async () => {
      try {
        const token =
          sessionStorage.getItem("access_token");

        const storedUser =
          sessionStorage.getItem("user");

        if (!token || !storedUser) {
          logoutAPI();
          return;
        }

        const savedUser = JSON.parse(storedUser);

        const currentUser = await getCurrentUser();

        if (
          savedUser.id !== currentUser.id ||
          currentUser.is_active === false ||
          (
            savedUser.role_id != null &&
            savedUser.role_id !== currentUser.role_id
          )
        ) {
          logoutAPI();

          if (!cancelled) {
            setUser(null);
          }

          return;
        }

        const updatedUser = {
          ...savedUser,
          ...currentUser,
        };

        if (!cancelled) {
          sessionStorage.setItem(
            "user",
            JSON.stringify(updatedUser)
          );

          setUser(updatedUser);
        }
      } catch (error) {
        if (!cancelled) {
          logoutAPI();
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  // Login

  const login = async (email, password) => {
    const data = await loginAPI(email, password);

    if (!data.access_token || !data.user) {
      throw new Error("Invalid login response.");
    }

    sessionStorage.setItem(
      "access_token",
      data.access_token
    );

    try {
      const profile = await getCurrentUser();

      const authenticatedUser = {
        ...data.user,
        ...profile,
      };

      sessionStorage.setItem(
        "user",
        JSON.stringify(authenticatedUser)
      );

      setUser(authenticatedUser);

      return authenticatedUser;
    } catch (error) {
      logoutAPI();
      setUser(null);
      throw error;
    }
  };

  // Logout

  const logout = () => {
    logoutAPI();
    setUser(null);
  };

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};