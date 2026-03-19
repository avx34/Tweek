import React from 'react';
import { useRouter } from '../lib/next-shim';
import styles from './TaskItem.module.css';

export type TaskStatus = 'todo' | 'doing' | 'done' | 'blocked';
export type TaskPriority = 1 | 2 | 3; // 1=高, 2=中, 3=低

export interface TaskItemData {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  plan_id?: string;
  plan_title?: string;
  description?: string;
}

export interface TaskItemProps {
  /** 任务数据 */
  task: TaskItemData;
  /** 点击事件 */
  onClick?: (task: TaskItemData) => void;
  /** 状态变化回调 */
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
  /** 是否显示复选框 */
  showCheckbox?: boolean;
  /** 是否可点击 */
  clickable?: boolean;
  /** 额外的CSS类名 */
  className?: string;
}

/**
 * 获取优先级信息
 */
export function getPriorityInfo(priority: TaskPriority): { text: string; color: string } {
  switch (priority) {
    case 1:
      return { text: "高", color: "var(--color-error)" };
    case 2:
      return { text: "中", color: "var(--color-warning)" };
    case 3:
      return { text: "低", color: "var(--color-success)" };
    default:
      return { text: "中", color: "var(--color-warning)" };
  }
}

/**
 * 获取状态显示文本
 */
export function getStatusText(status: TaskStatus): string {
  switch (status) {
    case 'todo': return '待办';
    case 'doing': return '进行中';
    case 'done': return '完成';
    case 'blocked': return '阻塞';
    default: return '待办';
  }
}

/**
 * TaskItem 组件 - 任务卡片
 * 
 * @example
 * ```tsx
 * <TaskItem
 *   task={{
 *     id: '1',
 *     title: '完成任务',
 *     status: 'doing',
 *     priority: 1,
 *     plan_title: '计划A'
 *   }}
 *   onClick={(task) => console.log(task)}
 * />
 * 
 * <TaskItem
 *   task={task}
 *   showCheckbox
 *   onStatusChange={(id, status) => handleStatusChange(id, status)}
 * />
 * ```
 */
export function TaskItem({
  task,
  onClick,
  onStatusChange,
  showCheckbox = false,
  clickable = true,
  className = ''
}: TaskItemProps) {
  const priorityInfo = getPriorityInfo(task.priority);
  const router = useRouter();
  
  const handleClick = () => {
    if (clickable && onClick) {
      onClick(task);
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (onStatusChange) {
      const newStatus = e.target.checked ? 'done' : 'todo';
      onStatusChange(task.id, newStatus);
    }
  };

  // 根据优先级添加对应的CSS类
  const priorityClass = task.priority === 1 
    ? styles.priorityHigh 
    : task.priority === 2 
      ? styles.priorityMedium 
      : styles.priorityLow;

  const itemClasses = [
    styles.item,
    priorityClass,
    clickable && styles.clickable,
    className
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={itemClasses}
      onClick={handleClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e) => e.key === 'Enter' && handleClick() : undefined}
    >
      {showCheckbox && (
        <input
          type="checkbox"
          className={`${styles.checkbox} ${task.status === 'done' ? styles.checked : ''}`}
          checked={task.status === 'done'}
          onChange={handleCheckboxChange}
          onClick={(e) => e.stopPropagation()}
        />
      )}
      
      <div className={styles.content}>
        <div className={styles.title}>{task.title}</div>
        
        <div className={styles.meta}>
          {task.plan_title && (
            <span
              className={styles.plan}
              role="link"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                if (task.plan_id) router.push(`/plans/${task.plan_id}`);
              }}
              onKeyDown={(e) => {
                if ((e as any).key === 'Enter') {
                  e.stopPropagation();
                  if (task.plan_id) router.push(`/plans/${task.plan_id}`);
                }
              }}
            >
              {task.plan_title}
            </span>
          )}
          
          <span 
            className={styles.priority}
            style={{ backgroundColor: priorityInfo.color }}
          >
            {priorityInfo.text}
          </span>
          
          <span className={`${styles.status} ${styles[task.status]}`}>
            {getStatusText(task.status)}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * TaskList 组件 - 任务列表容器
 */
export interface TaskListProps {
  /** 任务列表 */
  tasks: TaskItemData[];
  /** 点击事件 */
  onTaskClick?: (task: TaskItemData) => void;
  /** 状态变化回调 */
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
  /** 是否显示复选框 */
  showCheckbox?: boolean;
  /** 空状态提示 */
  emptyText?: string;
  /** 额外的CSS类名 */
  className?: string;
}

/**
 * TaskList 组件 - 任务列表
 * 
 * @example
 * ```tsx
 * <TaskList
 *   tasks={tasks}
 *   onTaskClick={(task) => handleEdit(task)}
 *   emptyText="暂无任务"
 * />
 * ```
 */
export function TaskList({
  tasks,
  onTaskClick,
  onStatusChange,
  showCheckbox = false,
  emptyText = '暂无任务',
  className = ''
}: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className={`${styles.empty} ${className}`}>
        <p>{emptyText}</p>
      </div>
    );
  }

  return (
    <div className={`${styles.list} ${className}`}>
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onClick={onTaskClick}
          onStatusChange={onStatusChange}
          showCheckbox={showCheckbox}
        />
      ))}
    </div>
  );
}

export default TaskItem;
