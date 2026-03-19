"use client";

import { useEffect, useState } from "react";
import { useRouter } from "../../lib/next-shim";
import { findWeekByDate, fetchAllWeeks } from "../../lib/api";
import type { Week } from "../../lib/types";
import { Card, Button, Input } from "../../components";

export default function WeekSearchPage() {
  const [todayWeekId, setTodayWeekId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [weeks, setWeeks] = useState<Week[]>([]);
  
  const router = useRouter();

  // 加载今天的周和所有周列表
  useEffect(() => {
    let mounted = true;
    
    async function loadData() {
      try {
        // 设置今天的日期
        const today = new Date().toISOString().split('T')[0];
        setSearchDate(today);
        
        // 并行加载今天的周和所有周列表
        const [todayWeek, allWeeks] = await Promise.all([
          findWeekByDate({ date: today }),
          fetchAllWeeks()
        ]);
        
        if (!mounted) return;
        
        if (todayWeek) {
          setTodayWeekId(todayWeek.id);
        }
        
        setWeeks(allWeeks);
      } catch (e) {
        if (mounted) setError((e as Error).message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    
    loadData();
    return () => { mounted = false; };
  }, []);

  // 搜索周
  async function handleSearchWeek(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!searchDate.trim()) return;
    
    setLoading(true);
    setError("");
    try {
      const week = await findWeekByDate({ date: searchDate });
      if (week) {
        router.push(`/week/${week.id}`);
      } else {
        setError(`未找到日期为 ${searchDate} 的周。本周不在任何计划中。`);
        setLoading(false);
      }
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  // 刷新周列表
  async function refreshWeeks() {
    setLoading(true);
    try {
      const allWeeks = await fetchAllWeeks();
      setWeeks(allWeeks);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // 跳转到周详情
  function goToWeek(weekId: string) {
    router.push(`/week/${weekId}`);
  }

  // 跳转到周回顾
  function goToReview(weekId: string) {
    router.push(`/reviews/${weekId}`);
  }

  // 格式化日期显示
  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  // 格式化日期为中文周几
  function formatWeekday(dateString: string): string {
    const date = new Date(dateString);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return weekdays[date.getDay()];
  }

  if (loading && weeks.length === 0) {
    return (
      <div className="grid gap-lg p-lg">
        <div className="kicker">周管理</div>
        <h1>周管理</h1>
        <p className="muted">正在加载周信息...</p>
      </div>
    );
  }

  return (
    <div className="grid gap-lg p-lg">
      {/* 页面标题 */}
      <div className="flex justify-between items-center">
        <div>
          <div className="kicker">周管理</div>
          <h1>我的周</h1>
        </div>
        <div className="flex gap-sm">
          <Button 
            variant="outline" 
            onClick={refreshWeeks}
            disabled={loading}
          >
            {loading ? "刷新中..." : "刷新列表"}
          </Button>
          <Button onClick={() => router.push('/reviews')}>
            查看所有回顾
          </Button>
        </div>
      </div>

      {/* 错误显示 */}
      {error && (
        <Card>
          <p className="text-error">{error}</p>
        </Card>
      )}

      {/* 快速查找周 */}
      <Card>
        <h2 className="mb-md">快速查找周</h2>
        <form onSubmit={handleSearchWeek}>
          <div className="flex gap-sm">
            <Input
              type="date"
              value={searchDate}
              onChange={setSearchDate}
              required
            />
            <Button type="submit" disabled={loading}>
              {loading ? "查找中..." : "查找周"}
            </Button>
          </div>
        </form>
        
        {todayWeekId && (
          <div className="mt-lg">
            <Button 
              variant="primary"
              onClick={() => goToWeek(todayWeekId)}
              fullWidth
            >
              进入本周 ({formatDate(searchDate)} {formatWeekday(searchDate)})
            </Button>
          </div>
        )}
      </Card>

      {/* 周列表 - 类似plans页面风格 */}
      <Card>
        <h2 className="mb-md">所有周</h2>
        {loading ? (
          <p className="muted">加载中...</p>
        ) : weeks.length === 0 ? (
          <div className="text-center p-lg">
            <p className="muted mb-sm">暂无周数据</p>
            <p className="muted text-sm mb-md">创建计划后会自动生成周。</p>
            <Button onClick={() => router.push('/plans')}>
              去创建计划
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-sm">
            {weeks.map((week) => (
              <Card 
                key={week.id} 
                clickable 
                onClick={() => goToWeek(week.id)}
                className={week.id === todayWeekId ? "border-l-4 border-success" : ""}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-sm mb-sm">
                      <strong>
                        {week.name || `第 ${week.week_number} 周`}
                      </strong>
                      {week.id === todayWeekId && (
                        <span className="badge-success">本周</span>
                      )}
                    </div>
                    <p className="muted text-sm mb-sm">
                      {week.description || "无描述"}
                    </p>
                    <div className="flex gap-sm">
                      <span className="badge">
                        {formatDate(week.absolute_date)} ({formatWeekday(week.absolute_date)})
                      </span>
                      <span className="badge">第 {week.week_number} 周</span>
                      <span className="badge">
                        创建于: {new Date(week.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-xs items-end">
                    <Button 
                      size="small" 
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        goToReview(week.id);
                      }}
                    >
                      回顾
                    </Button>
                    <span className="badge mt-xs">查看详情 →</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
