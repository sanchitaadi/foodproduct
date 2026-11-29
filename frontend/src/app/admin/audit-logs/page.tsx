"use client";

import React, { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";

type AuditLog = Awaited<ReturnType<typeof floofApi.adminAuditLogs>>["logs"][number];

export default function AdminAuditLogsPage() {
  const { token } = useAdminAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    floofApi
      .adminAuditLogs(token)
      .then((res) => {
        setLogs(res.logs);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  if (loading) return <div className="py-10 font-mono text-sm">Loading audit logs...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-floof-plum">
        <Activity className="h-6 w-6 text-floof-red" />
        <h1 className="font-display text-3xl">Admin Activity Audit Logs ({logs.length})</h1>
      </div>

      <div className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-2.5 text-xs">
        {logs.length === 0 ? (
          <p className="text-floof-brown/70 py-4">No audit entries yet.</p>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-floof-brown/10 pb-2.5"
            >
              <div>
                <span className="rounded bg-floof-plum px-2 py-0.5 font-mono text-[10px] font-bold text-floof-cream mr-2">
                  {log.action}
                </span>
                <strong>{log.entity_type}</strong> #{log.entity_id || "—"} by{" "}
                <span className="font-mono text-floof-blue">{log.admin_email || "system"}</span>
                {log.details_json && (
                  <p className="mt-1 font-mono text-[10px] text-floof-brown/70">
                    {log.details_json}
                  </p>
                )}
              </div>
              <span className="font-mono text-[10px] text-floof-brown/60">{log.created_at}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
