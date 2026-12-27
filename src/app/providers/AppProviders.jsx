import React from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { PortfolioProvider } from '@/contexts/PortfolioContext';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

export function AppProviders({ children }) {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <AuthProvider>
          <PortfolioProvider>
            {children}
            <Toaster
              theme="dark"
              position="bottom-right"
              toastOptions={{
                style: {
                  background: '#121218',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#fafafa',
                },
              }}
            />
          </PortfolioProvider>
        </AuthProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}

