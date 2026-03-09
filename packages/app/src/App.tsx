import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./stores/auth";
import { KeysProvider } from "./stores/keys";
import { SubscriptionsProvider } from "./stores/subscriptions";
import MainLayout from "./layouts/MainLayout";
import LoginPage from "./pages/LoginPage";
import OAuthCallbackPage from "./pages/OAuthCallbackPage";
import FeedPage from "./pages/FeedPage";
import ComposePage from "./pages/ComposePage";
import ManagePage from "./pages/ManagePage";
import SharePage from "./pages/SharePage";

function ProtectedRoutes() {
  const { agent } = useAuth();
  if (!agent) return <Navigate to="/login" replace />;

  return (
    <KeysProvider>
      <SubscriptionsProvider>
        <MainLayout>
          <Routes>
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/compose" element={<ComposePage />} />
            <Route path="/manage" element={<ManagePage />} />
            <Route path="/share" element={<SharePage />} />
            <Route path="*" element={<Navigate to="/feed" replace />} />
          </Routes>
        </MainLayout>
      </SubscriptionsProvider>
    </KeysProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
        <Route path="/*" element={<ProtectedRoutes />} />
      </Routes>
    </AuthProvider>
  );
}
