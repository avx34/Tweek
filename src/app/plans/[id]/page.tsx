"use client";

// 计划详情页面
// 功能：显示计划信息、关键结果、关联的周，并提供删除选项

import { useEffect, useState } from "react";
import { useRouter, useParams_ } from "../../../lib/next-shim";
import {
  createPlan,
  fetchPlanWithDetails,
  createKeyResult,
  deletePlan,
  updatePlan,
  updateKeyResult,
  deletePlanWeek,
  deleteKeyResult,
  createWeekAndAssociateToPlan
} from "../../../lib/api";
import type { Plan, KeyResult, Week } from "../../../lib/types";
import { Card, Button, Input } from "../../../components";
import { KeyResultList } from "../../../widgets";
import { Modal } from "../../../components/Modal";

export default function PlanPage() {
  const params = useParams_();
  const router = useRouter();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [keyResults, setKeyResults] = useState<KeyResult[]>([]);
  const [weeks, setWeeks] = useState<Week[]>([]);
  const [error, setError] = useState("");
  
  // 创建新计划的状态
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [planTitle, setPlanTitle] = useState("");
  const [planDescription, setPlanDescription] = useState("");
  const [planStartDate, setPlanStartDate] = useState("");
  const [planDuration, setPlanDuration] = useState("12");
  
  // 创建/编辑关键结果的状态
  const [creatingKr, setCreatingKr] = useState(false);
  const [krTitle, setKrTitle] = useState("");
  const [krTarget, setKrTarget] = useState("");
  const [krCurrent, setKrCurrent] = useState("");
  const [krUnit, setKrUnit] = useState("");
  const [editingKrId, setEditingKrId] = useState<string | null>(null);
  
  // 编辑计划弹窗状态
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  
  // 添加周弹窗状态
  const [showAddWeekModal, setShowAddWeekModal] = useState(false);
  const [newWeekDate, setNewWeekDate] = useState("");
  const [newWeekName, setNewWeekName] = useState("");
  const [addingWeek, setAddingWeek] = useState(false);
  
  // planId is available via params.id

  // 加载计划详情
  useEffect(() => {
    if (!params.id) return;
    let mounted = true;
    const planId = params.id as string;
    async function load() {
      try {
        const planDetails = await fetchPlanWithDetails(planId);
        if (!mounted) return;
        
        if (planDetails) {
          setPlan(planDetails);
          setKeyResults(planDetails.key_results);
          setWeeks(planDetails.weeks);
        } else {
          setPlan(null);
          setKeyResults([]);
          setWeeks([]);
        }
      } catch (e) {
        if (mounted) setError((e as Error).message);
      }
    }
    load();
    return () => { mounted = false; };
  }, [params.id]);

  // 创建新计划
  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!planTitle.trim() || !planStartDate || !planDuration) return;
    
    setCreatingPlan(true);
    setError("");
    try {
      const created = await createPlan({
        title: planTitle.trim(),
        description: planDescription.trim(),
        startDate: planStartDate,
        durationWeeks: parseInt(planDuration)
      });
      router.push(`/plans/${created.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreatingPlan(false);
    }
  }

  // 保存关键结果（创建或更新）
  async function handleSaveKr(e: React.FormEvent) {
    e.preventDefault();
    if (!plan?.id || !krTitle.trim()) return;
    
    setCreatingKr(true);
    setError("");
    try {
      if (editingKrId) {
        const updated = await updateKeyResult({
          id: editingKrId,
          title: krTitle.trim(),
          target_value: krTarget ? Number(krTarget) : null,
          current_value: krCurrent ? Number(krCurrent) : null,
          unit: krUnit.trim()
        });
        setKeyResults((prev) => 
          prev.map(kr => kr.id === editingKrId ? updated : kr)
        );
        setEditingKrId(null);
      } else {
        const created = await createKeyResult({
          planId: plan.id,
          title: krTitle.trim(),
          targetValue: krTarget ? Number(krTarget) : undefined,
          unit: krUnit.trim()
        });
        setKeyResults((prev) => [...prev, created]);
      }
      resetKrForm();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreatingKr(false);
    }
  }

  // 重置关键结果表单
  function resetKrForm() {
    setKrTitle("");
    setKrTarget("");
    setKrCurrent("");
    setKrUnit("");
    setEditingKrId(null);
  }

  // 取消编辑
  function cancelEditKr() {
    resetKrForm();
  }

  // 删除计划
  async function handleDeletePlan() {
    if (!plan?.id || !confirm("确定要删除这个计划吗？这将同时取消关联的关键结果和周。")) return;
    
    setError("");
    try {
      await deletePlan(plan.id);
      router.push("/");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // 打开编辑弹窗
  function openEditModal() {
    if (!plan) return;
    setEditTitle(plan.title);
    setEditDescription(plan.description || "");
    setShowEditModal(true);
  }

  // 保存编辑
  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!plan?.id || !editTitle.trim()) return;
    
    setSavingEdit(true);
    setError("");
    try {
      const updated = await updatePlan({
        id: plan.id,
        title: editTitle.trim(),
        description: editDescription.trim()
      });
      setPlan(updated);
      setShowEditModal(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingEdit(false);
    }
  }

  // 删除周关联
  async function handleRemoveWeek(weekId: string) {
    if (!plan?.id || !confirm("确定要将该周从计划中移除吗？这将同时删除该周中与本计划关联的任务。")) return;
    
    setError("");
    try {
      await deletePlanWeek(plan.id, weekId);
      // 刷新周列表
      const planDetails = await fetchPlanWithDetails(plan.id);
      if (planDetails) {
        setWeeks(planDetails.weeks);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // 跳转到周页面
  function navigateToWeek(weekId: string) {
    router.push(`/week/${weekId}`);
  }

  // 打开添加周弹窗
  function openAddWeekModal() {
    setNewWeekDate("");
    setNewWeekName("");
    setShowAddWeekModal(true);
  }

  // 添加周到计划
  async function handleAddWeek(e: React.FormEvent) {
    e.preventDefault();
    if (!plan?.id || !newWeekDate) return;
    
    setAddingWeek(true);
    setError("");
    try {
      const newWeek = await createWeekAndAssociateToPlan(
        plan.id,
        newWeekDate,
        newWeekName.trim() || undefined
      );
      setWeeks((prev) => [...prev, newWeek].sort((a, b) => 
        new Date(a.absolute_date).getTime() - new Date(b.absolute_date).getTime()
      ));
      setShowAddWeekModal(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAddingWeek(false);
    }
  }

  // 计算进度百分比 (未使用)
  // function calculateProgress(kr: KeyResult): number {
  //   if (!kr.target_value || kr.target_value === 0) return 0;
  //   if (!kr.current_value) return 0;
  //   return Math.min(100, Math.round((kr.current_value / kr.target_value) * 100));
  // }

  if (!plan && params.id !== "new") {
    return (
      <div className="grid gap-lg p-lg">
        <div className="kicker">计划详情</div>
        <h1>计划不存在</h1>
        <p>该计划可能已被删除或不存在。</p>
      </div>
    );
  }

  return (
    <div className="grid gap-lg p-lg">
      {/* 页面标题 */}
      <div>
        <div className="kicker">计划详情</div>
        <h1>{plan?.title || "创建新计划"}</h1>
      </div>

      {/* 创建新计划表单 */}
      {!plan && (
        <Card>
          <h2 className="mb-md">创建新计划</h2>
          <form onSubmit={handleCreatePlan}>
            <div className="flex flex-col gap-md">
              <Input
                placeholder="计划标题"
                value={planTitle}
                onChange={setPlanTitle}
                required
              />
              <Input
                placeholder="计划描述"
                value={planDescription}
                onChange={setPlanDescription}
                multiline
                rows={3}
              />
              <div className="flex gap-md">
                <Input
                  type="date"
                  value={planStartDate}
                  onChange={setPlanStartDate}
                  required
                />
                <Input
                  type="number"
                  // min="1"
                  // max="52"
                  placeholder="持续周数"
                  value={planDuration}
                  onChange={setPlanDuration}
                  required
                />
                <Button type="submit" disabled={creatingPlan}>
                  {creatingPlan ? "创建中..." : "创建计划"}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* 计划信息 */}
      {plan && (
        <>
          <Card>
            <div className="flex justify-between items-center mb-md">
              <h2 className="m-0">计划信息</h2>
              <div className="flex gap-sm">
                <Button variant="outline" onClick={openEditModal}>
                  编辑
                </Button>
                <Button variant="danger" onClick={handleDeletePlan}>
                  删除计划
                </Button>
              </div>
            </div>
            <p><strong>开始日期：</strong>{plan.start_date}</p>
            <p><strong>已关联周数：</strong>{weeks.length} 周</p>
            <p><strong>描述：</strong>{plan.description || "无描述"}</p>
          </Card>

          {/* 编辑计划弹窗 */}
          <Modal
            open={showEditModal}
            onClose={() => setShowEditModal(false)}
            title="编辑计划"
            width="500px"
            footer={
              <>
                <Button variant="text" onClick={() => setShowEditModal(false)} disabled={savingEdit}>
                  取消
                </Button>
                <Button onClick={handleSaveEdit} disabled={savingEdit}>
                  {savingEdit ? "保存中..." : "保存"}
                </Button>
              </>
            }
          >
            <form onSubmit={handleSaveEdit}>
              <div className="flex flex-col gap-md">
                <Input
                  placeholder="计划标题"
                  value={editTitle}
                  onChange={setEditTitle}
                  required
                />
                <Input
                  placeholder="计划描述"
                  value={editDescription}
                  onChange={setEditDescription}
                  multiline
                  rows={3}
                />
              </div>
            </form>
          </Modal>

          {/* 关键结果 */}
          <Card fullWidth>
            <h2 className="mb-md">{editingKrId ? "编辑关键结果" : "创建关键结果"}</h2>
            <form onSubmit={handleSaveKr}>
              <div className="flex flex-col gap-md">
                <div className="flex gap-md">
                  <Input
                    placeholder="关键结果标题"
                    value={krTitle}
                    onChange={setKrTitle}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    placeholder="当前值"
                    value={krCurrent}
                    onChange={(val: any) => setKrCurrent(val)}
                  />
                  <Input
                    type="number"
                    placeholder="目标值"
                    value={krTarget}
                    onChange={(val: any) => setKrTarget(val)}
                  />
                  <Input
                    placeholder="单位"
                    value={krUnit}
                    onChange={setKrUnit}
                  />
                </div>
                <div className="flex gap-sm">
                  {editingKrId && (
                    <Button variant="outline" type="button" onClick={cancelEditKr} disabled={creatingKr}>
                      取消
                    </Button>
                  )}
                  <Button type="submit" disabled={creatingKr}>
                    {creatingKr ? "保存中..." : editingKrId ? "更新关键结果" : "添加关键结果"}
                  </Button>
                </div>
              </div>
            </form>
            
            <div className="mt-lg">
              <KeyResultList
                keyResults={keyResults}
                onUpdate={async (id, data) => {
                  const updated = await updateKeyResult({ id, ...data });
                  setKeyResults(prev => prev.map(kr => kr.id === id ? updated : kr));
                }}
                onDelete={async (id) => {
                  await deleteKeyResult(id);
                  setKeyResults(prev => prev.filter(kr => kr.id !== id));
                }}
              />
            </div>
          </Card>

          {/* 关联的周 */}
          <Card>
            <div className="flex justify-between items-center mb-sm">
              <h2 className="m-0">计划包含的周</h2>
              <Button onClick={openAddWeekModal}>
                + 添加周
              </Button>
            </div>
            <p className="muted text-sm mb-md">点击周可查看详情</p>
            <div className="flex flex-col gap-sm">
              {weeks.length > 0 ? (
                weeks.map((w) => (
                  <Card 
                    key={w.id} 
                    clickable 
                    onClick={() => navigateToWeek(w.id)}
                  >
                    <div className="flex justify-between items-center">
                      <span>
                        {w.name} (第{w.week_number}周) - {w.absolute_date}
                      </span>
                      <div className="flex gap-sm items-center">
                        <Button 
                          size="small" 
                          variant="text"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveWeek(w.id);
                          }}
                        >
                          移除
                        </Button>
                        <span className="badge"></span>
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <p className="muted">暂无周数据</p>
              )}
            </div>
          </Card>

          {/* 添加周弹窗 */}
          <Modal
            open={showAddWeekModal}
            onClose={() => setShowAddWeekModal(false)}
            title="添加周到计划"
            width="400px"
            footer={
              <>
                <Button variant="text" onClick={() => setShowAddWeekModal(false)} disabled={addingWeek}>
                  取消
                </Button>
                <Button onClick={handleAddWeek} disabled={addingWeek || !newWeekDate}>
                  {addingWeek ? "添加中..." : "添加"}
                </Button>
              </>
            }
          >
            <form onSubmit={handleAddWeek}>
              <div className="flex flex-col gap-md">
                <div>
                  <label className="block text-sm mb-xs">选择日期</label>
                  <Input
                    type="date"
                    value={newWeekDate}
                    onChange={setNewWeekDate}
                    required
                    placeholder="选择该周任意一天的日期"
                  />
                  <p className="muted text-xs mt-xs">系统会自动将该日期调整到周一</p>
                </div>
                <Input
                  placeholder="周名称（可选）"
                  value={newWeekName}
                  onChange={setNewWeekName}
                />
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* 错误显示 */}
      {error && (
        <Card>
          <p className="text-error">{error}</p>
        </Card>
      )}
    </div>
  );
}
