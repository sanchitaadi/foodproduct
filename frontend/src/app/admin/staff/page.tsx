"use client";

import React, { useEffect, useState } from "react";
import { Plus, Shield, Trash2, Users } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { useToast } from "@/hooks/useToast";

type StaffData = Awaited<ReturnType<typeof floofApi.adminStaff>>;

export default function AdminStaffPage() {
  const { token, adminUser } = useAdminAuth();
  const { addToast } = useToast();
  const [data, setData] = useState<StaffData | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState<string>("1");

  const load = () => {
    if (!token) return;
    floofApi
      .adminStaff(token)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await floofApi.adminCreateStaff(
        { name, email, password, adminRoleId: Number(roleId) },
        token
      );
      addToast("Staff member added", email, "success");
      setName("");
      setEmail("");
      setPassword("");
      load();
    } catch (err) {
      addToast("Error", err instanceof Error ? err.message : "Could not add staff.", "warning");
    }
  };

  const handleUpdate = async (
    stId: number,
    stEmail: string,
    patch: { adminRoleId?: number; status?: string },
    label: string
  ) => {
    if (!token) return;
    try {
      await floofApi.adminUpdateStaff(stId, patch, token);
      addToast(label, stEmail, "success");
      load();
    } catch (err) {
      addToast("Update failed", err instanceof Error ? err.message : "Could not update staff.", "warning");
    }
  };

  const handleDelete = async (stId: number, stEmail: string) => {
    if (!token) return;
    setDeletingId(stId);
    try {
      await floofApi.adminDeleteStaff(stId, token);
      addToast("Staff user deleted", stEmail, "info");
      setConfirmDeleteId(null);
      load();
    } catch (err) {
      addToast("Delete blocked", err instanceof Error ? err.message : "Could not delete user.", "warning");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading || !data) return <div className="py-10 font-mono text-sm">Loading staff &amp; RBAC roles...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">Staff &amp; Role Permissions</h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Manage PRIMOVA Foods staff accounts and role-based permission scopes.
        </p>
      </div>

      {/* Add staff form */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm grid grid-cols-1 gap-3 sm:grid-cols-12 items-end text-xs"
      >
        <div className="sm:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Full Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-semibold"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Password (min 8 chars) *
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Role *</label>
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-2.5 py-2 font-bold"
          >
            {data.roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-12 flex justify-end pt-1">
          <button type="submit" aria-label="Add staff user" className="floof-btn-primary py-2.5 px-5 text-xs">
            <Plus className="h-4 w-4 shrink-0" /> Add Staff Member
          </button>
        </div>
      </form>

      {/* Staff list */}
      <div className="space-y-3">
        {data.staff.map((st) => {
          const isSelf = adminUser?.id === st.id;
          return (
            <div
              key={st.id}
              className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-floof-plum" />
                  <span className="font-bold text-sm text-floof-plum">{st.name}</span>
                  {isSelf && (
                    <span className="rounded-full bg-floof-yellow px-2.5 py-0.5 font-mono text-[10px] font-black uppercase text-floof-brown">
                      Current Session
                    </span>
                  )}
                </div>
                <p className="font-mono text-floof-brown/80">{st.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Role for ${st.email}`}
                  disabled={isSelf}
                  value={st.admin_role_id}
                  onChange={(e) =>
                    handleUpdate(
                      st.id,
                      st.email,
                      { adminRoleId: Number(e.target.value) },
                      "Staff role updated"
                    )
                  }
                  className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-1.5 font-bold disabled:opacity-60"
                >
                  {data.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={`Status for ${st.email}`}
                  disabled={isSelf}
                  value={st.status}
                  onChange={(e) =>
                    handleUpdate(
                      st.id,
                      st.email,
                      { status: e.target.value },
                      "Staff status updated"
                    )
                  }
                  className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono font-bold disabled:opacity-60"
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>

                {!isSelf &&
                  (confirmDeleteId === st.id ? (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-floof-red bg-rose-50 px-2.5 py-1">
                      <button
                        type="button"
                        disabled={deletingId === st.id}
                        onClick={() => handleDelete(st.id, st.email)}
                        className="rounded-lg bg-floof-red px-2.5 py-1 font-mono text-[10px] font-black uppercase text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {deletingId === st.id ? "Deleting..." : "Confirm Delete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-floof-brown/30 bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-floof-brown hover:bg-floof-ivory"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete staff ${st.email}`}
                      onClick={() => setConfirmDeleteId(st.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-floof-brown/35 px-3 py-1.5 font-mono text-[11px] font-bold text-floof-red hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Role permissions matrix */}
      <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-4">
        <h2 className="inline-flex items-center gap-2 font-display text-xl text-floof-plum">
          <Shield className="h-5 w-5 text-floof-red" /> Role Permission Scopes
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.roles.map((r) => (
            <div key={r.id} className="rounded-2xl border border-floof-brown/25 bg-floof-ivory p-4 text-xs space-y-2">
              <div className="font-bold text-sm text-floof-plum">{r.name}</div>
              <p className="text-floof-brown/75">{r.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {r.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-full border border-floof-brown/30 bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
