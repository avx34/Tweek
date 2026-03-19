"use client";

import { useEffect, useState } from "react";
import { useRouter } from "../../lib/next-shim";
import { fetchPlans, createPlan, getPlanWeekCount, updatePlan } from "../../lib/api";
import type { Plan } from "../../lib/types";
import { Card, Button, Input, Modal } from "../../components";

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [weekCounts, setWeekCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // 创建计划的状态
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [planTitle, setPlanTitle] = useState("");
  const [planDescription, setPlanDescription] = useState("");
  const [planStartDate, setPlanStartDate] = useState("");
  const [planDuration, setPlanDuration] = useState("12");
  const [creatingPlan, setCreatingPlan] = useState(false);
  
  // 编辑计划的状态
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [updatingPlan, setUpdatingPlan] = useState(false);
  
  const router = useRouter();

  // 加载所有计划及其关联周数
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const plansList = await fetchPlans();
        if (!mounted) return;
        setPlans(plansList);
        
        // 获取每个计划的关联周数
        const counts: Record<string, number> = {};
        for (const plan of plansList) {
          counts[plan.id] = await getPlanWeekCount(plan.id);
        }
        if (mounted) setWeekCounts(counts);
      } catch (e) {
        if (mounted) setError((e as Error).message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  // 创建新计划
  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!planTitle.trim() || !planStartDate || !planDuration) return;
    
    setCreatingPlan(true);
    setError("");
    try {
      await createPlan({
        title: planTitle.trim(),
        description: planDescription.trim(),
        startDate: planStartDate,
        durationWeeks: parseInt(planDuration)
      });
      
      // 刷新计划列表
      const updatedPlans = await fetchPlans();
      setPlans(updatedPlans);
      
      // 重置表单并关闭模态框
      setPlanTitle("");
      setPlanDescription("");
      setPlanStartDate("");
      setPlanDuration("12");
      setShowCreateModal(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreatingPlan(false);
    }
  }

  // 打开创建计划模态框
  function openCreateModal() {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    setPlanStartDate(formattedDate);
    setShowCreateModal(true);
  }

  // 跳转到计划详情
  function navigateToPlan(planId: string) {
    router.push(`/plans/${planId}`);
  }

  // 打开编辑模态框
  function openEditModal(plan: Plan, e: React.MouseEvent) {
    e.stopPropagation();
    setEditingPlan(plan);
    setEditTitle(plan.title);
    setEditDescription(plan.description || "");
    setShowEditModal(true);
  }

  // 处理编辑计划
  async function handleEditPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlan || !editTitle.trim()) return;
    
    setUpdatingPlan(true);
    setError("");
    try {
      await updatePlan({
        id: editingPlan.id,
        title: editTitle.trim(),
        description: editDescription.trim()
      });
      
      // 刷新计划列表
      const updatedPlans = await fetchPlans();
      setPlans(updatedPlans);
      
      // 关闭模态框
      setShowEditModal(false);
      setEditingPlan(null);
      setEditTitle("");
      setEditDescription("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingPlan(false);
    }
  }

  // 关闭编辑模态框
  function closeEditModal() {
    setShowEditModal(false);
    setEditingPlan(null);
    setEditTitle("");
    setEditDescription("");
  }

  return (
    <div className="grid gap-lg p-lg">
      {/* 页面标题 */}
      <div className="flex justify-between items-center">
        <div>
          <div className="kicker">计划管理</div>
          <h1>我的计划</h1>
        </div>
        <Button onClick={openCreateModal}>
          创建新计划
        </Button>
      </div>

      {/* 错误显示 */}
      {error && (
        <Card>
          <p className="text-error">{error}</p>
        </Card>
      )}

      {/* 计划列表 */}
      <Card>
        <h2 className="mb-md">所有计划</h2>
        {loading ? (
          <p className="muted">加载中...</p>
        ) : plans.length === 0 ? (
          <div className="text-center p-lg">
            <p className="muted mb-sm">暂无计划</p>
            <p className="muted text-sm mb-md">创建一个计划来开始管理你的目标和周。</p>
            <Button onClick={openCreateModal}>
              创建第一个计划
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-sm">
            {plans.map((plan) => (
              <Card 
                key={plan.id} 
                clickable 
                onClick={() => navigateToPlan(plan.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <strong className="text-lg">{plan.title}</strong>
                    <p className="muted text-sm">{plan.description || "无描述"}</p>
                    <div className="flex gap-sm mt-sm">
                      <span className="badge">开始: {plan.start_date}</span>
                      <span className="badge">{weekCounts[plan.id] || 0} 周</span>
                      <span className="badge">
                        {new Date(plan.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-sm">
                    <Button 
                      variant="text" 
                      size="small"
                      onClick={(e) => openEditModal(plan, e)}
                    >
                      编辑
                    </Button>
                    <span className="badge">查看详情 →</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* 创建计划模态框 */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="创建新计划"
        footer={
          <>
            <Button variant="text" onClick={() => setShowCreateModal(false)} disabled={creatingPlan}>
              取消
            </Button>
            <Button onClick={handleCreatePlan} disabled={creatingPlan}>
              {creatingPlan ? "创建中..." : "创建计划"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          <Input
            label="计划标题 *"
            placeholder="例如：2025年Q1目标"
            value={planTitle}
            onChange={setPlanTitle}
            required
            autoFocus
          />
          <Input
            label="计划描述"
            placeholder="计划的详细描述和目标"
            value={planDescription}
            onChange={setPlanDescription}
            multiline
            rows={3}
          />
          <div className="flex gap-md">
            <div className="flex-1">
              <Input
                label="开始日期 *"
                type="date"
                value={planStartDate}
                onChange={setPlanStartDate}
                required
              />
            </div>
            <div className="flex-1">
              <Input
                label="持续周数 *"
                type="number"
                value={planDuration}
                onChange={setPlanDuration}
                required
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* 编辑计划模态框 */}
      <Modal
        open={showEditModal}
        onClose={closeEditModal}
        title="编辑计划"
        footer={
          <>
            <Button variant="text" onClick={closeEditModal} disabled={updatingPlan}>
              取消
            </Button>
            <Button onClick={handleEditPlan} disabled={updatingPlan}>
              {updatingPlan ? "保存中..." : "保存更改"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          <Input
            label="计划标题 *"
            placeholder="例如：2025年Q1目标"
            value={editTitle}
            onChange={setEditTitle}
            required
            autoFocus
          />
          <Input
            label="计划描述"
            placeholder="计划的详细描述和目标"
            value={editDescription}
            onChange={setEditDescription}
            multiline
            rows={3}
          />
        </div>
      </Modal>
    </div>
  );
}
