"use client";

import { useState, useEffect } from "react";
import { Button, Input, Modal } from "../components";
import type { Task } from "../lib/types";

interface TaskEditFormProps {
  open: boolean;
  task: Task | null;
  onClose: () => void;
  onSave: (data: { title: string; priority: number; status: Task["status"] }) => void;
  onStatusChange?: (taskId: string, status: Task["status"]) => void;
}

export default function TaskEditForm({ open, task, onClose, onSave, onStatusChange }: TaskEditFormProps) {
  const [title, setTitle] = useState(task?.title || "");
  const [priority, setPriority] = useState<number>(task?.priority || 2);
  const [status, setStatus] = useState<Task["status"]>(task?.status || "todo");

  // 当task变化时更新表单状态
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setPriority(task.priority);
      setStatus(task.status);
    } else {
      setTitle("");
      setPriority(2);
      setStatus("todo");
    }
  }, [task]);

  function handleSave() {
    onSave({ title, priority, status });
  }

  function handleStatusChange(newStatus: Task["status"]) {
    setStatus(newStatus);
    if (onStatusChange && task) {
      onStatusChange(task.id, newStatus);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="编辑任务"
      footer={
        <>
          <Button variant="text" onClick={onClose}>取消</Button>
          <Button onClick={handleSave}>保存</Button>
        </>
      }
    >
      <div className="flex flex-col gap-md">
        <Input
          label="任务标题"
          value={title}
          onChange={setTitle}
          autoFocus
        />
        
        {/* 优先级下拉选择 */}
        <div>
          <label className="block text-sm mb-xs" style={{ color: 'var(--color-muted)' }}>优先级</label>
          <select
            className="input"
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value))}
          >
            <option value={1}>高</option>
            <option value={2}>中</option>
            <option value={3}>低</option>
          </select>
        </div>
        
        {/* 状态下拉选择 */}
        <div>
          <label className="block text-sm mb-xs" style={{ color: 'var(--color-muted)' }}>完成情况</label>
          <select
            className="input"
            value={status}
            onChange={(e) => handleStatusChange(e.target.value as Task["status"])}
          >
            <option value="todo">待办</option>
            <option value="doing">进行中</option>
            <option value="done">完成</option>
            <option value="blocked">受阻</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}
