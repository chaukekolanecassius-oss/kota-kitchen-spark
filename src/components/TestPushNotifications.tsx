import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

export const TestPushNotifications = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const { data: subs, refetch, isFetching } = useQuery({
    queryKey: ["push-subs", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as { endpoint: string }[];
      const { data, error } = await supabase
        .from("push_subscriptions")
        .select("endpoint")
        .eq("user_id", user.id);
      if (error) throw error;
      return data ?? [];
    },
  });

  const summary = useMemo(() => {
    const s = { onesignal: 0, native: 0, web: 0 } as Record<string, number>;
    (subs || []).forEach((r) => {
      if (r.endpoint.startsWith("onesignal:")) s.onesignal++;
      else if (r.endpoint.startsWith("native:")) s.native++;
      else s.web++;
    });
    return s;
  }, [subs]);

  const sendTest = async () => {
    if (!user) {
      toast.error("Please sign in first");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-push-notification", {
        body: {
          userId: user.id,
          title: "Test notification",
          body: "If you see this, push is working!",
          url: "/orders",
        },
      });
      if (error) throw error as any;
      toast.success(data?.message || "Sent test notification");
    } catch (e: any) {
      console.error("Test push failed", e);
      toast.error(e.message || "Failed to send test push");
    } finally {
      setLoading(false);
      refetch();
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-2">
      <div className="text-sm text-muted-foreground">
        Registered channels — OneSignal: {summary.onesignal} · Native: {summary.native} · Web: {summary.web}
      </div>
      <div className="flex gap-2">
        <Button onClick={sendTest} disabled={loading}>
          {loading ? "Sending..." : "Send test notification"}
        </Button>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          Refresh status
        </Button>
      </div>
    </div>
  );
};

export default TestPushNotifications;
