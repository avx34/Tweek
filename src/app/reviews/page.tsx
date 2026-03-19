"use client";

import { useEffect, useState } from "react";
import { useRouter } from "../../lib/next-shim";
import { 
  fetchWeeklyReview, 
  saveWeeklyReview, 
  findWeekByDate,
  fetchAllWeeks 
} from "../../lib/api";
import type { WeeklyReview, Week } from "../../lib/types";
import { Card, Button, Input, Modal } from "../../components";

export default function ReviewsPage() {
  const [selectedWeek, setSelectedWeek] = useState<Week | null>(null);
  const [review, setReview] = useState<WeeklyReview | null>(null);
  const [weeks, setWeeks] = useState<Week[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchDate, setSearchDate] = useState("");
  const [searching, setSearching] = useState(false);
  
  // 弹窗状态
  const [showModal, setShowModal] = useState(false);
  
  // 编辑状态
  const [editing, setEditing] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    score: "",
    wins: "",
    issues: "",
    learnings: "",
    next_actions: ""
  });
  const [saving, setSaving] = useState(false);

  const router = useRouter();

  // 加载所有周
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const weeksList = await fetchAllWeeks();
        if (!mounted) return;
        setWeeks(weeksList);
        
        if (weeksList.length > 0) {
          const recentWeek = weeksList[weeksList.length - 1];
          setSelectedWeek(recentWeek);
        }
      } catch (e) {
        if (mounted) setError((e as Error).message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  // 当选择的周变化时，加载对应的回顾
  useEffect(() => {
    if (!selectedWeek?.id) return;
    
    let mounted = true;
    async function loadReview() {
      try {
        const reviewData = await fetchWeeklyReview(selectedWeek!.id);
        if (!mounted) return;
        
        setReview(reviewData);
        if (reviewData) {
          setReviewForm({
            score: reviewData.score?.toString() || "",
            wins: reviewData.wins || "",
            issues: reviewData.issues || "",
            learnings: reviewData.learnings || "",
            next_actions: reviewData.next_actions || ""
          });
        } else {
          setReviewForm({
            score: "",
            wins: "",
            issues: "",
            learnings: "",
            next_actions: ""
          });
        }
      } catch (e) {
        if (mounted) setError((e as Error).message);
      }
    }
    loadReview();
    return () => { mounted = false; };
  }, [selectedWeek]);

  // 根据日期查找周
  async function handleSearchWeek() {
    if (!searchDate.trim()) return;
    
    setSearching(true);
    setError("");
    try {
      const foundWeek = await findWeekByDate({ date: searchDate });
      if (foundWeek) {
        setSelectedWeek(foundWeek);
        if (!weeks.some(w => w.id === foundWeek.id)) {
          setWeeks(prev => [...prev, foundWeek].sort((a, b) => 
            new Date(a.absolute_date).getTime() - new Date(b.absolute_date).getTime()
          ));
        }
      } else {
        setError(`未找到日期为 ${searchDate} 的周。请先通过创建计划来生成周。`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSearching(false);
    }
  }

  // 保存回顾
  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWeek?.id) return;
    
    setSaving(true);
    setError("");
    try {
      const saved = await saveWeeklyReview({
        weekId: selectedWeek.id,
        score: reviewForm.score ? Number(reviewForm.score) : null,
        wins: reviewForm.wins,
        issues: reviewForm.issues,
        learnings: reviewForm.learnings,
        nextActions: reviewForm.next_actions
      });
      setReview(saved);
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // 跳转到周详情页面
  function navigateToWeek() {
    if (selectedWeek?.id) {
      router.push(`/week/${selectedWeek.id}`);
    }
  }

  // 如果没有选择周，显示提示
  if (!selectedWeek && !loading && weeks.length === 0) {
    return (
      <div className="grid gap-lg p-lg">
        <div>
          <div className="kicker">回顾</div>
          <h1>我的回顾</h1>
          <p className="muted">选择或查找周，填写和查看回顾</p>
        </div>

        <Card>
          <h2 className="mb-md">选择周</h2>
          <div className="flex flex-col gap-md">
            <div className="flex gap-sm">
              <Input
                type="date"
                value={searchDate}
                onChange={setSearchDate}
                placeholder="输入日期查找周 (YYYY-MM-DD)"
              />
              <Button 
                onClick={handleSearchWeek}
                disabled={searching || !searchDate}
              >
                {searching ? "查找中..." : "查找周"}
              </Button>
            </div>
            <p className="muted text-sm">输入任意日期，系统会自动找到对应的周（基于周一）</p>
          </div>

          <div className="text-center p-lg">
            <p className="muted mb-sm">暂无周数据</p>
            <p className="muted text-sm mb-md">请先创建计划来生成周，然后通过日期查找周来填写回顾。</p>
            <Button onClick={() => router.push('/plans')}>
              去创建计划 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-lg p-lg">
      {/* 页面标题 */}
      <div>
        <div className="kicker">回顾</div>
        <h1>我的回顾</h1>
        <p className="muted">选择或查找周，填写和查看回顾</p>
      </div>

      {/* 错误显示 */}
      {error && (
        <Card>
          <p className="text-error">{error}</p>
        </Card>
      )}

      {/* 周选择器 */}
      <Card>
        <h2 className="mb-md">选择周</h2>
        
        {/* 日期查找 */}
        <div className="flex flex-col gap-md mb-lg">
          <div className="flex gap-sm">
            <Input
              type="date"
              value={searchDate}
              onChange={setSearchDate}
              placeholder="输入日期查找周 (YYYY-MM-DD)"
              className="flex-1"
            />
            <Button 
              onClick={handleSearchWeek}
              disabled={searching || !searchDate}
            >
              {searching ? "查找中..." : "查找周"}
            </Button>
          </div>
          <p className="muted text-sm">输入任意日期，系统会自动找到对应的周（基于周一）</p>
        </div>

        {/* 周列表 */}
        {loading ? (
          <p className="muted">加载周列表...</p>
        ) : weeks.length === 0 ? (
          <div className="text-center p-lg">
            <p className="muted mb-sm">暂无周数据</p>
            <p className="muted text-sm">请先创建计划来生成周，或通过日期查找已有的周。</p>
          </div>
        ) : (
          <div>
            <h3 className="text-sm mb-sm">可用周列表</h3>
            <div className="flex flex-col gap-sm">
              {weeks.map((week) => (
                <Card 
                  key={week.id}
                  clickable
                  onClick={() => {
                    setSelectedWeek(week);
                    setShowModal(true);
                  }}
                  className={selectedWeek?.id === week.id ? "border-l-4 border-accent" : ""}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <strong>{week.name}</strong>
                      <p className="muted text-sm">
                        第{week.week_number}周 · {week.absolute_date}
                      </p>
                    </div>
                    <span className="badge">查看</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* 周回顾弹窗 */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={selectedWeek ? `${selectedWeek.name} - 周回顾` : "周回顾"}
        footer={
          <Button variant="text" onClick={() => setShowModal(false)}>
            关闭
          </Button>
        }
      >
        {selectedWeek && (
          <div className="flex flex-col gap-lg">
            {/* 周信息 */}
            <div className="flex justify-between items-start">
              <div>
                <p>
                  <strong>第{selectedWeek.week_number}周</strong>
                </p>
                <p className="muted text-sm">{selectedWeek.absolute_date}</p>
                {selectedWeek.description && (
                  <p className="muted text-sm">{selectedWeek.description}</p>
                )}
              </div>
              <Button size="small" variant="outline" onClick={navigateToWeek}>
                查看周详情 →
              </Button>
            </div>

            {/* 回顾编辑/查看 */}
            <div className="flex justify-between items-center border-t pt-md">
              <h3 className="m-0">周回顾</h3>
              <Button 
                size="small"
                variant="outline"
                onClick={() => setEditing(!editing)}
                disabled={saving}
              >
                {editing ? "取消编辑" : review ? "编辑回顾" : "创建回顾"}
              </Button>
            </div>

            {/* 回顾状态 */}
            <div>
              <p><strong>当前状态：</strong>{review ? "已填写回顾" : "未填写回顾"}</p>
              {review?.score && (
                <p><strong>评分：</strong><span className="badge">{review.score}/10</span></p>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleSaveReview}>
                <div className="flex flex-col gap-md">
                  <Input
                    type="number"
                    label="评分 (1-10)"
                    placeholder="为本周的工作评分"
                    value={reviewForm.score}
                    onChange={(val) => setReviewForm((f) => ({ ...f, score: val as string }))}
                    disabled={saving}
                  />

                  <Input
                    label="成就"
                    placeholder="本周的成就和成功之处"
                    value={reviewForm.wins}
                    onChange={(val) => setReviewForm((f) => ({ ...f, wins: val as string }))}
                    multiline
                    rows={3}
                    disabled={saving}
                  />

                  <Input
                    label="问题和挑战"
                    placeholder="遇到的问题和挑战"
                    value={reviewForm.issues}
                    onChange={(val) => setReviewForm((f) => ({ ...f, issues: val as string }))}
                    multiline
                    rows={3}
                    disabled={saving}
                  />

                  <Input
                    label="学习收获"
                    placeholder="本周的学习和收获"
                    value={reviewForm.learnings}
                    onChange={(val) => setReviewForm((f) => ({ ...f, learnings: val as string }))}
                    multiline
                    rows={3}
                    disabled={saving}
                  />

                  <Input
                    label="下一步行动"
                    placeholder="下周的计划和行动"
                    value={reviewForm.next_actions}
                    onChange={(val) => setReviewForm((f) => ({ ...f, next_actions: val as string }))}
                    multiline
                    rows={3}
                    disabled={saving}
                  />

                  <div className="flex gap-sm">
                    <Button type="submit" disabled={saving}>
                      {saving ? "保存中..." : "保存回顾"}
                    </Button>
                    <Button 
                      type="button"
                      variant="text"
                      onClick={() => setEditing(false)}
                      disabled={saving}
                    >
                      取消
                    </Button>
                  </div>
                </div>
              </form>
            ) : review ? (
              <div className="flex flex-col gap-md">
                <div>
                  <h4 className="text-sm mb-xs">成就</h4>
                  <p>{review.wins || "未填写"}</p>
                </div>
                
                <div>
                  <h4 className="text-sm mb-xs">问题和挑战</h4>
                  <p>{review.issues || "未填写"}</p>
                </div>
                
                <div>
                  <h4 className="text-sm mb-xs">学习收获</h4>
                  <p>{review.learnings || "未填写"}</p>
                </div>
                
                <div>
                  <h4 className="text-sm mb-xs">下一步行动</h4>
                  <p>{review.next_actions || "未填写"}</p>
                </div>
              </div>
            ) : (
              <div className="text-center p-md">
                <p className="muted mb-sm">该周尚未填写回顾</p>
                <Button onClick={() => setEditing(true)}>
                  创建回顾
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
