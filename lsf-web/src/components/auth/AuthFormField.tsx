'use client';

import { Control, FieldPath, FieldValues } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ArcadeInput } from '@/components/arcade/ArcadeInput';

interface AuthFormFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder: string;
  type?: string;
}

// FormControl (shadcn) relie déjà le libellé, aria-invalid et aria-describedby
export function AuthFormField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  type = 'text',
}: AuthFormFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem>
          <FormLabel className="font-title text-base font-extrabold uppercase italic text-night">{label}</FormLabel>
          <FormControl>
            <ArcadeInput type={type} placeholder={placeholder} className={fieldState.error ? 'border-orange' : undefined} {...field} />
          </FormControl>
          <FormMessage role="alert" className="text-sm font-bold text-night" />
        </FormItem>
      )}
    />
  );
}
