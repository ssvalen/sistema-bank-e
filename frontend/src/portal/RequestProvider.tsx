import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { ApiError } from '../api/errors';
import { portalApi, portalQueries } from './portalApi';
import { problemOf, RequestContext, wasNotSaved, type Problem, type Submission } from './request';
import {
  EMPTY_REQUEST,
  invalidFields,
  REVIEW_STEP,
  stepOf,
  toRequestInput,
  type RequestField,
  type RequestValues,
} from './requestForm';

/** Conserva la solicitud en memoria mientras la página siga abierta, aunque se visite el seguimiento. */
export function RequestProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: info } = useQuery(portalQueries.info);
  const form = useForm<RequestValues>({ mode: 'onTouched', defaultValues: EMPTY_REQUEST });
  const [reached, setReached] = useState(0);
  const [doubtful, setDoubtful] = useState<Submission | null>(null);
  const [problem, setProblem] = useState<{ kind: Problem } | null>(null);
  const [accepted, setAccepted] = useState<string | null>(null);
  const [outdated, setOutdated] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);

  /** Marca los datos rechazados y lleva al primer paso que los tiene. */
  function correct(fields: { name: RequestField; message: string }[]) {
    fields.forEach(({ name, message }) => form.setError(name, { type: 'server', message }));
    const step = Math.min(...fields.map(({ name }) => stepOf(name)));
    void navigate('/solicitar', { state: { step } });
  }

  const { mutate, isPending } = useMutation({
    mutationFn: ({ input, key }: Submission) => portalApi.submit(input, key),
    gcTime: 0,
    onMutate: () => setProblem(null),
    onSuccess: (receipt) => {
      setTrackingCode(receipt.trackingCode);
      setDoubtful(null);
      setAccepted(null);
      setReached(0);
      form.reset(EMPTY_REQUEST);
    },
    onError: async (error, submission) => {
      const kind = problemOf(error);
      setProblem({ kind });
      if (kind === 'unknown') setDoubtful(submission);
      else if (wasNotSaved(error)) setDoubtful(null);

      if (kind === 'privacy') {
        setOutdated(submission.input.privacyVersion);
        await queryClient.refetchQueries({ queryKey: portalQueries.info.queryKey });
      } else if (kind === 'product') {
        form.setValue('productId', '');
        await queryClient.refetchQueries({ queryKey: portalQueries.products.queryKey });
      } else if (kind === 'data') {
        const reported = error instanceof ApiError ? error.fieldErrors : [];
        let fields = reported.flatMap(({ field, message }) =>
          field && field in EMPTY_REQUEST
            ? [{ name: field as RequestField, message: message || 'Valor no válido' }]
            : [],
        );
        if (fields.length === 0) {
          const products = await queryClient.fetchQuery({ ...portalQueries.products, staleTime: 0 }).catch(() => []);
          fields = products.length > 0 ? invalidFields(products, form.getValues()) : [];
        }
        if (fields.length > 0) correct(fields);
      }
    },
  });

  function submit() {
    if (doubtful) return mutate(doubtful);
    if (!info || accepted !== info.privacyNotice.version) return setProblem({ kind: 'consent' });
    // Se revisa todo otra vez porque el navegador permite volver a un paso y cambiarlo sin continuar.
    const values = form.getValues();
    const wrong = invalidFields(queryClient.getQueryData(portalQueries.products.queryKey) ?? [], values);
    if (wrong.length > 0) return correct(wrong);
    mutate({ key: crypto.randomUUID(), input: toRequestInput(values, accepted) });
  }

  const losesRequest = doubtful !== null || isPending;
  useEffect(() => {
    if (!losesRequest) return;
    // Al recargar se pierde la clave y el mismo envío ya no se reconocería.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [losesRequest]);

  return (
    <RequestContext
      value={{
        form,
        reached,
        advance: (step) => {
          setReached((current) => Math.max(current, Math.min(step, REVIEW_STEP)));
          setProblem(null);
          void navigate('/solicitar', { state: { step } });
        },
        doubtful,
        sending: isPending,
        problem,
        accepted,
        accept: (version) => {
          setAccepted(version);
          setProblem((current) => (current?.kind === 'consent' ? null : current));
        },
        outdated,
        submit,
        trackingCode,
        finish: () => {
          setTrackingCode(null);
          void navigate('/seguimiento');
        },
      }}
    >
      {children}
    </RequestContext>
  );
}
