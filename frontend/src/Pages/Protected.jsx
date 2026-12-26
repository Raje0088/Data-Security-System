import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context-api/AuthContext";
import { canAccessModule } from "../utils/rbac";
import AccessDenied from "./AccessDenied";

const Protected = ({ children, requiredModule = null, moduleLabel }) => {
  const { userLoginId, loading } = useContext(AuthContext);

  if (loading) return null;
  if (!userLoginId?.userId) {
    return <Navigate to="/login" replace />;
  }

  if (requiredModule && !canAccessModule(userLoginId, requiredModule)) {
    return <AccessDenied moduleLabel={moduleLabel || "this page"} />;
  }

  return children;
};

export default Protected;
