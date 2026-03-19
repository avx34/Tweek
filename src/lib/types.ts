// Tweek应用类型定义
// 注意：此文件已根据新的数据库架构更新

// 愿景类型（保持不变）
export type Vision = {
  id: string;
  owner_id: string;
  horizon: "long" | "mid" | "short";
  title: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
};

// 计划类型（原cycles重构为plans）
export type Plan = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  start_date: string;        // 开始日期（绝对日期）
  duration_weeks: number;    // 持续时间（周数）
  created_at: string;
  updated_at: string;
};

// 关键结果类型（关联到plan）
export type KeyResult = {
  id: string;
  plan_id: string;
  owner_id: string;
  title: string;
  target_value: number | null;
  current_value: number | null;
  unit: string;
  created_at: string;
  updated_at: string;
};

// 计划-周关联类型（多对多关系）
export type PlanWeek = {
  id: string;
  plan_id: string;
  week_id: string;
  owner_id: string;
  created_at: string;
};

// 周类型（基于绝对日期）
export type Week = {
  id: string;
  owner_id: string;
  absolute_date: string;     // 绝对日期
  week_number: number;       // 自动计算的周序号（基于2026-02-23为第0周）
  name: string;              // 周名称
  description: string;       // 周描述
  created_at: string;
  updated_at: string;
  plan_ids?: string[];       // 关联的计划ID数组
  plan_titles?: string[];    // 关联的计划标题数组
  plans?: Plan[];            // 完整的计划数组
};

// 周视图类型（包含计划信息）
export type WeekWithPlans = Week & {
  plan_ids: string[];
  plan_titles: string[];
  plans: Plan[];
};

// 计划视图类型（包含周信息）
export type PlanWithWeeks = Plan & {
  week_ids: string[];
  week_dates: string[];
  weeks: Week[];
};

// 任务类型（必须关联到plan和week）
export type Task = {
  id: string;
  week_id: string;           // 所属周
  plan_id: string;           // 关联计划（必须）
  plan_week_id: string | null; // 关联的plan_week记录（可选）
  owner_id: string;
  title: string;
  status: "todo" | "doing" | "done" | "blocked";
  priority: number;          // 1-3
  due_date: string | null;
  sort_order: number;
  reflection: string;
  created_at: string;
  updated_at: string;
  plan_title?: string;       // 关联计划的标题（前端显示用）
};

// 周回顾类型
export type WeeklyReview = {
  id: string;
  week_id: string;
  owner_id: string;
  score: number | null;      // 1-10
  wins: string;
  issues: string;
  learnings: string;
  next_actions: string;
  created_at: string;
  updated_at: string;
};

// API函数参数类型
export type CreateVisionInput = {
  horizon: "long" | "mid" | "short";
  title: string;
  description?: string;
};

export type CreatePlanInput = {
  title: string;
  description?: string;
  startDate: string;        // 格式：YYYY-MM-DD
  durationWeeks: number;
};

export type UpdatePlanInput = {
  id: string;
  title?: string;
  description?: string;
};

export type CreateKeyResultInput = {
  planId: string;
  title: string;
  targetValue?: number;
  unit?: string;
};

export type CreateTaskInput = {
  weekId: string;
  planId: string;           // 必须指定关联的plan
  planWeekId?: string | null; // 可选的plan_week_id
  title: string;
  priority?: number;
};

export type UpdateTaskInput = {
  id: string;
  title?: string;
  status?: Task["status"];
  priority?: number;
};

export type UpdateTaskStatusInput = {
  taskId: string;
  status: Task["status"];
};

export type UpdateKeyResultInput = {
  id: string;
  title?: string;
  target_value?: number | null;
  current_value?: number | null;
  unit?: string;
};

export type UpdateWeekInput = {
  weekId: string;
  name?: string;
  description?: string;
};

export type SaveWeeklyReviewInput = {
  weekId: string;
  score: number | null;
  wins: string;
  issues: string;
  learnings: string;
  nextActions: string;
};

// 用于周查找的类型
export type FindWeekByDateInput = {
  date: string;  // 格式：YYYY-MM-DD
};

// 用于plan详情的类型（包含关联数据）
export type PlanWithDetails = Plan & {
  key_results: KeyResult[];
  weeks: Week[];
};
