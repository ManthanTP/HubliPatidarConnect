import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthContext';

export default function PrivateProviders({ children }: { children?: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MotionConfig reducedMotion="user">{children ?? <Outlet />}</MotionConfig>
      </AuthProvider>
    </QueryClientProvider>
  );
}
