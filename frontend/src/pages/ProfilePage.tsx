// Profile page stub

import { useAuth } from "../contexts/AuthContext";
import { Card, CardHeader } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">My Profile</h1>
        <p className="text-navy-500 text-sm mt-1">Your account information.</p>
      </div>

      <Card>
        <CardHeader title="Account Details" />
        <dl className="space-y-4 text-sm">
          {[
            ["Username", user.username],
            ["Full Name", user.full_name],
            ["Email", user.email],
            ["Role", user.role.replace(/_/g, " ")],
            ["Status", user.is_active ? "Active" : "Inactive"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between py-2.5 border-b border-surface-200 last:border-0">
              <dt className="text-navy-500 font-medium w-32">{k}</dt>
              <dd className="text-navy-800 font-semibold flex-1 text-right">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <CardHeader title="Permissions" subtitle={`${user.permissions.length} permissions granted to your role`} />
        <div className="flex flex-wrap gap-1.5">
          {user.permissions.map((p) => (
            <Badge key={p} variant="default">{p}</Badge>
          ))}
        </div>
      </Card>
    </div>
  );
}
