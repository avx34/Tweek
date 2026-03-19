"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams_ } from "../../../lib/next-shim";
import { fetchWeeklyReview, saveWeeklyReview } from "../../../lib/api";
import type { WeeklyReview } from "../../../lib/types";
import { Card, Button, Input } from "../../../components";

export default function ReviewPage() {
  const params = useParams_();
  const weekId = params?.weekId as string;
  const [review, setReview] = useState<WeeklyReview | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    score: "",
    wins: "",
    issues: "",
    learnings: "",
    next_actions: ""
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!weekId) return;
    let mounted = true;
    fetchWeeklyReview(weekId)
      .then((data) => {
        if (mounted) {
          setReview(data);
          if (data) {
            setReviewForm({
              score: data.score?.toString() || "",
              wins: data.wins || "",
              issues: data.issues || "",
              learnings: data.learnings || "",
              next_actions: data.next_actions || ""
            });
          }
        }
      })
      .catch((e) => {
        if (mounted) setError((e as Error).message);
      });
    return () => {
      mounted = false;
    };
  }, [weekId]);

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!weekId) return;
    setSaving(true);
    setError("");
    try {
      const saved = await saveWeeklyReview({
        weekId: weekId,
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

  const questions = useMemo(
    () => [
      { label: "成就", value: review?.wins || "" },
      { label: "问题", value: review?.issues || "" },
      { label: "学习", value: review?.learnings || "" },
      { label: "下一步", value: review?.next_actions || "" }
    ],
    [review]
  );

  return (
    <div className="grid gap-lg p-lg">
      <div>
        <div className="kicker">Weekly review</div>
        <h1>Week review</h1>
      </div>
      
      <Card>
        <div className="flex justify-between items-center mb-md">
          <h2 className="m-0">Summary</h2>
          <Button 
            size="small" 
            variant="outline"
            onClick={() => setEditing(!editing)}
          >
            {editing ? "Cancel" : review ? "Edit Review" : "Create Review"}
          </Button>
        </div>
        <p><strong>Score:</strong> {review?.score ?? "No score"}</p>
      </Card>
      
      {editing ? (
        <Card>
          <h2 className="mb-md">{review ? "Edit Review" : "Create Review"}</h2>
          <form onSubmit={handleSaveReview}>
            <div className="flex flex-col gap-md">
              <Input
                type="number"
                placeholder="Score (1-10)"
                value={reviewForm.score}
                onChange={(val) => setReviewForm((f) => ({ ...f, score: val as string }))}
                disabled={saving}
              />
              <Input
                placeholder="Wins"
                value={reviewForm.wins}
                onChange={(val) => setReviewForm((f) => ({ ...f, wins: val as string }))}
                multiline
                rows={3}
                disabled={saving}
              />
              <Input
                placeholder="Issues"
                value={reviewForm.issues}
                onChange={(val) => setReviewForm((f) => ({ ...f, issues: val as string }))}
                multiline
                rows={3}
                disabled={saving}
              />
              <Input
                placeholder="Learnings"
                value={reviewForm.learnings}
                onChange={(val) => setReviewForm((f) => ({ ...f, learnings: val as string }))}
                multiline
                rows={3}
                disabled={saving}
              />
              <Input
                placeholder="Next actions"
                value={reviewForm.next_actions}
                onChange={(val) => setReviewForm((f) => ({ ...f, next_actions: val as string }))}
                multiline
                rows={3}
                disabled={saving}
              />
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Review"}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card>
          <h2 className="mb-md">Reflection fields</h2>
          <div className="flex flex-col gap-md">
            {questions.map((q) => (
              <div key={q.label} className="flex justify-between items-center">
                <div>
                  <strong>{q.label}:</strong> {q.value}
                </div>
                <span className="badge">saved</span>
              </div>
            ))}
          </div>
        </Card>
      )}
      
      {error && <p className="text-error">{error}</p>}
    </div>
  );
}
