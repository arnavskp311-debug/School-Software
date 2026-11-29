// 403 Forbidden page

import { ShieldOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";

export function Forbidden() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
        <ShieldOff size={28} className="text-red-500" />
      </div>
      <h2 className="text-2xl font-bold text-navy-900 mb-2">Access Denied</h2>
      <p className="text-navy-500 max-w-md mb-6 text-sm">
        You don't have permission to view this page. If you believe this is an
        error, please contact your system administrator.
      </p>
      <div className="flex gap-3">
        <Button variant="secondary" onClick={() => navigate(-1)}>
          Go Back
        </Button>
        <Button variant="primary" onClick={() => navigate("/dashboard")}>
          Go to Dashboard
        </Button>
      </div>
    </div>
  );
}
