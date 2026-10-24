import React from 'react';

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { addBreadcrumb, reportError } from '../utils';

const handleError = (source: string, error: unknown) => {
  if (isAxiosError(error)) {
    const status = error.response?.status;

    addBreadcrumb(`[QUERY] ${source} ${status ?? error.code}`);

    if (!status || status === 401 || status === 403) {
      return;
    }
  } else {
    addBreadcrumb(`[QUERY] ${source}`);
  }

  reportError(error);
};

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) =>
      handleError(JSON.stringify(query.queryKey), error),
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) =>
      handleError(
        JSON.stringify(mutation.options.mutationKey ?? 'mutation'),
        error,
      ),
  }),
});

export const QueryClientWrap = (props: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    {props.children}
  </QueryClientProvider>
);
