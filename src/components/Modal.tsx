import React, { useEffect, useRef } from 'react';
import styles from './Modal.module.css';

export interface ModalProps {
  /** 是否显示模态框 */
  open: boolean;
  /** 关闭回调 */
  onClose: () => void;
  /** 模态框标题 */
  title?: React.ReactNode;
  /** 模态框内容 */
  children: React.ReactNode;
  /** 底部内容（通常为按钮） */
  footer?: React.ReactNode;
  /** 是否显示关闭按钮 */
  showCloseButton?: boolean;
  /** 模态框宽度 */
  width?: string;
  /** 是否点击遮罩层关闭 */
  closeOnOverlayClick?: boolean;
  /** 是否按ESC键关闭 */
  closeOnEscape?: boolean;
  /** 额外的CSS类名 */
  className?: string;
  /** 加载状态 */
  loading?: boolean;
}

/**
 * Modal 组件 - 模态对话框
 * 
 * @example
 * ```tsx
 * <Modal
 *   open={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   title="编辑任务"
 *   footer={
 *     <>
 *       <Button variant="text" onClick={() => setIsOpen(false)}>取消</Button>
 *       <Button onClick={handleSave}>保存</Button>
 *     </>
 *   }
 * >
 *   <p>模态框内容</p>
 * </Modal>
 * ```
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  showCloseButton = true,
  width = '400px',
  closeOnOverlayClick = true,
  closeOnEscape = true,
  className = '',
  loading = false
}: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  // 处理ESC键关闭
  useEffect(() => {
    if (!open || !closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [open, closeOnEscape, onClose]);

  // 防止背景滚动
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // 点击遮罩层关闭
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (closeOnOverlayClick && e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div 
      className={styles.overlay} 
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <div 
        ref={modalRef}
        className={`${styles.modal} ${className}`}
        style={{ maxWidth: width }}
      >
        {/* 头部 */}
        {(title || showCloseButton) && (
          <div className={styles.header}>
            {title && (
              <h2 id="modal-title" className={styles.title}>
                {title}
              </h2>
            )}
            {showCloseButton && (
              <button
                className={styles.closeButton}
                onClick={onClose}
                aria-label="关闭"
                disabled={loading}
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* 内容 */}
        <div className={styles.content}>
          {children}
        </div>

        {/* 底部 */}
        {footer && (
          <div className={styles.footer}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default Modal;
