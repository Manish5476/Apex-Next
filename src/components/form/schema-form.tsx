'use client';

import * as React from 'react';
import {
  Controller,
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import type { SelectOption } from '@/types';
import {
  Button,
  Checkbox,
  DatePicker,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '@/components/ui';
import { cn } from '@/lib/utils';

export type FormFieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'textarea'
  | 'select'
  | 'date'
  | 'checkbox'
  | 'switch';

export interface FormFieldConfig<TValues extends FieldValues> {
  name: Path<TValues>;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  colSpan?: 1 | 2;
  options?: SelectOption[];
}

export interface SchemaFormProps<TValues extends FieldValues> {
  schema: z.ZodType<TValues>;
  fields: FormFieldConfig<TValues>[];
  defaultValues?: DefaultValues<TValues>;
  onSubmit: (values: TValues) => void | Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  columns?: 1 | 2;
  loading?: boolean;
  className?: string;
}

/**
 * Config-driven form engine powered by react-hook-form + Zod.
 * Validates on blur, clears errors on change, and routes focus on submit.
 */
export function SchemaForm<TValues extends FieldValues>({
  schema,
  fields,
  defaultValues,
  onSubmit,
  onCancel,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  columns = 2,
  loading = false,
  className,
}: SchemaFormProps<TValues>) {
  const resolver = zodResolver(
    schema as unknown as Parameters<typeof zodResolver>[0]
  ) as unknown as Resolver<TValues>;

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TValues>({
    resolver,
    defaultValues,
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const busy = loading || isSubmitting;

  return (
    <form
      onSubmit={(e) => void handleSubmit(onSubmit)(e)}
      noValidate
      className={cn('flex flex-col gap-5', className)}
    >
      <div
        className={cn(
          'grid gap-4',
          columns === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        )}
      >
        {fields.map((field) => {
          const err = errors[field.name];
          const errMessage = err?.message ? String(err.message) : undefined;
          const fieldId = `field-${String(field.name)}`;
          const spanClass =
            columns === 2 && field.colSpan === 2 ? 'md:col-span-2' : undefined;

          if (field.type === 'checkbox') {
            return (
              <div key={fieldId} className={cn('flex flex-col gap-1.5 justify-end py-1', spanClass)}>
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: ctrl }) => (
                    <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
                      <Checkbox
                        id={fieldId}
                        checked={Boolean(ctrl.value)}
                        onCheckedChange={(v) => ctrl.onChange(v === true)}
                        disabled={field.disabled || busy}
                      />
                      <span>{field.label}</span>
                    </label>
                  )}
                />
                {errMessage && (
                  <span className="text-xs text-[var(--color-error)]">{errMessage}</span>
                )}
              </div>
            );
          }

          if (field.type === 'switch') {
            return (
              <div
                key={fieldId}
                className={cn(
                  'flex items-center justify-between rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3.5 py-2.5',
                  spanClass
                )}
              >
                <div>
                  <Label htmlFor={fieldId}>{field.label}</Label>
                  {field.description && (
                    <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{field.description}</p>
                  )}
                </div>
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: ctrl }) => (
                    <Switch
                      id={fieldId}
                      checked={Boolean(ctrl.value)}
                      onCheckedChange={ctrl.onChange}
                      disabled={field.disabled || busy}
                    />
                  )}
                />
              </div>
            );
          }

          return (
            <div key={fieldId} className={cn('flex flex-col gap-1.5', spanClass)}>
              <Label htmlFor={fieldId} required={field.required}>
                {field.label}
              </Label>

              {field.type === 'select' ? (
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: ctrl }) => (
                    <Select
                      value={ctrl.value !== undefined && ctrl.value !== null ? String(ctrl.value) : ''}
                      onValueChange={ctrl.onChange}
                      disabled={field.disabled || busy}
                    >
                      <SelectTrigger id={fieldId}>
                        <SelectValue placeholder={field.placeholder || 'Select...'} />
                      </SelectTrigger>
                      <SelectContent>
                        {(field.options ?? []).map((opt) => (
                          <SelectItem
                            key={String(opt.value)}
                            value={String(opt.value)}
                            disabled={opt.disabled}
                          >
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              ) : field.type === 'textarea' ? (
                <Textarea
                  id={fieldId}
                  placeholder={field.placeholder}
                  disabled={field.disabled || busy}
                  error={Boolean(errMessage)}
                  aria-describedby={errMessage ? `${fieldId}-err` : undefined}
                  {...register(field.name)}
                />
              ) : field.type === 'date' ? (
                <DatePicker
                  id={fieldId}
                  disabled={field.disabled || busy}
                  error={Boolean(errMessage)}
                  aria-describedby={errMessage ? `${fieldId}-err` : undefined}
                  {...register(field.name)}
                />
              ) : (
                <Input
                  id={fieldId}
                  type={field.type}
                  placeholder={field.placeholder}
                  disabled={field.disabled || busy}
                  error={Boolean(errMessage)}
                  aria-describedby={errMessage ? `${fieldId}-err` : undefined}
                  {...register(field.name, {
                    valueAsNumber: field.type === 'number',
                  })}
                />
              )}

              {field.description && !errMessage && (
                <span className="text-[11px] text-[var(--text-tertiary)]">{field.description}</span>
              )}
              {errMessage && (
                <span id={`${fieldId}-err`} className="text-xs text-[var(--color-error)]">
                  {errMessage}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-primary)] pt-4">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
        )}
        <Button type="submit" variant="gradient" loading={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
