"use client";
import axios from "axios";
import { emailSignIn, emailSignUp, logout } from "@/services/authService";
import { Profile } from "@/types";
import { createContext, useContext, useState, useEffect } from "react";

type AuthContextType = {
  user: Profile | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<Profile>;
  signup: (
    email: string,
    password: string,
    fullName: string,
    role: string
  ) => Promise<Profile>;
  googleLogin: (idToken: string) => Promise<Profile>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start as true to check session
  const [error, setError] = useState<string | null>(null);

  // Initialize user from session on mount
  useEffect(() => {
    const initializeUser = async () => {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();
        if (data.user) {
          setUser(data.user);
        }
      } catch (err) {
        console.error("Failed to initialize user:", err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeUser();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await emailSignIn(email, password);

      console.log("Login successful");

      // Refresh user from session after login
      const response = await fetch("/api/auth/me");
      const data = await response.json();
      if (data.user) {
        setUser(data.user);
        return data.user;
      } else {
        console.error("User not found");
        throw new Error("User not found");
      }
    } catch (err: any) {
      console.error("Login failed:", err);
      setError(err.message || "Login failed");
      throw err;
    } finally {
      console.log("Login finally");
      setIsLoading(false);
    }
  };

  const signup = async (
    email: string,
    password: string,
    fullName: string,
    role: string
  ) => {
    setIsLoading(true);
    setError(null);
    try {
      await emailSignUp(email, password, fullName, role);

      // Refresh user from session after signup
      const response = await fetch("/api/auth/me");
      const data = await response.json();
      if (data.user) {
        setUser(data.user);
        return data.user;
      } else {
        throw new Error("User not found");
      }
    } catch (err: any) {
      setError(err.message || "Signup failed");
    } finally {
      setIsLoading(false);
    }
  };

  const googleLogin = async (idToken: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await axios.post(
        "/api/authentication/google",
        { idToken },
        { withCredentials: true }
      );

      // Get user from session after Google login
      // I have no idea why I used fetch instead of axios when I created this context, and why did I run with it for EVERYTHING.
      const response = await fetch("/api/auth/me");
      const data = await response.json();
      if (data.user) {
        setUser(data.user);
        return data.user;
      } else {
        throw new Error("User not found after Google login");
      }
    } catch (err: any) {
      console.error("Google login failed:", err);
      const message = axios.isAxiosError(err)
        ? err.response?.data?.error || "Google authentication failed"
        : err.message || "Google login failed";
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const logoutAuthContext = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await logout();
      setUser(null);
    } catch (err: any) {
      setError(err.message || "Logout failed");
    } finally {
      setIsLoading(false);
    }
  };

  const value = {
    user,
    isLoading,
    error,
    login,
    signup,
    googleLogin,
    logout: logoutAuthContext,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export { AuthProvider, useAuth };
