import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import type { rules as buildRules } from './forms';

const ISO_DAY = 'YYYY-MM-DD';

interface DateInputProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  rules: ReturnType<typeof buildRules>;
  label: string;
  helperText?: string;
  maxDate?: string;
}

/** El formulario guarda la fecha como texto `aaaa-mm-dd`; una fecha incompleta queda como `invalid`. */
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
  return (
    <DatePicker
      label={label}
      format="DD/MM/YYYY"
      openTo="year"
      views={['year', 'month', 'day']}
      defaultValue={field.value ? dayjs(field.value) : null}
      maxDate={maxDate ? dayjs(maxDate) : undefined}
      onChange={(value) => field.onChange(value === null ? '' : value.isValid() ? value.format(ISO_DAY) : 'invalid')}
      inputRef={field.ref}
      slotProps={{
        textField: {
          fullWidth: true,
          required: true,
          onBlur: field.onBlur,
          error: Boolean(error),
          helperText: error?.message ?? helperText,
        },
      }}
    />
  );
}
