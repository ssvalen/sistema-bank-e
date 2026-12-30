import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { esES } from '@mui/x-date-pickers/locales';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { useState } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { afterPress } from './afterPress';
import { FieldMessage } from './FieldMessage';
import type { rules as buildRules } from './forms';

const ISO_DAY = 'YYYY-MM-DD';
const LOCALE_TEXT = { ...esES.components.MuiLocalizationProvider.defaultProps.localeText, day: 'Día' };

interface DateInputProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  rules: ReturnType<typeof buildRules>;
  label: string;
  helperText?: string;
  maxDate?: string;
}

/** El formulario guarda la fecha como texto `aaaa-mm-dd` y una fecha incompleta queda como `invalid`. */
export function DateInput<T extends FieldValues>({
  control,
  name,
  rules,
  label,
  helperText,
  maxDate,
}: DateInputProps<T>) {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name, rules });
  const [initialValue] = useState(() => (field.value ? dayjs(field.value) : null));
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={LOCALE_TEXT}>
      <DatePicker
        label={label}
        format="DD/MM/YYYY"
        openTo="year"
        views={['year', 'month', 'day']}
        defaultValue={initialValue}
        maxDate={maxDate ? dayjs(maxDate) : undefined}
        onChange={(value) => field.onChange(value === null ? '' : value.isValid() ? value.format(ISO_DAY) : 'invalid')}
        inputRef={field.ref}
        slotProps={{
          textField: {
            fullWidth: true,
            required: true,
            onBlur: () => afterPress(field.onBlur),
            error: Boolean(error),
            helperText: error?.message ? <FieldMessage>{error.message}</FieldMessage> : helperText,
          },
        }}
      />
    </LocalizationProvider>
  );
}
