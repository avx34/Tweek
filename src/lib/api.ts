// Tweek应用API函数（新架构版本）
// 使用方法：在组件中导入需要的函数，例如：import { fetchVisions } from '../lib/api'

import { getSupabaseBrowserClient } from "./supabase-browser";
import type { 
  Vision, Plan, KeyResult, Week, WeekWithPlans, Task, WeeklyReview,
  CreateVisionInput, CreatePlanInput, CreateKeyResultInput,
  CreateTaskInput, UpdateTaskInput, UpdateTaskStatusInput, UpdateKeyResultInput,
  UpdateWeekInput, SaveWeeklyReviewInput, FindWeekByDateInput, PlanWeek,
  UpdatePlanInput
} from "./types";

// Supabase客户端
function supabase() {
  return getSupabaseBrowserClient();
}

// ========== 缓存层 ==========

// 用户ID缓存 - 避免每次API调用都获取用户
let cachedUserId: string | null = null;

// 请求缓存 - 避免重复请求
const requestCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5000; // 缓存5秒

function getCached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = requestCache.get(key);
  const now = Date.now();
  
  if (cached && now - cached.timestamp < CACHE_TTL) {
    return Promise.resolve(cached.data);
  }
  
  return fetcher().then(data => {
    requestCache.set(key, { data, timestamp: now });
    return data;
  });
}

function invalidateCache(pattern?: string): void {
  if (!pattern) {
    requestCache.clear();
    return;
  }
  // 清除匹配模式的缓存
  for (const key of requestCache.keys()) {
    if (key.includes(pattern)) {
      requestCache.delete(key);
    }
  }
}

// 获取当前用户ID（带缓存）
async function getUserId(): Promise<string> {
  if (cachedUserId) return cachedUserId;
  
  const { data } = await supabase().auth.getUser();
  if (!data.user?.id) throw new Error("请先登录");
  
  cachedUserId = data.user.id;
  return cachedUserId;
}

// 清除用户缓存（用于登出时）
export function clearUserCache(): void {
  cachedUserId = null;
  requestCache.clear();
}

// ========== 读取函数 ==========

// 获取所有愿景（带缓存）
export async function fetchVisions(): Promise<Vision[]> {
  return getCached('visions', async () => {
    const { data } = await supabase()
      .from("visions")
      .select("id,horizon,title,description,tags,created_at,updated_at")
      .order("created_at", { ascending: true });
    return (data ?? []) as Vision[];
  });
}

// 获取所有计划（带缓存）
export async function fetchPlans(): Promise<Plan[]> {
  return getCached('plans', async () => {
    const { data } = await supabase()
      .from("plans")
      .select("id,title,description,start_date,duration_weeks,created_at,updated_at")
      .order("created_at", { ascending: false });
    return (data ?? []) as Plan[];
  });
}

// 获取单个计划（带缓存）
export async function fetchPlan(planId: string): Promise<Plan | null> {
  return getCached(`plan:${planId}`, async () => {
    const { data } = await supabase()
      .from("plans")
      .select("id,title,description,start_date,duration_weeks,created_at,updated_at")
      .eq("id", planId)
      .maybeSingle();
    return data as Plan | null;
  });
}

// 获取计划详情（包含关键结果和周）
export async function fetchPlanWithDetails(planId: string) {
  const [plan, keyResults, weeks] = await Promise.all([
    fetchPlan(planId),
    fetchKeyResultsByPlan(planId),
    fetchWeeksByPlan(planId)
  ]);
  
  if (!plan) return null;
  
  return {
    ...plan,
    key_results: keyResults,
    weeks: weeks
  };
}

// 获取计划的关键结果
export async function fetchKeyResultsByPlan(planId: string): Promise<KeyResult[]> {
  const { data } = await supabase()
    .from("key_results")
    .select("id,plan_id,title,target_value,current_value,unit,created_at,updated_at")
    .eq("plan_id", planId)
    .order("created_at", { ascending: true });
  return (data ?? []) as KeyResult[];
}

// 获取计划关联的所有周
export async function fetchWeeksByPlan(planId: string): Promise<Week[]> {
  const ownerId = await getUserId();
  const { data } = await supabase()
    .from("plan_weeks")
    .select("week_id")
    .eq("plan_id", planId)
    .eq("owner_id", ownerId);
  
  if (!data || data.length === 0) return [];
  
  const weekIds = data.map(pw => pw.week_id);
  const { data: weeksData } = await supabase()
    .from("weeks")
    .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
    .in("id", weekIds)
    .order("absolute_date", { ascending: true });
  
  return (weeksData ?? []) as Week[];
}

