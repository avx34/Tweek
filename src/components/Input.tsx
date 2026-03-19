import React from 'react';
import styles from './Input.module.css';

export type InputType = 'text' | 'email' | 'password' | 'number' | 'date' | 'time' | 'search';

export interface InputProps {
  /** 输入值 */
  value: string | number;
  /** 输入变化回调 */
  onChange: (value: string) => void;
  /** 输入类型 */
  type?: InputType;
  /** 占位符 */
  placeholder?: string;
  /** 标签 */
  label?: string;
  /** 错误消息 */
  error?: string;
  /** 帮助文本 */
  helperText?: string;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否必填 */
  required?: boolean;
  /** 是否自动聚焦 */
  autoFocus?: boolean;
  /** 名称属性 */
  name?: string;
  /** 额外的CSS类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 输入框行数（用于textarea） */
  rows?: number;
  /** 是否多行文本 */
  multiline?: boolean;
  /** 自定义宽度 */
  width?: string;
  /** 最小值（用于number类型） */
  min?: number;
  /** 最大值（用于number类型） */
  max?: number;
  /** 变化事件 */
  onBlur?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  /** 获得焦点事件 */
  onFocus?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

/**
 * Input 组件 - 表单输入框
 * 
 * @example
 * ```tsx
 * <Input
 *   label="用户名"
 *   value={username}
 *   onChange={setUsername}
 *   placeholder="请输入用户名"
 * />
 * 
 * <Input
 *   label="邮箱"
 *   type="email"
 *   value={email}
 *   onChange={setEmail}
 *   error="邮箱格式不正确"
 * />
 * 
 * <Input
 *   label="描述"
 *   multiline
 *   rows={3}
 *   value={description}
 *   onChange={setDescription}
 * />
 * ```
 */
export function Input({
  value,
  onChange,
  type = 'text',
  placeholder,
  label,
  error,
  helperText,
  disabled = false,
  required = false,
  autoFocus = false,
  name,
  className = '',
  style,
  rows = 3,
  multiline = false,
  width,
  min,
  max,
  onBlur,
  onFocus
}: InputProps) {
  const inputClasses = [
    styles.input,
    error && styles.hasError,
    disabled && styles.disabled,
    className
  ].filter(Boolean).join(' ');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  const inputStyle: React.CSSProperties = {
    width: width || '100%',
    ...style
  };

  return (
    <div className={styles.container} style={inputStyle}>
      {label && (
        <label className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      
      {multiline ? (
        <textarea
          className={inputClasses}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoFocus={autoFocus}
          name={name}
          rows={rows}
          onBlur={onBlur}
          onFocus={onFocus}
        />
      ) : (
        <input
          className={inputClasses}
          type={type}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoFocus={autoFocus}
          name={name}
          min={min}
          max={max}
          onBlur={onBlur}
          onFocus={onFocus}
        />
      )}
      
      {error && <span className={styles.error}>{error}</span>}
      {helperText && !error && <span className={styles.helperText}>{helperText}</span>}
    </div>
  );
}

export default Input;
