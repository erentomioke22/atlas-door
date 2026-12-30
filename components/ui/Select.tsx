// components/Select.tsx
import React, { forwardRef } from 'react'

type Option = { label: string; value: string }

type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  title?: string
  error?: string
  label?: boolean
  className?: string
  options: Option[]
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      title,
      error,
      name,
      className,
      onChange,
      onBlur,
      label,
      options,
      placeholder,
      value,
      ...props
    },
    ref,
  ) => (
    <>
      <div className="relative space-y-1">
        {label && <label className="truncate text-wrap text-sm capitalize">{title}</label>}
        <select
          ref={ref}
          name={name}
          id={name}
          onChange={onChange}
          onBlur={onBlur}
          value={value}
          className={`${error ? 'border-red focus:ring-2 focus:ring-red' : 'focus:ring-2 ring-black dark:ring-white'} ${className} w-full appearance-none rounded-xl px-3 py-2 block border-2 text-sm focus:outline-none dark:bg-dcard bg-lcard dark:border-dcard border-lcard duration-200`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      <div
        className={`text-red mt-2 text-[10px] md:text-sm transition-opacity duration-300 ${error ? 'opacity-100' : 'opacity-0'}`}
      >
        {error}
      </div>
    </>
  ),
)

Select.displayName = 'Select'
export default Select