// 获取周关联的所有计划
export async function fetchPlansByWeek(weekId: string): Promise<Plan[]> {
  const ownerId = await getUserId();
  const { data } = await supabase()
    .from("plan_weeks")
    .select("plan_id")
    .eq("week_id", weekId)
    .eq("owner_id", ownerId);
  
  if (!data || data.length === 0) return [];
  
  const planIds = data.map(pw => pw.plan_id);
  const { data: plansData } = await supabase()
    .from("plans")
    .select("id,owner_id,title,description,start_date,duration_weeks,created_at,updated_at")
    .in("id", planIds)
    .order("start_date", { ascending: false });
  
  return (plansData ?? []) as Plan[];
}

// 获取周的plan-week关联记录
export async function fetchPlanWeeksByWeek(weekId: string): Promise<PlanWeek[]> {
  const ownerId = await getUserId();
  const { data } = await supabase()
    .from("plan_weeks")
    .select("id,plan_id,week_id,owner_id,created_at")
    .eq("week_id", weekId)
    .eq("owner_id", ownerId);
  
  return (data ?? []) as PlanWeek[];
}

// 计算给定日期的周一
function getMondayOfWeek(dateString: string): string {
  const date = new Date(dateString);
  const day = date.getDay(); // 0=周日, 1=周一, ..., 6=周六
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // 调整到周一
  date.setDate(diff);
  return date.toISOString().split('T')[0];
}

// 根据日期查找周（自动找到周一）
export async function findWeekByDate(input: FindWeekByDateInput): Promise<Week | null> {
  const ownerId = await getUserId();
  const mondayDate = getMondayOfWeek(input.date);
  
  const { data } = await supabase()
    .from("weeks")
    .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
    .eq("owner_id", ownerId)
    .eq("absolute_date", mondayDate)
    .maybeSingle();
  return data as Week | null;
}

// 使用数据库函数查找周（替代方案，如果数据库函数可用）
export async function findWeekByDateRPC(input: FindWeekByDateInput): Promise<Week | null> {
  const ownerId = await getUserId();
  
  try {
    const { data } = await supabase()
      .rpc('find_week_by_any_date', {
        input_date: input.date,
        user_id: ownerId
      });
    return data as Week | null;
  } catch (error) {
    // 如果数据库函数不存在，回退到客户端计算
    console.warn('Database function not available, using client-side calculation:', error);
    return findWeekByDate(input);
  }
}

// 根据ID获取单个周（带缓存）
export async function fetchWeek(weekId: string): Promise<Week | null> {
  return getCached(`week:${weekId}`, async () => {
    const { data } = await supabase()
      .from("weeks")
      .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
      .eq("id", weekId)
      .maybeSingle();
    return data as Week | null;
  });
}

// 获取周详情（包含计划信息）
export async function fetchWeekWithPlans(weekId: string): Promise<WeekWithPlans | null> {
  const [week, plans] = await Promise.all([
    fetchWeek(weekId),
    fetchPlansByWeek(weekId)
  ]);
  
  if (!week) return null;
  
  return {
    ...week,
    plan_ids: plans.map(p => p.id),
    plan_titles: plans.map(p => p.title),
    plans
  };
}

// 获取周的任务（包含计划标题）
export async function fetchTasksByWeek(weekId: string): Promise<Task[]> {
  const { data: tasksData } = await supabase()
    .from("tasks")
    .select("id,week_id,plan_id,plan_week_id,title,status,priority,due_date,sort_order,reflection,created_at,updated_at")
    .eq("week_id", weekId)
    .order("sort_order", { ascending: true });
  
  if (!tasksData || tasksData.length === 0) return [];
  
  // 获取所有相关的计划信息
  const planIds = [...new Set(tasksData.map(task => task.plan_id))];
  const { data: plansData } = await supabase()
    .from("plans")
    .select("id,title")
    .in("id", planIds);
  
  const planTitles = new Map();
  plansData?.forEach(plan => {
    planTitles.set(plan.id, plan.title);
  });
  
  // 合并计划标题到任务中
  return tasksData.map(task => ({
    ...task,
    plan_title: planTitles.get(task.plan_id) || 'Unknown Plan'
  })) as Task[];
}

// 获取未完成任务（包含待办和进行中）
export async function fetchOpenTasks(limit = 5): Promise<Task[]> {
  const { data } = await supabase()
    .from("tasks")
    .select("id,week_id,plan_id,title,status,priority,due_date,sort_order,reflection,created_at,updated_at")
    .in("status", ["todo", "doing"])
    .order("priority", { ascending: true })
    .limit(limit);
  return (data ?? []) as Task[];
}

