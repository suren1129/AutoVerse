import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from '@/layouts/MainLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AdminRoute } from '@/components/admin/AdminRoute';
import { ROUTES } from '@/constants/navigation';
import { TOOL_ROUTES } from '@/data/tools';

const HomePage = lazy(() => import('@/pages/Home/HomePage'));
const CarsPage = lazy(() => import('@/pages/Cars/CarsPage'));
const BikesPage = lazy(() => import('@/pages/Bikes/BikesPage'));
const VehicleDetailsPage = lazy(() =>
  import('@/pages/VehicleDetails/VehicleDetailsPage')
);
const ComparePage = lazy(() => import('@/pages/Compare/ComparePage'));
const AdvisorPage = lazy(() => import('@/pages/Advisor/AdvisorPage'));
const ToolsPage = lazy(() => import('@/pages/Tools/ToolsPage'));
const EMICalculatorPage = lazy(() => import('@/pages/Tools/EMICalculatorPage'));
const OnRoadPricePage = lazy(() => import('@/pages/Tools/OnRoadPricePage'));
const FuelExpensePage = lazy(() => import('@/pages/Tools/FuelExpensePage'));
const OwnershipCostPage = lazy(() => import('@/pages/Tools/OwnershipCostPage'));
const AffordabilityPage = lazy(() => import('@/pages/Tools/AffordabilityPage'));
const WishlistPage = lazy(() => import('@/pages/Wishlist/WishlistPage'));
const ProfilePage = lazy(() => import('@/pages/Profile/ProfilePage'));
const LoginPage = lazy(() => import('@/pages/Auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/Auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/Auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/Auth/ResetPasswordPage'));
const AuthCallbackPage = lazy(() => import('@/pages/Auth/AuthCallbackPage'));
const UnsubscribePage = lazy(() => import('@/pages/Auth/UnsubscribePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFound/NotFoundPage'));

const AdminDashboardPage = lazy(() => import('@/pages/Admin/AdminDashboardPage'));
const AdminVehiclesPage = lazy(() => import('@/pages/Admin/AdminVehiclesPage'));
const AdminVehicleFormPage = lazy(() => import('@/pages/Admin/AdminVehicleFormPage'));
const AdminManufacturersPage = lazy(() =>
  import('@/pages/Admin/AdminManufacturersPage')
);
const AdminUsersPage = lazy(() => import('@/pages/Admin/AdminUsersPage'));
const AdminEmailsPage = lazy(() => import('@/pages/Admin/AdminEmailsPage'));
const AdminEmailHistoryPage = lazy(() =>
  import('@/pages/Admin/AdminEmailHistoryPage')
);
const AdminActivityLogsPage = lazy(() =>
  import('@/pages/Admin/AdminActivityLogsPage')
);
const AdminSettingsPage = lazy(() => import('@/pages/Admin/AdminSettingsPage'));

function withAuthGuard(element) {
  return <ProtectedRoute>{element}</ProtectedRoute>;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public landing + auth + unsubscribe routes */}
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
            <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
            <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
            <Route path={ROUTES.AUTH_CALLBACK} element={<AuthCallbackPage />} />
            <Route path={ROUTES.UNSUBSCRIBE} element={<UnsubscribePage />} />

            {/* Authenticated feature routes */}
            <Route path={ROUTES.CARS} element={withAuthGuard(<CarsPage />)} />
            <Route
              path={`${ROUTES.CARS}/:slug`}
              element={withAuthGuard(<VehicleDetailsPage vehicleType="car" />)}
            />
            <Route path={ROUTES.BIKES} element={withAuthGuard(<BikesPage />)} />
            <Route
              path={`${ROUTES.BIKES}/:slug`}
              element={withAuthGuard(<VehicleDetailsPage vehicleType="bike" />)}
            />
            <Route path={ROUTES.COMPARE} element={withAuthGuard(<ComparePage />)} />
            <Route path={ROUTES.ADVISOR} element={withAuthGuard(<AdvisorPage />)} />
            <Route path={ROUTES.TOOLS} element={withAuthGuard(<ToolsPage />)} />
            <Route
              path={TOOL_ROUTES.EMI}
              element={withAuthGuard(<EMICalculatorPage />)}
            />
            <Route
              path={TOOL_ROUTES.ON_ROAD}
              element={withAuthGuard(<OnRoadPricePage />)}
            />
            <Route
              path={TOOL_ROUTES.FUEL}
              element={withAuthGuard(<FuelExpensePage />)}
            />
            <Route
              path={TOOL_ROUTES.OWNERSHIP}
              element={withAuthGuard(<OwnershipCostPage />)}
            />
            <Route
              path={TOOL_ROUTES.AFFORDABILITY}
              element={withAuthGuard(<AffordabilityPage />)}
            />
            <Route path={ROUTES.WISHLIST} element={withAuthGuard(<WishlistPage />)} />
            <Route path={ROUTES.PROFILE} element={withAuthGuard(<ProfilePage />)} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Server-verified Admin Workspace */}
          <Route
            path={ROUTES.ADMIN}
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="vehicles" element={<AdminVehiclesPage />} />
            <Route path="vehicles/new" element={<AdminVehicleFormPage />} />
            <Route path="vehicles/:id/edit" element={<AdminVehicleFormPage />} />
            <Route path="manufacturers" element={<AdminManufacturersPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="emails" element={<AdminEmailsPage />} />
            <Route path="emails/history" element={<AdminEmailHistoryPage />} />
            <Route path="activity" element={<AdminActivityLogsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
