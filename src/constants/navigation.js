export const ROUTES = {
  HOME: '/',
  CARS: '/cars',
  BIKES: '/bikes',
  COMPARE: '/compare',
  ADVISOR: '/advisor',
  TOOLS: '/tools',
  WISHLIST: '/wishlist',
  PROFILE: '/profile',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  AUTH_CALLBACK: '/auth/callback',
  UNSUBSCRIBE: '/unsubscribe',
  ADMIN: '/admin',
};

export const PRIMARY_NAV_ITEMS = [
  { label: 'Home', path: ROUTES.HOME, end: true },
  { label: 'Cars', path: ROUTES.CARS },
  { label: 'Bikes', path: ROUTES.BIKES },
  { label: 'Compare', path: ROUTES.COMPARE },
  { label: 'AI Advisor', path: ROUTES.ADVISOR },
  { label: 'Tools', path: ROUTES.TOOLS },
];

export const UTILITY_NAV_ITEMS = [
  { label: 'Wishlist', path: ROUTES.WISHLIST },
  { label: 'Profile', path: ROUTES.PROFILE },
];