// 获取进行中任务（专门用于Dashboard）
export async function fetchDoingTasks(limit = 5): Promise<Task[]> {
  const { data } = await supabase()
    .from("tasks")
    .select("id,week_id,plan_id,title,status,priority,due_date,sort_order,reflection,created_at,updated_at")
    .eq("status", "doing")  // 只获取进行中状态
    .order("priority", { ascending: true })
    .limit(limit);
  return (data ?? []) as Task[];
}

// 获取周回顾
export async function fetchWeeklyReview(weekId: string): Promise<WeeklyReview | null> {
  const { data } = await supabase()
    .from("weekly_reviews")
    .select("id,week_id,score,wins,issues,learnings,next_actions,created_at,updated_at")
    .eq("week_id", weekId)
    .maybeSingle();
  return data as WeeklyReview | null;
}

// 获取当前计划（带缓存）
export async function fetchCurrentPlan(): Promise<Plan | null> {
  return getCached('currentPlan', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await supabase()
      .from("plans")
      .select("id,title,description,start_date,duration_weeks,created_at,updated_at")
      .lte("start_date", today)
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle();
    return data as Plan | null;
  });
}

// 获取本周的任务
export async function fetchCurrentWeekTasks(): Promise<Task[]> {
  const today = new Date().toISOString().split('T')[0];
  const currentWeek = await findWeekByDate({ date: today });
  
  if (!currentWeek) return [];
  
  return fetchTasksByWeek(currentWeek.id);
}

// 获取当前周关联的所有计划
export async function fetchCurrentWeekPlans(): Promise<Plan[]> {
  const today = new Date().toISOString().split('T')[0];
  const currentWeek = await findWeekByDate({ date: today });
  
  if (!currentWeek) return [];
  
  return fetchPlansByWeek(currentWeek.id);
}

// ========== 写入函数 ==========

// 创建愿景
export async function createVision(input: CreateVisionInput): Promise<Vision> {
  const ownerId = await getUserId();
  const { data } = await supabase()
    .from("visions")
    .insert({
      owner_id: ownerId,
      horizon: input.horizon,
      title: input.title,
      description: input.description ?? ""
    })
    .select("id,horizon,title,description,tags,created_at,updated_at")
    .single();
  
  invalidateCache('visions');
  return data as Vision;
}

// 创建计划（会自动创建周，开始日期调整为周一）
export async function createPlan(input: CreatePlanInput): Promise<Plan> {
  const ownerId = await getUserId();
  
  // 将开始日期调整为周一
  const mondayStartDate = getMondayOfWeek(input.startDate);
  
  const { data } = await supabase()
    .from("plans")
    .insert({
      owner_id: ownerId,
      title: input.title,
      description: input.description ?? "",
      start_date: mondayStartDate, // 使用调整后的周一日期
      duration_weeks: input.durationWeeks
    })
    .select("id,title,description,start_date,duration_weeks,created_at,updated_at")
    .single();
  
  invalidateCache('plans');
  invalidateCache('currentPlan');
  return data as Plan;
}

// 创建关键结果
export async function createKeyResult(input: CreateKeyResultInput): Promise<KeyResult> {
  const ownerId = await getUserId();
  const { data } = await supabase()
    .from("key_results")
    .insert({
      plan_id: input.planId,
      owner_id: ownerId,
      title: input.title,
      target_value: input.targetValue ?? null,
      current_value: 0,
      unit: input.unit ?? ""
    })
    .select("id,plan_id,title,target_value,current_value,unit,created_at,updated_at")
    .single();
  return data as KeyResult;
}

// 更新关键结果
export async function updateKeyResult(input: UpdateKeyResultInput): Promise<KeyResult> {
  const updateData: any = {};
  if (input.title !== undefined) updateData.title = input.title;
  if (input.target_value !== undefined) updateData.target_value = input.target_value;
  if (input.current_value !== undefined) updateData.current_value = input.current_value;
  if (input.unit !== undefined) updateData.unit = input.unit;
  
  const { data } = await supabase()
    .from("key_results")
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq("id", input.id)
    .select("id,plan_id,title,target_value,current_value,unit,created_at,updated_at")
    .single();
  return data as KeyResult;
}

