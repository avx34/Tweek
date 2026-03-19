"use client";

import { useEffect, useState } from "react";
import { createVision, fetchVisions, updateVision, deleteVision } from "../../lib/api";
import type { Vision } from "../../lib/types";
import { Card, Button, Input } from "../../components";

export default function VisionPage() {
  const [visions, setVisions] = useState<Vision[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [horizon, setHorizon] = useState<"long" | "mid" | "short">("short");
  const [editingVisionId, setEditingVisionId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchVisions()
      .then((data) => {
        if (mounted) setVisions(data);
      })
      .catch((e) => {
        if (mounted) setError((e as Error).message);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const horizonConfigs = [
    { key: "long" as const, title: "长期", description: "" },
    { key: "mid" as const, title: "中期", description: "" },
    { key: "short" as const, title: "短期", description: "" }
  ];

  async function saveVision(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      if (editingVisionId) {
        const updated = await updateVision({
          id: editingVisionId,
          title: title.trim(),
          description: description.trim(),
          horizon
        });
        setVisions((prev) => 
          prev.map(v => v.id === editingVisionId ? updated : v)
        );
        setEditingVisionId(null);
      } else {
        const created = await createVision({
          horizon,
          title: title.trim(),
          description: description.trim()
        });
        setVisions((prev) => [...prev, created]);
      }
      setTitle("");
      setDescription("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function getVisionsByHorizon(horizonKey: "long" | "mid" | "short"): Vision[] {
    return visions.filter((v) => v.horizon === horizonKey);
  }

  function startEditVision(vision: Vision) {
    setTitle(vision.title);
    setDescription(vision.description);
    setHorizon(vision.horizon);
    setEditingVisionId(vision.id);
    document.getElementById('create-vision-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  function cancelEdit() {
    setTitle("");
    setDescription("");
    setHorizon("short");
    setEditingVisionId(null);
  }

  async function handleDeleteVision(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    // if (!confirm("确定要删除这个愿景吗？")) return;
    
    try {
      await deleteVision(id);
      setVisions((prev) => prev.filter((v) => v.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function scrollToForm(horizonKey: "long" | "mid" | "short") {
    setHorizon(horizonKey);
    setEditingVisionId(null);
    document.getElementById('create-vision-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="grid gap-lg p-lg">
      <div className="kicker">愿景</div>
      <h1>我的愿景</h1>
      
      <Card>
        <h2 className="mb-md">{editingVisionId ? "Edit Vision" : "新的愿景！"}</h2>
        <form id="create-vision-form" onSubmit={saveVision}>
          <div className="flex flex-col gap-md">
            <Input
              placeholder="标题"
              value={title}
              onChange={setTitle}
            />
            <Input
              placeholder="描述"
              value={description}
              onChange={setDescription}
              multiline
              rows={3}
            />
            <div className="flex gap-md items-center">
              <select
                className="input"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as "long" | "mid" | "short")}
                style={{ flex: 1 }}
              >
                <option value="long">长期</option>
                <option value="mid">中期</option>
                <option value="short">短期</option>
              </select>
              <div className="flex gap-sm">
                {editingVisionId && (
                  <Button variant="outline" onClick={cancelEdit} disabled={saving}>
                    Cancel
                  </Button>
                )}
                <Button onClick={saveVision} disabled={saving}>
                  {saving ? "Saving..." : editingVisionId ? "Update Vision" : "Create Vision"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </Card>

      {/* Vision Horizons */}
      {horizonConfigs.map((config) => (
        <Card key={config.key} fullWidth>
          <div className="flex justify-between items-center mb-lg">
            <div>
              <h2>{config.title}</h2>
              <p className="muted text-sm">{config.description}</p>
            </div>
            <Button variant="outline" onClick={() => scrollToForm(config.key)}>
              添加
            </Button>
          </div>
          
          <div className="grid grid-auto-fit gap-lg">
            {getVisionsByHorizon(config.key).length > 0 ? (
              getVisionsByHorizon(config.key).map((vision) => (
                <Card key={vision.id} clickable onClick={() => startEditVision(vision)}>
                  <div className="flex justify-between items-start">
                    <h3 className="m-0">{vision.title}</h3>
                    <div className="flex gap-sm">
                      <Button size="small" variant="text" onClick={(e) => { e.stopPropagation(); startEditVision(vision); }}>
                        编辑
                      </Button>
                      <Button size="small" variant="danger" onClick={(e) => handleDeleteVision(vision.id, e)}>
                        删除
                      </Button>
                    </div>
                  </div>
                  <p className="mt-md m-0">
                    {vision.description || <span className="muted">No description</span>}
                  </p>
                </Card>
              ))
            ) : (
              <div className="text-center p-lg">
                <h4 className="muted mb-md">人生仍是旷野</h4>
                <Button variant="outline" onClick={() => scrollToForm(config.key)}>
                  写下第一个愿景
                </Button>
              </div>
            )}
          </div>
        </Card>
      ))}
      
      {error && <p className="text-error mt-lg">{error}</p>}
    </div>
  );
}
