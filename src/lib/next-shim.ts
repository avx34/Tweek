// Next.js App Router shim for React Router
import { useNavigate, useParams, useLocation } from "react-router-dom";

export const useRouter = () => {
  const navigate = useNavigate();
  return {
    push: navigate,
    back: () => navigate(-1),
    forward: () => navigate(1),
    refresh: () => window.location.reload(),
  };
};

export const useParams_ = useParams;
export const usePathname = () => {
  const location = useLocation();
  return location.pathname;
};