// 删除关键结果
export async function deleteKeyResult(id: string): Promise<void> {
  const { error } = await supabase()
    .from("key_results")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// 创建任务（必须关联到plan）
export async function createTask(input: CreateTaskInput): Promise<Task> {
  const ownerId = await getUserId();
  
  // 查找或创建plan-week关联
  let planWeekId = input.planWeekId;
  if (!planWeekId) {
    // 查找现有的plan-week关联
    const { data: existing } = await supabase()
      .from("plan_weeks")
      .select("id")
      .eq("plan_id", input.planId)
      .eq("week_id", input.weekId)
      .eq("owner_id", ownerId)
      .maybeSingle();
    
    if (existing) {
      planWeekId = existing.id as string;
    } else {
      // 创建新的plan-week关联
      const { data: newPlanWeek } = await supabase()
        .from("plan_weeks")
        .insert({
          plan_id: input.planId,
          week_id: input.weekId,
          owner_id: ownerId
        })
        .select("id")
        .single();
      
      if (newPlanWeek) {
        planWeekId = (newPlanWeek as any).id as string;
      }
    }
  }
  
  const { data } = await supabase()
    .from("tasks")
    .insert({
      week_id: input.weekId,
      plan_id: input.planId,
      plan_week_id: planWeekId,
      owner_id: ownerId,
      title: input.title,
      status: "todo",
      priority: input.priority ?? 2
    })
    .select("id,week_id,plan_id,plan_week_id,title,status,priority,due_date,sort_order,reflection,created_at,updated_at")
    .single();
  return data as Task;
}

// 更新vision
export async function updateVision(input: { id: string; title: string; description: string; horizon: "long" | "mid" | "short" }): Promise<Vision> {
  const { data } = await supabase()
    .from("visions")
    .update({ 
      title: input.title,
      description: input.description,
      horizon: input.horizon,
      updated_at: new Date().toISOString()
    })
    .eq("id", input.id)
    .select("id,horizon,title,description,tags,created_at,updated_at")
    .single();
  return data as Vision;
}

// 删除vision
export async function deleteVision(id: string): Promise<void> {
  const { error } = await supabase()
    .from("visions")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// 更新任务状态
export async function updateTaskStatus(input: UpdateTaskStatusInput): Promise<Task> {
  const { data } = await supabase()
    .from("tasks")
    .update({ status: input.status })
    .eq("id", input.taskId)
    .select("id,week_id,plan_id,plan_week_id,title,status,priority,due_date,sort_order,reflection,created_at,updated_at")
    .single();
  return data as Task;
}

// 更新任务（标题、状态、优先级）
export async function updateTask(input: UpdateTaskInput): Promise<Task> {
  const updateData: any = {};
  if (input.title !== undefined) updateData.title = input.title;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.priority !== undefined) updateData.priority = input.priority;
  
  const { data } = await supabase()
    .from("tasks")
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq("id", input.id)
    .select("id,week_id,plan_id,plan_week_id,title,status,priority,due_date,sort_order,reflection,created_at,updated_at")
    .single();
  return data as Task;
}

// 更新周信息
export async function updateWeek(input: UpdateWeekInput): Promise<Week> {
  const updateData: any = {};
  if (input.name !== undefined) updateData.name = input.name;
  if (input.description !== undefined) updateData.description = input.description;
  
  const { data } = await supabase()
    .from("weeks")
    .update(updateData)
    .eq("id", input.weekId)
    .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
    .single();
  return data as Week;
}

// 保存周回顾
export async function saveWeeklyReview(input: SaveWeeklyReviewInput): Promise<WeeklyReview> {
  const ownerId = await getUserId();
  const existing = await fetchWeeklyReview(input.weekId);

  if (existing) {
    const { data } = await supabase()
      .from("weekly_reviews")
      .update({
        score: input.score,
        wins: input.wins,
        issues: input.issues,
        learnings: input.learnings,
        next_actions: input.nextActions
      })
      .eq("id", existing.id)
      .select("id,week_id,score,wins,issues,learnings,next_actions,created_at,updated_at")
      .single();
    return data as WeeklyReview;
  }

  const { data } = await supabase()
    .from("weekly_reviews")
    .insert({
      owner_id: ownerId,
      week_id: input.weekId,
      score: input.score,
      wins: input.wins,
      issues: input.issues,
      learnings: input.learnings,
      next_actions: input.nextActions
    })
    .select("id,week_id,score,wins,issues,learnings,next_actions,created_at,updated_at")
    .single();
  return data as WeeklyReview;
}

// 删除计划
export async function deletePlan(planId: string): Promise<void> {
  const { error } = await supabase()
    .from("plans")
    .delete()
    .eq("id", planId);
  if (error) throw error;
}

// 更新计划
export async function updatePlan(input: UpdatePlanInput): Promise<Plan> {
  const updateData: any = {};
  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  
  const { data } = await supabase()
    .from("plans")
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq("id", input.id)
    .select("id,title,description,start_date,duration_weeks,created_at,updated_at")
    .single();
  
  invalidateCache('plans');
  invalidateCache(`plan:${input.id}`);
  invalidateCache('currentPlan');
  return data as Plan;
}

// ========== 辅助函数 ==========

// 获取用户的所有周（带缓存）
export async function fetchAllWeeks(): Promise<Week[]> {
  return getCached('allWeeks', async () => {
    const ownerId = await getUserId();
    const { data } = await supabase()
      .from("weeks")
      .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
      .eq("owner_id", ownerId)
      .order("absolute_date", { ascending: true });
    return (data ?? []) as Week[];
  });
}

// 创建plan-week关联
export async function createPlanWeek(planId: string, weekId: string): Promise<PlanWeek> {
  const ownerId = await getUserId();
  const { data } = await supabase()
    .from("plan_weeks")
    .insert({
      plan_id: planId,
      week_id: weekId,
      owner_id: ownerId
    })
    .select("id,plan_id,week_id,owner_id,created_at")
    .single();
  return data as PlanWeek;
}

// 删除plan-week关联
export async function deletePlanWeek(planId: string, weekId: string): Promise<void> {
  const ownerId = await getUserId();
  
  // 1. 先删除关联了该plan-week的任务
  const { data: planWeekData } = await supabase()
    .from("plan_weeks")
    .select("id")
    .eq("plan_id", planId)
    .eq("week_id", weekId)
    .eq("owner_id", ownerId)
    .maybeSingle() as { data: { id: string } | null };
  
  if (planWeekData) {
    // 删除关联的任务
    await supabase()
      .from("tasks")
      .delete()
      .eq("plan_week_id", planWeekData.id);
  }
  
  // 2. 删除plan-week关联
  const { error } = await supabase()
    .from("plan_weeks")
    .delete()
    .eq("plan_id", planId)
    .eq("week_id", weekId)
    .eq("owner_id", ownerId);
  
  if (error) throw error;
}

// 获取计划当前关联的周数
export async function getPlanWeekCount(planId: string): Promise<number> {
  const ownerId = await getUserId();
  const { count } = await supabase()
    .from("plan_weeks")
    .select("*", { count: 'exact', head: true })
    .eq("plan_id", planId)
    .eq("owner_id", ownerId);
  
  return count ?? 0;
}

// 创建新周并关联到计划
export async function createWeekAndAssociateToPlan(
  planId: string, 
  weekDate: string,
  weekName?: string
): Promise<Week> {
  const ownerId = await getUserId();
  
  // 将日期调整为周一
  const mondayDate = getMondayOfWeek(weekDate);
  
  // 检查周是否已存在
  const { data: existingWeek } = await supabase()
    .from("weeks")
    .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
    .eq("owner_id", ownerId)
    .eq("absolute_date", mondayDate)
    .maybeSingle();
  
  let weekId: string;
  
  if (existingWeek) {
    weekId = existingWeek.id as string;
  } else {
    // 创建新周
    const { data: newWeek } = await supabase()
      .from("weeks")
      .insert({
        owner_id: ownerId,
        absolute_date: mondayDate,
        name: weekName || `第${getWeekNumber(new Date(mondayDate))}周`,
        description: ''
      })
      .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
      .single();
    
    if (!newWeek) throw new Error("创建周失败");
    weekId = (newWeek as Week).id;
  }
  
  // 检查plan-week关联是否已存在
  const { data: existingPlanWeek } = await supabase()
    .from("plan_weeks")
    .select("id")
    .eq("plan_id", planId)
    .eq("week_id", weekId)
    .eq("owner_id", ownerId)
    .maybeSingle();
  
  // 如果不存在关联，则创建
  if (!existingPlanWeek) {
    await supabase()
      .from("plan_weeks")
      .insert({
        plan_id: planId,
        week_id: weekId,
        owner_id: ownerId
      });
  }
  
  // 返回周信息
  const { data: week } = await supabase()
    .from("weeks")
    .select("id,owner_id,absolute_date,week_number,name,description,created_at,updated_at")
    .eq("id", weekId)
    .single();
  
  invalidateCache(`plan:${planId}`);
  invalidateCache('allWeeks');
  return week as Week;
}

// 计算周序号（基于2026-02-23为第0周）
function getWeekNumber(date: Date): number {
  const baseDate = new Date('2026-02-23');
  const diffTime = date.getTime() - baseDate.getTime();
  const diffWeeks = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
  return diffWeeks;
}
