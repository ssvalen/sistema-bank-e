import Close from '@mui/icons-material/Close';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import { useTheme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { errorMessage } from '../api/errors';
import { queries } from '../api/queries';
import { DOCUMENT_LABEL } from '../shared/labels';
import { useDelayed } from '../shared/useDelayed';
import { color } from '../theme';

const RESULTS = 6;
const MIN_LENGTH = 2;

/** Lleva a la ficha de un cliente desde cualquier página. En teléfono se abre con un botón. */
export function ClientSearch() {
  const navigate = useNavigate();
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  const input = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState('');
  const search = useDelayed(text.trim());
  const ready = search.length >= MIN_LENGTH;
  const { data, error, isPlaceholderData } = useQuery({
    ...queries.clients({ search, page: 0, size: RESULTS }),
    enabled: ready,
  });
  const current = search === text.trim() && !isPlaceholderData ? data : undefined;

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if (!event.ctrlKey || event.key.toLowerCase() !== 'k') return;
      // El navegador usa el mismo atajo para su propia búsqueda.
      event.preventDefault();
      setExpanded(true);
      input.current?.focus();
    };
    window.addEventListener('keydown', focus);
    return () => window.removeEventListener('keydown', focus);
  }, []);

  function close() {
    setText('');
    setExpanded(false);
  }

  if (narrow && !expanded) {
    return (
      <IconButton color="inherit" aria-label="Buscar cliente" onClick={() => setExpanded(true)} sx={{ p: 1.25 }}>
        <SearchOutlined />
      </IconButton>
    );
  }
  return (
    <Box
      sx={{
        width: 'min(340px, 36vw)',
        ...(narrow && { position: 'absolute', inset: '0 8px', width: 'auto', display: 'flex', alignItems: 'center' }),
      }}
    >
      <Autocomplete
        fullWidth
        value={null}
        inputValue={text}
        open={text.trim().length >= MIN_LENGTH}
        options={ready ? (current?.items ?? []) : []}
        filterOptions={(options) => options}
        getOptionKey={(client) => client.id}
        getOptionLabel={(client) => `${client.lastName}, ${client.firstName}`}
        loading={!error && !current}
        loadingText="Buscando"
        noOptionsText={
          error ? errorMessage(error) : 'No hay clientes que coincidan. Revise el nombre o el número.'
        }
        slotProps={{ paper: { sx: { mt: 0.75, boxShadow: '0 4px 14px rgb(15 30 54 / 0.14)' } } }}
        forcePopupIcon={false}
        clearIcon={<Close fontSize="small" />}
        clearText="Borrar búsqueda"
        onInputChange={(_, value, reason) => reason !== 'reset' && setText(value)}
        onClose={(_, reason) => (reason === 'escape' || reason === 'blur') && close()}
        onBlur={close}
        onChange={(_, client) => {
          if (!client) return;
          close();
          input.current?.blur();
          void navigate(`/clientes/${client.id}`);
        }}
        renderOption={({ key, ...props }, client) => (
          <Box component="li" key={key} {...props} sx={{ display: 'block !important' }}>
            <Box sx={{ fontWeight: 600 }}>
              {client.lastName}, {client.firstName}
            </Box>
            <Box sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
              {DOCUMENT_LABEL[client.documentType]} {client.documentNumber}
            </Box>
          </Box>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            inputRef={input}
            autoFocus={narrow}
            placeholder="Buscar cliente"
            slotProps={{
              ...params.slotProps,
              htmlInput: { ...params.slotProps.htmlInput, 'aria-label': 'Buscar cliente', maxLength: 100 },
              input: {
                ...params.slotProps.input,
                sx: { minHeight: { md: 36 }, py: '0 !important' },
                startAdornment: (
                  <InputAdornment position="start" sx={{ ml: 0.5, mr: 0 }}>
                    <SearchOutlined fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: params.slotProps.input.endAdornment ?? (!narrow && !text && <Shortcut />),
              },
            }}
          />
        )}
      />
    </Box>
  );
}

function Shortcut() {
  return (
    <Box
      component="kbd"
      aria-hidden="true"
      sx={{
        px: 0.625,
        border: `1px solid ${color.gray200}`,
        borderRadius: '4px',
        color: 'text.secondary',
        font: 'inherit',
        fontSize: '0.75rem',
        whiteSpace: 'nowrap',
      }}
    >
      Ctrl K
    </Box>
  );
}
