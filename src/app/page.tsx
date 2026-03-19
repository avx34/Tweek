"use client";

import { useEffect, useState } from "react";
import { useRouter } from "../lib/next-shim";
import { fetchCurrentPlan, fetchCurrentWeekTasks, fetchCurrentWeekPlans, updateTask } from "../lib/api";
import type { Plan, Task } from "../lib/types";
import { Card, Button, TaskList } from "../components";
import { TaskEditForm } from "../widgets";
import type { TaskItemData } from "../components/TaskItem";

export default function DashboardPage() {
  const [_plan, setPlan] = useState<Plan | null>(null);
  const [currentWeekPlans, setCurrentWeekPlans] = useState<Plan[]>([]);
  const [thisWeekTasks, setThisWeekTasks] = useState<Task[]>([]);
  const [_error, setError] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [_editingTaskTitle, setEditingTaskTitle] = useState("");
  const [_editingTaskPriority, setEditingTaskPriority] = useState<number>(2);
  const [_editingTaskStatus, setEditingTaskStatus] = useState<Task["status"]>("todo");

  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [current, weekPlans] = await Promise.all([
          fetchCurrentPlan(),
          fetchCurrentWeekPlans()
        ]);
        if (!mounted) return;
        setPlan(current);
        setCurrentWeekPlans(weekPlans);
        
        if (current) {
          const weekTaskList = await fetchCurrentWeekTasks();
          if (!mounted) return;
          const sortedWeekTasks = weekTaskList.sort((a: Task, b: Task) => a.priority - b.priority);
          setThisWeekTasks(sortedWeekTasks);
        }
      } catch (e) {
        if (mounted) setError((e as Error).message);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // 开始编辑任务
  function startEditTask(task: Task) {
    setEditingTaskId(task.id);
    setEditingTaskTitle(task.title);
    setEditingTaskPriority(task.priority);
    setEditingTaskStatus(task.status);
  }

  // 取消编辑任务
  function cancelEditTask() {
    setEditingTaskId(null);
    setEditingTaskTitle("");
    setEditingTaskPriority(2);
    setEditingTaskStatus("todo");
  }

  // 更新任务状态
  async function handleUpdateTaskStatus(taskId: string, newStatus: Task["status"]) {
    setError("");
    try {
      await updateTask({
        id: taskId,
        status: newStatus
      });
      // 重新加载并排序任务
      const [weekTaskList, weekPlans] = await Promise.all([
        fetchCurrentWeekTasks(),
        fetchCurrentWeekPlans()
      ]);
      const sortedWeekTasks = weekTaskList.sort((a: Task, b: Task) => a.priority - b.priority);
      setThisWeekTasks(sortedWeekTasks);
      setCurrentWeekPlans(weekPlans);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // 获取今天的日期
  const today = new Date();
  const todayFormatted = today.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  // 转换Task为TaskItemData格式
  const convertToTaskItemData = (task: Task): TaskItemData => ({
    id: task.id,
    title: task.title,
    status: task.status as any,
    priority: task.priority as any,
    plan_title: task.plan_title
  });

  return (
    <div className="grid gap-lg p-lg">
      {/* 顶部：今天日期 */}
      <div>
        <div className="kicker">今天</div>
        <h1>{todayFormatted}</h1>
      </div>
      
      {/* 主要区域：两列布局 */}
      <div className="grid grid-cols-2 gap-lg">
        {/* 左列：本周任务 */}
        <Card fullWidth>
          <h2 className="mb-md">本周任务</h2>
          {thisWeekTasks.length > 0 ? (
            <TaskList
              tasks={thisWeekTasks.map(convertToTaskItemData)}
              onTaskClick={(task) => {
                const originalTask = thisWeekTasks.find(t => t.id === task.id);
                if (originalTask) startEditTask(originalTask);
              }}
              emptyText="本周暂无任务"
            />
          ) : (
            <div className="text-center p-lg">
              <p className="muted mb-sm">本周暂无任务</p>
              <p className="muted text-sm">创建计划以生成周度任务</p>
            </div>
          )}
        </Card>
        
        {/* 右列：进行中的计划 */}
        <Card fullWidth>
          <h2 className="mb-md">本周计划</h2>
          {currentWeekPlans.length > 0 ? (
            <div className="flex flex-col gap-md">
              {currentWeekPlans.map((p) => (
                <Card 
                  key={p.id} 
                  clickable
                  onClick={() => router.push(`/plans/${p.id}`)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <strong>{p.title}</strong>
                      {p.description && (
                        <p className="muted text-sm">{p.description}</p>
                      )}
                      <p className="text-xs muted mt-xs">
                        开始日期: {p.start_date}
                      </p>
                    </div>
                    <span className="badge">查看</span>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center p-lg">
              <p className="muted mb-sm">本周暂无关联计划</p>
              <Button size="small" onClick={() => router.push('/plans')}>
                创建计划
              </Button>
            </div>
          )}
        </Card>
      </div>
      
      {/* 任务编辑模态框 */}
      <TaskEditForm
        open={!!editingTaskId}
        task={thisWeekTasks.find(t => t.id === editingTaskId) || null}
        onClose={cancelEditTask}
        onSave={async (data) => {
          if (!editingTaskId) return;
          setError("");
          try {
            await updateTask({
              id: editingTaskId,
              title: data.title,
              priority: data.priority,
              status: data.status
            });
            const [weekTaskList, weekPlans] = await Promise.all([
              fetchCurrentWeekTasks(),
              fetchCurrentWeekPlans()
            ]);
            const sortedWeekTasks = weekTaskList.sort((a: Task, b: Task) => a.priority - b.priority);
            setThisWeekTasks(sortedWeekTasks);
            setCurrentWeekPlans(weekPlans);
            cancelEditTask();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
        onStatusChange={handleUpdateTaskStatus}
      />
    </div>
  );
}
