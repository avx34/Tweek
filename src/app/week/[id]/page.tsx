"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams_ } from "../../../lib/next-shim";
import {
  findWeekByDate,
  fetchWeekWithPlans,
  fetchTasksByWeek,
  fetchWeeklyReview,
  updateWeek,
  updateTask,
  saveWeeklyReview,
  createTask,
  fetchPlansByWeek,
  fetchPlanWeeksByWeek,
  deletePlanWeek
} from "../../../lib/api";
import type { Task, WeekWithPlans, WeeklyReview, Plan, PlanWeek } from "../../../lib/types";
import { Card, Button, Input, TaskList } from "../../../components";
import { TaskEditForm } from "../../../widgets";
import type { TaskItemData } from "../../../components/TaskItem";

export default function WeekPage() {
  const params = useParams_();
  const router = useRouter();
  const [week, setWeek] = useState<WeekWithPlans | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [review, setReview] = useState<WeeklyReview | null>(null);
  const [_planWeeks, setPlanWeeks] = useState<PlanWeek[]>([]);
  const [allPlans, setAllPlans] = useState<Plan[]>([]);
  const [error, setError] = useState("");
  
  // 编辑状态
  const [editingWeek, setEditingWeek] = useState(false);
  const [editingReview, setEditingReview] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [_editingTaskTitle, setEditingTaskTitle] = useState("");
  const [_editingTaskPriority, setEditingTaskPriority] = useState<number>(2);
  const [_editingTaskStatus, setEditingTaskStatus] = useState<Task["status"]>("todo");
  
  // 表单状态
  const [weekName, setWeekName] = useState("");
  const [weekDescription, setWeekDescription] = useState("");
  const [savingWeek, setSavingWeek] = useState(false);
  
  // 任务表单
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPlanId, setNewTaskPlanId] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("2");
  const [savingTask, setSavingTask] = useState(false);
  
  // 回顾表单
  const [reviewForm, setReviewForm] = useState({
    score: "",
    wins: "",
    issues: "",
    learnings: "",
    next_actions: ""
  });
  const [savingReview, setSavingReview] = useState(false);

  const weekId = params?.id;

  // 加载数据
  useEffect(() => {
    if (!weekId) return;
    let mounted = true;
    const id = weekId as string;
    async function load() {
      try {
        const [weekData, taskData, reviewData, planWeeksData] = await Promise.all([
          fetchWeekWithPlans(id),
          fetchTasksByWeek(id),
          fetchWeeklyReview(id),
          fetchPlanWeeksByWeek(id)
        ]);
        
        if (!mounted) return;
        
        if (weekData) {
          setWeek(weekData);
          setWeekName(weekData.name);
          setWeekDescription(weekData.description);
          
          if (weekData.plans && weekData.plans.length > 0 && !newTaskPlanId) {
            setNewTaskPlanId(weekData.plans[0].id);
          }
        } else {
          setError("未找到该周");
        }
        
        const sortedTasks = taskData.sort((a, b) => a.priority - b.priority);
        setTasks(sortedTasks);
        setReview(reviewData);
        setPlanWeeks(planWeeksData);
        
        const plansByWeek = await fetchPlansByWeek(id);
        setAllPlans(plansByWeek);
        
        if (reviewData) {
          setReviewForm({
            score: reviewData.score?.toString() || "",
            wins: reviewData.wins || "",
            issues: reviewData.issues || "",
            learnings: reviewData.learnings || "",
            next_actions: reviewData.next_actions || ""
          });
        }
      } catch (e) {
        if (mounted) setError((e as Error).message);
      }
    }
    
    if (id && id !== "search") {
      load();
    }
    return () => { mounted = false; };
  }, [weekId]);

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

  // 保存周信息
  async function handleSaveWeek(e: React.FormEvent) {
    e.preventDefault();
    if (!week?.id) return;
    
    setSavingWeek(true);
    setError("");
    try {
      await updateWeek({
        weekId: week.id,
        name: weekName,
        description: weekDescription
      });
      
      const weekData = await fetchWeekWithPlans(week.id);
      if (weekData) {
        setWeek(weekData);
      }
      setEditingWeek(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingWeek(false);
    }
  }

  // 添加任务
  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!week?.id || !newTaskTitle.trim()) return;
    
    // 使用已加载的 allPlans，避免重复请求
    if (allPlans.length === 0) {
      setError("请先创建计划");
      return;
    }
    
    setSavingTask(true);
    setError("");
    try {
      await createTask({
        weekId: week.id,
        planId: newTaskPlanId || allPlans[0].id,
        title: newTaskTitle.trim(),
        priority: parseInt(newTaskPriority)
      });
      
      const tasksData = await fetchTasksByWeek(week.id);
      const sortedTasks = tasksData.sort((a, b) => a.priority - b.priority);
      setTasks(sortedTasks);
      setNewTaskTitle("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingTask(false);
    }
  }

  // 更新任务状态
  async function handleUpdateTaskStatus(taskId: string, status: Task["status"]) {
    setError("");
    try {
      await updateTask({ id: taskId, status: status });
      const tasksData = await fetchTasksByWeek(week!.id);
      const sortedTasks = tasksData.sort((a, b) => a.priority - b.priority);
      setTasks(sortedTasks);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // 更新任务信息 (未使用)
  // async function handleUpdateTask() {
  //   if (!editingTaskId) return;
  //   
  //   setError("");
  //   try {
  //     await updateTask({
  //       id: editingTaskId,
  //       title: editingTaskTitle,
  //       priority: editingTaskPriority
  //     });
  //     const tasksData = await fetchTasksByWeek(week!.id);
  //     const sortedTasks = tasksData.sort((a, b) => a.priority - b.priority);
  //     setTasks(sortedTasks);
  //     cancelEditTask();
  //   } catch (e) {
  //     setError((e as Error).message);
  //   }
  // }

  // 删除计划关联
  async function handleRemovePlan(planId: string) {
    if (!week?.id || !confirm("确定要将该计划从周中移除吗？这将同时删除该周中与该计划关联的任务。")) return;
    
    setError("");
    try {
      await deletePlanWeek(planId, week.id);
      
      // 刷新数据
      const [weekData, taskData] = await Promise.all([
        fetchWeekWithPlans(week.id),
        fetchTasksByWeek(week.id)
      ]);
      
      if (weekData) {
        setWeek(weekData);
      }
      const sortedTasks = taskData.sort((a, b) => a.priority - b.priority);
      setTasks(sortedTasks);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // 保存周回顾
  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!week?.id) return;
    
    setSavingReview(true);
    setError("");
    try {
      const saved = await saveWeeklyReview({
        weekId: week.id,
        score: reviewForm.score ? Number(reviewForm.score) : null,
        wins: reviewForm.wins,
        issues: reviewForm.issues,
        learnings: reviewForm.learnings,
        nextActions: reviewForm.next_actions
      });
      setReview(saved);
      setEditingReview(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingReview(false);
    }
  }

  const isWeekInPlan = week?.plans && week.plans.length > 0;

  // 日期搜索状态
  const [searchDate, setSearchDate] = useState("");
  const [searching, setSearching] = useState(false);

  async function handleSearchWeek(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!searchDate.trim()) return;
    
    setSearching(true);
    setError("");
    try {
      const foundWeek = await findWeekByDate({ date: searchDate });
      if (foundWeek) {
        router.push(`/week/${foundWeek.id}`);
      } else {
        setError(`未找到日期为 ${searchDate} 的周。`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSearching(false);
    }
  }

  // 转换Task为TaskItemData
  const convertToTaskItemData = (task: Task): TaskItemData => ({
    id: task.id,
    title: task.title,
    status: task.status as any,
    priority: task.priority as any,
    plan_id: task.plan_id,
    plan_title: task.plan_title
  });

  return (
    <div className="grid gap-lg p-lg">
      {/* 页面标题和日期搜索 */}
      <div>
        <div className="kicker">周详情</div>
        <div className="flex justify-between items-center mb-sm">
          <h1>{week ? `${week.name}` : "加载中..."}</h1>
          {/* <h3>{week ? `第${week.week_number}周`:""}</h3> */}
          <div className="flex gap-sm items-center">
            <Input
              type="date"
              value={searchDate}
              onChange={setSearchDate}
            />
            <Button 
              size="small"
              onClick={() => handleSearchWeek()}
              disabled={searching || !searchDate}
            >
              {searching ? "跳转中..." : "跳转"}
            </Button>
          </div>
        </div>
        {week && <p className="muted text-sm">{week.absolute_date}</p>}
        {!isWeekInPlan && (
          <div className="bg-warning p-sm rounded-md mb-sm">
            <span>⚠️ 本周不在任何计划中</span>
          </div>
        )}
        <p className="muted text-xs">输入日期可跳转到其他周</p>
      </div>

      {/* 周信息 */}
      <Card>
        <div className="flex justify-between items-center mb-md">
          <h2 className="m-0">周信息</h2>
          <div className="flex gap-sm">
            {!isWeekInPlan && <span className="badge">未在计划中</span>}
            <Button size="small" variant="outline" onClick={() => setEditingWeek(!editingWeek)}>
              {editingWeek ? "取消" : "编辑"}
            </Button>
          </div>
        </div>

        {editingWeek ? (
          <form onSubmit={handleSaveWeek}>
            <div className="flex flex-col gap-md">
              <Input
                placeholder="周名称"
                value={weekName}
                onChange={setWeekName}
              />
              <Input
                placeholder="周描述"
                value={weekDescription}
                onChange={setWeekDescription}
                multiline
                rows={2}
              />
              <Button type="submit" disabled={savingWeek}>
                {savingWeek ? "保存中..." : "保存"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-xs">
            <p><strong>名称：</strong>{week?.name || "-"}</p>
            <p><strong>描述：</strong>{week?.description || "-"}</p>
            <p><strong>日期：</strong>{week?.absolute_date || "-"}</p>
            <p><strong>序号：</strong>第{week?.week_number || "-"}周</p>
            {isWeekInPlan && (
              <div className="flex flex-col gap-sm mt-sm">
                <strong>关联计划：</strong>
                <div className="flex flex-col gap-sm mt-sm">
                  {week?.plans?.map((plan) => (
                    <Card 
                      key={plan.id} 
                      clickable 
                      onClick={() => router.push(`/plans/${plan.id}`)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex flex-col gap-xs">
                          <strong>{plan.title}</strong>
                          {plan.description && <span className="text-sm muted">{plan.description}</span>}
                        </div>
                        <div className="flex gap-sm items-center">
                          <Button
                            size="small"
                            variant="text"
                            onClick={(e) => { e.stopPropagation(); handleRemovePlan(plan.id); }}
                          >
                            移除
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* 任务列表 */}
      <Card fullWidth>
        <h2 className="mb-md">任务列表</h2>

        {/* 新建任务表单 */}
        {editingTaskId === null ? (
          <form onSubmit={handleAddTask} className="mb-lg">
            <div className="flex gap-sm items-center">
              <Input
                placeholder="任务标题"
                value={newTaskTitle}
                onChange={setNewTaskTitle}
                className="flex-1"
              />
              {isWeekInPlan && (
                <select 
                  className="input"
                  value={newTaskPlanId}
                  onChange={(e) => setNewTaskPlanId(e.target.value)}
                  style={{ width: '150px' }}
                >
                  {week?.plans?.map(plan => (
                    <option key={plan.id} value={plan.id}>{plan.title}</option>
                  ))}
                </select>
              )}
              <select 
                className="input"
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value)}
                style={{ width: '100px' }}
              >
                <option value="1">高</option>
                <option value="2">中</option>
                <option value="3">低</option>
              </select>
              <Button type="submit" disabled={savingTask}>
                {savingTask ? "保存中..." : "添加"}
              </Button>
            </div>
          </form>
        ) : null}

        {tasks.length > 0 ? (
          <TaskList
            tasks={tasks.map(convertToTaskItemData)}
            onTaskClick={(task) => {
              const originalTask = tasks.find(t => t.id === task.id);
              if (originalTask) startEditTask(originalTask);
            }}
          />
        ) : (
          <p className="muted">暂无任务</p>
        )}
      </Card>

      {/* 周回顾 */}
      <Card>
        <div className="flex justify-between items-center mb-md">
          <h2 className="m-0">周回顾</h2>
          <Button size="small" variant="outline" onClick={() => setEditingReview(!editingReview)}>
            {editingReview ? "取消" : "编辑"}
          </Button>
        </div>

        {review && !editingReview ? (
          <div className="flex flex-col gap-sm">
            {review.score && <p><strong>评分：</strong>{review.score}/10</p>}
            {review.wins && <p><strong>成就：</strong>{review.wins}</p>}
            {review.issues && <p><strong>问题：</strong>{review.issues}</p>}
            {review.learnings && <p><strong>学习：</strong>{review.learnings}</p>}
            {review.next_actions && <p><strong>下一步：</strong>{review.next_actions}</p>}
          </div>
        ) : editingReview ? (
          <form onSubmit={handleSaveReview}>
            <div className="flex flex-col gap-md">
              <Input
                type="number"
                placeholder="评分 (1-10)"
                value={reviewForm.score}
                onChange={(val) => setReviewForm((f) => ({ ...f, score: val as string }))}
              />
              <Input
                placeholder="成就"
                value={reviewForm.wins}
                onChange={(val) => setReviewForm((f) => ({ ...f, wins: val as string }))}
                multiline
                rows={2}
              />
              <Input
                placeholder="问题"
                value={reviewForm.issues}
                onChange={(val) => setReviewForm((f) => ({ ...f, issues: val as string }))}
                multiline
                rows={2}
              />
              <Input
                placeholder="学习"
                value={reviewForm.learnings}
                onChange={(val) => setReviewForm((f) => ({ ...f, learnings: val as string }))}
                multiline
                rows={2}
              />
              <Input
                placeholder="下一步"
                value={reviewForm.next_actions}
                onChange={(val) => setReviewForm((f) => ({ ...f, next_actions: val as string }))}
                multiline
                rows={2}
              />
              <Button type="submit" disabled={savingReview}>
                {savingReview ? "保存中..." : "保存"}
              </Button>
            </div>
          </form>
        ) : (
          <p className="muted">暂无回顾</p>
        )}
      </Card>

      {/* 任务编辑模态框 */}
      <TaskEditForm
        open={!!editingTaskId}
        task={tasks.find(t => t.id === editingTaskId) || null}
        onClose={cancelEditTask}
        onSave={async (data) => {
          if (!editingTaskId) return;
          setError("");
          try {
            await updateTask({
              id: editingTaskId,
              title: data.title,
              priority: data.priority
            });
            const tasksData = await fetchTasksByWeek(week!.id);
            const sortedTasks = tasksData.sort((a, b) => a.priority - b.priority);
            setTasks(sortedTasks);
            cancelEditTask();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
        onStatusChange={handleUpdateTaskStatus}
      />

      {error && <p className="text-error">{error}</p>}
    </div>
  );
}
