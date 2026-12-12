import '@testing-library/jest-dom/vitest';
import { Children, isValidElement, useEffect, type ReactNode } from 'react';
import { vi } from 'vitest';
import '@/i18n';

vi.mock('vite-react-ssg', () => ({
  Head: ({ children }: { children?: ReactNode }) => {
    useEffect(() => {
      Children.forEach(children, (child) => {
        if (!isValidElement(child)) return;
        const props = child.props as Record<string, unknown>;
        if (child.type === 'title' && typeof props.children === 'string') {
          document.title = props.children;
        }
        if (
          child.type === 'meta' &&
          typeof props.name === 'string' &&
          typeof props.content === 'string'
        ) {
          let meta = document.querySelector<HTMLMetaElement>(`meta[name="${props.name}"]`);
          if (!meta) {
            meta = document.createElement('meta');
            meta.name = props.name;
            document.head.appendChild(meta);
          }
          meta.content = props.content;
        }
      });
    }, [children]);
    return null;
  },
  ClientOnly: ({ children }: { children?: ReactNode }) => children ?? null,
}));
