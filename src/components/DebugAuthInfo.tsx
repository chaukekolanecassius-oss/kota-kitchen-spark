import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const DebugAuthInfo = () => {
  const { user, isAdmin, loading, profile } = useAuth();

  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <Card className="mb-4 border-2 border-emerald-500">
      <CardHeader>
        <CardTitle className="text-sm">Debug: Auth Info</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Loading:</span>
          <Badge variant={loading ? "destructive" : "secondary"}>
            {loading ? "Yes" : "No"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">User:</span>
          <Badge variant={user ? "default" : "destructive"}>
            {user ? "Authenticated" : "Not authenticated"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Is Admin:</span>
          <Badge variant={isAdmin ? "default" : "destructive"}>
            {isAdmin ? "Yes" : "No"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Profile:</span>
          <Badge variant={profile ? "default" : "destructive"}>
            {profile ? "Loaded" : "Not loaded"}
          </Badge>
        </div>
        {user && (
          <div className="text-xs text-muted-foreground">
            User ID: {user.id}<br />
            Email: {user.email}
          </div>
        )}
      </CardContent>
    </Card>
  );
};