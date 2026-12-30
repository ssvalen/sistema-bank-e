import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { createQueryClient } from './api/queryClient';
import { PaymentAttemptsProvider } from './payments/PaymentAttemptsProvider';
import { theme } from './theme';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <PaymentAttemptsProvider>{children}</PaymentAttemptsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
