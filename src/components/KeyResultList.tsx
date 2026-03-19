"use client";

import { useState } from "react";
import { Card, Button, Input, Modal } from "../components";
import type { KeyResult } from "../lib/types";

interface KeyResultListProps {
  keyResults: KeyResult[];
  onUpdate?: (id: string, data: { title?: string; target_value?: number; current_value?: number; unit?: string }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  editable?: boolean;
}

export default function KeyResultList({ keyResults, onUpdate, onDelete, editable = true }: KeyResultListProps) {
  const [editingKr, setEditingKr] = useState<KeyResult | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    target_value: "",
    current_value: "",
    unit: ""
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // 计算进度
  function calculateProgress(kr: KeyResult): number {
    if (!kr.target_value || kr.target_value === 0) return 0;
    if (!kr.current_value) return 0;
    return Math.min(100, Math.round((kr.current_value / kr.target_value) * 100));
  }

  // 获取进度颜色
  function getProgressColor(progress: number): string {
    if (progress >= 100) return "var(--color-success)";
    if (progress >= 70) return "var(--color-warning)";
    return "var(--color-error)";
  }

  // 开始编辑
  function startEdit(kr: KeyResult) {
    setEditingKr(kr);
    setFormData({
      title: kr.title,
      target_value: kr.target_value?.toString() || "",
      current_value: kr.current_value?.toString() || "",
      unit: kr.unit || ""
    });
  }

  // 取消编辑
  function cancelEdit() {
    setEditingKr(null);
    setFormData({ title: "", target_value: "", current_value: "", unit: "" });
  }

  // 保存编辑
  async function handleSave() {
    if (!editingKr || !onUpdate) return;
    
    setSaving(true);
    try {
      await onUpdate(editingKr.id, {
        title: formData.title,
        target_value: formData.target_value ? Number(formData.target_value) : undefined,
        current_value: formData.current_value ? Number(formData.current_value) : undefined,
        unit: formData.unit
      });
      cancelEdit();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  // 删除
  async function handleDelete(id: string) {
    if (!onDelete || !confirm("确定要删除这个关键结果吗？")) return;
    
    setDeleting(id);
    try {
      await onDelete(id);
    } catch (e) {
      console.error(e);
    } finally {
      setDeleting(null);
    }
  }

  if (keyResults.length === 0) {
    return (
      <div className="text-center p-lg">
        <p className="muted">暂无关键结果</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-md">
        {keyResults.map((kr) => {
          const progress = calculateProgress(kr);
          const progressColor = getProgressColor(progress);
          
          return (
            <Card 
              key={kr.id} 
              clickable={editable}
              onClick={editable ? () => startEdit(kr) : undefined}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <strong>{kr.title}</strong>
                  {editable && onDelete && (
                    <Button 
                      size="small" 
                      variant="text"
                      className="mt-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(kr.id);
                      }}
                      disabled={deleting === kr.id}
                    >
                      {deleting === kr.id ? "删除中..." : "删除"}
                    </Button>
                  )}
                </div>
                <span className="text-accent text-sm">
                  {kr.current_value ?? 0}{kr.unit} / {kr.target_value ?? 'N/A'}{kr.unit}
                </span>
              </div>
              
              <div className="progress mt-sm">
                <span 
                  style={{ 
                    width: `${progress}%`,
                    backgroundColor: progressColor
                  }}
                />
              </div>
              
              <div className="flex justify-between mt-xs">
                <span className="muted text-xs">0{kr.unit}</span>
                <span className="muted text-xs">{progress}%</span>
                <span className="muted text-xs">{kr.target_value ?? 'N/A'}{kr.unit}</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* 编辑弹窗 */}
      <Modal
        open={!!editingKr}
        onClose={cancelEdit}
        title="编辑关键结果"
        footer={
          <>
            <Button variant="text" onClick={cancelEdit} disabled={saving}>取消</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "保存中..." : "保存"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          <Input
            label="标题"
            value={formData.title}
            onChange={(val) => setFormData(f => ({ ...f, title: val as string }))}
          />
          <div className="grid grid-cols-2 gap-md">
            <Input
              label="当前值"
              type="number"
              value={formData.current_value}
              onChange={(val) => setFormData(f => ({ ...f, current_value: val as string }))}
            />
            <Input
              label="目标值"
              type="number"
              value={formData.target_value}
              onChange={(val) => setFormData(f => ({ ...f, target_value: val as string }))}
            />
          </div>
          <Input
            label="单位"
            value={formData.unit}
            onChange={(val) => setFormData(f => ({ ...f, unit: val as string }))}
            placeholder="如: 个, 次, %"
          />
        </div>
      </Modal>
    </>
  );
}
