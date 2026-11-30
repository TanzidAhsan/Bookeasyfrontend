export const SHOWCASE_READ_ONLY_MESSAGE =
  'This read-only showcase does not support accounts, bookings, or service requests.';

export const isShowcaseMode = () => import.meta.env.VITE_SHOWCASE_MODE === 'true';
