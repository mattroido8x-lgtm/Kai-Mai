import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import GuestHouse from './pages/GuestHouse';
import Parking from './pages/Parking';
import Garden from './pages/Garden';
import Chat from './pages/Chat';
import Login from './pages/Login';
import UserManagement from './pages/UserManagement';

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;

  return <>{children}</>;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route
          path="guest-house"
          element={
            <ProtectedRoute allowedRoles={['admin', 'guestHouseManager']}>
              <GuestHouse />
            </ProtectedRoute>
          }
        />
        <Route
          path="parking"
          element={
            <ProtectedRoute allowedRoles={['admin', 'parkingManager']}>
              <Parking />
            </ProtectedRoute>
          }
        />
        <Route
          path="garden"
          element={
            <ProtectedRoute allowedRoles={['admin', 'gardenManager']}>
              <Garden />
            </ProtectedRoute>
          }
        />
        <Route path="chat" element={<Chat />} />
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <UserManagement />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
