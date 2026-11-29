import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useTactixStore } from "../store/useTactixStore";

export default function ProtectedRoute({ children }) {
  const token = useTactixStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
