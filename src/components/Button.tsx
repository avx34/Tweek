import React from 'react';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger' | 'outline';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps {
  /** 按钮内容 */
  children: React.ReactNode;
  /** 按钮变体 */
  variant?: ButtonVariant;
  /** 按钮尺寸 */
  size?: ButtonSize;
  /** 是否禁用 */
  disabled?: boolean;
  /** 是否加载中 */
  loading?: boolean;
  /** 点击事件 */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  /** 按钮类型 */
  type?: 'button' | 'submit' | 'reset';
  /** 额外的CSS类名 */
  className?: string;
  /** 是否全宽 */
  fullWidth?: boolean;
  /** 自定义样式 */
  style?: React.CSSProperties;
  /** 按钮元素属性 */
  [key: string]: any;
}

/**
 * Button 组件 - 多功能按钮
 * 
 * @example
 * ```tsx
 * <Button variant="primary" onClick={() => {}}>
 *   主要按钮
 * </Button>
 * 
 * <Button variant="danger" size="small">
 *   删除
 * </Button>
 * 
 * <Button variant="text" loading>
 *   保存中...
 * </Button>
 * ```
 */
export function Button({
  children,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
  fullWidth = false,
  style,
  ...rest
}: ButtonProps) {
  const buttonClasses = [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    loading && styles.loading,
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      type={type}
      className={buttonClasses}
      disabled={disabled || loading}
      onClick={onClick}
      style={style}
      {...rest}
    >
      {loading ? (
        <span className={styles.spinner}>
          <span className={styles.spinnerInner}></span>
        </span>
      ) : null}
      <span className={loading ? styles.contentWithLoading : styles.content}>
        {children}
      </span>
    </button>
  );
}

export default Button;
