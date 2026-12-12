import type { RouteRecord } from 'vite-react-ssg';
import { App } from '@/App';
import { HealthPage } from '@/features/health/HealthPage';
import { HomePage } from '@/routes/HomePage';
import { NotFoundPage } from '@/routes/NotFoundPage';

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      ...(import.meta.env.DEV
        ? [
            {
              path: 'health',
              element: <HealthPage />,
            },
          ]
        : []),
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
];
