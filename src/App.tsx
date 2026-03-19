import { Routes, Route, Link } from "react-router-dom";
import "./app/globals.css";
import "./app/layout.css";

// Import pages from the copied app folder
import DashboardPage from "./app/page";
import VisionPage from "./app/vision/page";
import PlansPage from "./app/plans/page";
import PlanDetailPage from "./app/plans/[id]/page";
import WeekPage from "./app/week/page";
import WeekDetailPage from "./app/week/[id]/page";
import ReviewsPage from "./app/reviews/page";
import ReviewDetailPage from "./app/reviews/[weekId]/page";

// Simple Auth Panel component
import { useState, useEffect } from "react";
import { supabase } from "./lib/supabase-browser";

function AuthPanel() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setMessage("请输入邮箱和密码");
      return;
    }
    setLoading(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage(error.message);
    } else {
      setMessage("登录成功");
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (session) {
    return (
      <div className="auth-panel">
        <p>{session.user.email}</p>
        <button onClick={handleLogout}>退出登录</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleLogin} className="auth-panel">
      <input
        type="email"
        placeholder="邮箱"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="密码"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit" disabled={loading}>
        {loading ? "登录中..." : "登录"}
      </button>
      {message && <div className="auth-message">{message}</div>}
    </form>
  );
}

const navItems = [
  { href: "/", label: "面板" },
  { href: "/vision", label: "愿景" },
  { href: "/plans", label: "计划" },
  { href: "/week", label: "周历" },
  { href: "/reviews", label: "回顾" }
];

function App() {
  return (
    <div className="page">
      <aside className="sidebar">
        <div className="brand">TWEEK</div>
        <nav className="nav">
          {navItems.map((item) => (
            <Link key={item.href} to={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <AuthPanel />
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/vision" element={<VisionPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/plans/:id" element={<PlanDetailPage />} />
          <Route path="/week" element={<WeekPage />} />
          <Route path="/week/:id" element={<WeekDetailPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/reviews/:weekId" element={<ReviewDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
