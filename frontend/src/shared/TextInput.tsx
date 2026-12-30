import InputAdornment from '@mui/material/InputAdornment';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { afterPress } from './afterPress';
import { FieldMessage } from './FieldMessage';
import type { rules as buildRules } from './forms';

export type TextInputProps<T extends FieldValues> = Omit<
  TextFieldProps,
  'name' | 'value' | 'onChange' | 'onBlur' | 'error'
> & {
  control: Control<T>;
  name: FieldPath<T>;
  rules?: ReturnType<typeof buildRules>;
};

export function TextInput<T extends FieldValues>({
  control,
  name,
  rules,
  helperText,
  ...props
}: TextInputProps<T>) {
  const {
    field: { ref, ...field },
    fieldState: { error },
  } = useController({ control, name, rules });
  return (
    <TextField
      fullWidth
      {...props}
      {...field}
      onBlur={() => afterPress(field.onBlur)}
      inputRef={ref}
      error={Boolean(error)}
      helperText={error?.message ? <FieldMessage>{error.message}</FieldMessage> : helperText}
    />
  );
}

type AmountInputProps<T extends FieldValues> = TextInputProps<T> & {
  /** Aumenta el campo cuando el importe es el dato principal. */
  prominent?: boolean;
};

export function AmountInput<T extends FieldValues>({ prominent = false, ...props }: AmountInputProps<T>) {
  return (
    <TextInput
      autoComplete="off"
      sx={prominent ? { '& .MuiInputBase-root': { minHeight: 52, fontSize: '1.375rem', fontWeight: 600 } } : undefined}
      {...props}
      slotProps={{
        input: { startAdornment: <InputAdornment position="start">Q</InputAdornment> },
        htmlInput: { inputMode: 'decimal' },
      }}
    />
  );
}
