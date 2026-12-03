
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import toast from "react-hot-toast";

import authService from "../services/authService";
import {
  setAccessToken,
  setSessionExpiredHandler,
} from "../api/axiosInstance";

const AuthContext = createContext(null);

function normalizeUser(user) {
  if (!user) return null;

  const memberships = Array.isArray(user.memberships)
    ? user.memberships.filter(
        (membership) => membership.status === "ACTIVE"
      )
      
    : [];

  return {
    ...user,
    memberships,
    emailVerified: Boolean(
      user.emailVerifiedAt ?? user.emailVerified
    ),
  };
}

function resolveUserRole(user) {
  if (!user) return "GUEST";

  if (user.platformRole === "SUPER_ADMIN") {
    return "SUPER_ADMIN";
  }

  const roles = new Set(
    (user.memberships || []).map((membership) => membership.role)
  );

  // Preserve the existing student portal route role.
  if (roles.has("INSTITUTE_STUDENT")) {
    return "STUDENT";
  }

  if (roles.has("TRAINER")) {
    return "TRAINER";
  }

  if (roles.has("INSTITUTE_ADMIN")) {
    return "INSTITUTE_ADMIN";
  }

  // student

  if(
    user.platformRole == "USER" ||
    user.platformRole == "STUDENT"
  ){
    return "STUDENT";
  }

  return user.platformRole || "GUEST";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    try {
      localStorage.removeItem("equilx_token");
    } catch {
      // Storage may not be available.
    }

    authService
      .refresh()
      .then(({ data }) => {
        if (!cancelled) {
          setAccessToken(data.accessToken);
          setUser(normalizeUser(data.user));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAccessToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setAccessToken(null);
      setUser(null);
      toast.error("Your session has expired. Please log in again.");
    });

    return () => setSessionExpiredHandler(null);
  }, []);

  const completeLogin = useCallback((body) => {
    const data = body?.data;

    if (data?.twoFactorRequired) {
      return {
        success: true,
        twoFactorRequired: true,
        challengeId: data.challengeId,
        expiresIn: data.expiresIn ?? 300,
      };
    }

    if (!data?.accessToken || !data?.user) {
      throw new Error(
        "Invalid response from the server. Please try again."
      );
    }

    setAccessToken(data.accessToken);

    const nextUser = normalizeUser(data.user);
    setUser(nextUser);

    return {
      success: true,
      user: nextUser,
      isNewUser: Boolean(data.isNewUser),
    };
  }, []);

  const runAuthAction = useCallback(
    async (action) => {
      try {
        return completeLogin(await action());
      } catch (error) {
        return {
          success: false,
          error: error.message || "Unable to continue. Please try again.",
          code: error.code || null,
          status: error.status || 0,
        };
      }
    },
    [completeLogin]
  );

  const login = useCallback(
    (email, password) =>
      runAuthAction(() => authService.login(email, password)),
    [runAuthAction]
  );

  const verifyLoginOtp = useCallback(
    (challengeId, otp) =>
      runAuthAction(() =>
        authService.verifyLoginOtp(challengeId, otp)
      ),
    [runAuthAction]
  );

  const googleLogin = useCallback(
    (idToken) =>
      runAuthAction(() => authService.googleLogin(idToken)),
    [runAuthAction]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Always clear the local session.
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: resolveUserRole(user),
      platformRole: user?.platformRole || "GUEST",
      memberships: user?.memberships || [],
      isAuthenticated: Boolean(user),
      loading,
      login,
      verifyLoginOtp,
      googleLogin,
      logout,
    }),
    [user, loading, login, verifyLoginOtp, googleLogin, logout]
  );

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Restoring session...
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
