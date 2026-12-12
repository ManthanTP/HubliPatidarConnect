import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { HealthPage } from '@/features/health/HealthPage';

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: () => true,
  supabase: {
    from: () => ({
      select: () => ({
        limit: () => ({
          maybeSingle: () =>
            Promise.resolve({
              data: { id: 1, status: 'ok', checked_at: '2026-12-12T00:00:00Z' },
              error: null,
            }),
        }),
      }),
    }),
  },
}));

describe('HealthPage', () => {
  it('renders connected status and sets noindex robots meta tag', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <HealthPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Supabase Connected')).toBeInTheDocument();
    });

    expect(screen.getByText('ok')).toBeInTheDocument();
    const meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    expect(meta?.content).toBe('noindex, nofollow');
  });
});
