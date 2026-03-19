import React from 'react';
import styles from './Card.module.css';

export interface CardProps {
  /** 卡片内容 */
  children: React.ReactNode;
  /** 是否全宽 */
  fullWidth?: boolean;
  /** 额外的CSS类名 */
  className?: string;
  /** 点击事件 */
  onClick?: () => void;
  /** 是否可点击 */
  clickable?: boolean;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

/**
 * Card 组件 - 基础卡片容器
 * 
 * @example
 * ```tsx
 * <Card>
 *   <h2>标题</h2>
 *   <p>内容</p>
 * </Card>
 * 
 * <Card fullWidth clickable onClick={() => {}}>
 *   可点击的全宽卡片
 * </Card>
 * ```
 */
export function Card({
  children,
  fullWidth = false,
  className = '',
  onClick,
  clickable = false,
  style
}: CardProps) {
  const cardClasses = [
    styles.card,
    fullWidth && styles.fullWidth,
    clickable && styles.clickable,
    className
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={cardClasses} 
      onClick={onClick}
      style={style}
    >
      {children}
    </div>
  );
}

export default Card;
