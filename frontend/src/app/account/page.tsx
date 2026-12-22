"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  Shield,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useWishlist } from "@/hooks/useWishlist";
import { useStorefrontData } from "@/hooks/useStorefrontData";
import { floofApi } from "@/lib/api";
import { formatIndianDate, formatPricePaise } from "@/lib/formatters";
import { FloofProductCard } from "@/components/floof/FloofProductCard";
import { useToast } from "@/hooks/useToast";

type Tab = "profile" | "addresses" | "wishlist" | "orders";

export default function AccountPage() {
  const router = useRouter();
  const { user, token, addresses, orders, refreshAccount, logout } = useCustomerAuth();
  const { productIds, syncFromServer } = useWishlist();
  const { data: storefront, loadBootstrap } = useStorefrontData();
  const { addToast } = useToast();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("orders");

  // Profile form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gstin, setGstin] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // New address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState<"Home" | "Work" | "Other">("Home");
  const [addrName, setAddrName] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrLandmark, setAddrLandmark] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("Delhi");
  const [addrPin, setAddrPin] = useState("");

  useEffect(() => {
    setMounted(true);
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (!mounted) return;
    if (token) {
      refreshAccount();
      syncFromServer(token);
    }
  }, [mounted, token, refreshAccount, syncFromServer]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
      setGstin(user.gstin || "");
    }
  }, [user]);

  if (!mounted) {
    return <div className="mx-auto max-w-5xl px-4 py-12 font-mono text-sm">Loading account...</div>;
  }

  if (!user || !token) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-5">
        <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-8 shadow-retro space-y-4">
          <UserIcon className="mx-auto h-12 w-12 text-floof-plum" />
          <h1 className="font-display text-3xl text-floof-plum">Your PRIMOVA Foods Account</h1>
          <p className="text-sm font-medium text-floof-brown/80">
            Sign in or register to view saved shipping addresses, your wishlist, and order tracking.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/login" className="floof-btn-primary text-xs px-7">
              Customer Sign In
            </Link>
            <Link href="/register" className="floof-btn-secondary text-xs px-6">
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const wishlistProducts = (storefront?.products || []).filter((p) => productIds.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await floofApi.updateProfile({ name: name.trim(), phone: phone.trim(), gstin: gstin.trim() }, token);
      await refreshAccount();
      addToast("Profile saved", undefined, "success");
    } catch (err) {
      addToast("Update failed", err instanceof Error ? err.message : "Could not save profile.", "warning");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await floofApi.createAddress(
        {
          label: addrLabel,
          fullName: addrName.trim(),
          phone: addrPhone.trim(),
          street: addrStreet.trim(),
          landmark: addrLandmark.trim() || undefined,
          city: addrCity.trim(),
          state: addrState.trim(),
          pincode: addrPin.trim(),
          isDefault: addresses.length === 0,
        },
        token
      );
      await refreshAccount();
      setShowAddAddress(false);
      setAddrStreet("");
      setAddrLandmark("");
      setAddrPin("");
      addToast("Address saved", undefined, "success");
    } catch (err) {
      addToast("Address error", err instanceof Error ? err.message : "Invalid address.", "warning");
    }
  };

  const handleDeleteAddress = async (id: number) => {
    await floofApi.deleteAddress(id, token);
    await refreshAccount();
    addToast("Address removed", undefined, "info");
  };

  const handleSetDefault = async (id: number) => {
    await floofApi.setDefaultAddress(id, token);
    await refreshAccount();
    addToast("Default address updated", undefined, "success");
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 shadow-retro">
        <div>
          <span className="font-mono text-xs font-black uppercase tracking-widest text-floof-red">
            Customer Account
          </span>
          <h1 className="font-display text-3xl sm:text-4xl text-floof-plum">{user.name}</h1>
          <p className="text-xs font-mono text-floof-brown/75">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === "staff" && (
            <Link href="/admin" className="floof-btn-secondary py-2 px-4 text-xs">
              <Shield className="h-4 w-4 text-floof-plum" />
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-ivory px-4 py-2 font-mono text-xs font-bold text-floof-red hover:bg-floof-red hover:text-floof-cream"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "orders", label: `Order History (${orders.length})`, icon: Package },
          { key: "wishlist", label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
          { key: "addresses", label: `Saved Addresses (${addresses.length})`, icon: MapPin },
          { key: "profile", label: "Profile Settings", icon: UserIcon },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as Tab)}
              className={`inline-flex items-center gap-2 rounded-full border-2 border-floof-brown px-4 py-2 font-mono text-xs font-extrabold transition ${
                activeTab === t.key
                  ? "bg-floof-plum text-floof-cream shadow-retro-sm"
                  : "bg-floof-paper text-floof-brown hover:bg-floof-yellow"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-8 text-center">
              <p className="font-display text-2xl text-floof-plum">No orders recorded yet</p>
              <p className="mt-1 text-sm text-floof-brown/75">
                Once you submit an order request at checkout, it will appear here with real
                fulfilment updates.
              </p>
              <Link href="/shop" className="mt-4 floof-btn-primary text-xs">
                Shop PRIMOVA Foods
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-5 sm:p-6 shadow-retro-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-floof-brown/25 pb-3">
                  <div>
                    <p className="font-mono text-sm font-black text-floof-plum">{ord.order_number}</p>
                    <p className="text-xs text-floof-brown/70">
                      Placed {formatIndianDate(ord.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-floof-brown bg-floof-yellow px-3 py-0.5 font-mono text-[10px] font-black uppercase">
                      {ord.fulfilment_status}
                    </span>
                    <span className="font-mono text-sm font-black text-floof-plum">
                      {formatPricePaise(ord.total_paise)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        <strong>{it.product_name_snapshot}</strong> ({it.pack_size_snapshot}) ×{" "}
                        {it.quantity}
                      </span>
                      <span className="font-mono font-bold">
                        {formatPricePaise(it.line_total_paise)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                  <span className="font-mono text-floof-brown/75">
                    Payment: {ord.payment_method_label || "Online Payments Coming Soon"}
                  </span>
                  <Link
                    href={`/track-order?order=${encodeURIComponent(ord.order_number)}`}
                    className="font-mono font-extrabold text-floof-blue hover:underline"
                  >
                    Open Live Order Tracking →
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "wishlist" && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-8 text-center">
              <p className="font-display text-2xl text-floof-plum">Your wishlist is empty</p>
              <Link href="/shop" className="mt-4 floof-btn-primary text-xs">
                Discover Flavours
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistProducts.map((p) => (
                <FloofProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "addresses" && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="floof-btn-primary py-2 px-5 text-xs"
            >
              <Plus className="h-4 w-4" /> Add New Address
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-6 shadow-retro-sm grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div>
                <label className="block font-mono text-[11px] font-black uppercase mb-1">Label</label>
                <select
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value as "Home" | "Work" | "Other")}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] font-black uppercase mb-1">
                  Recipient Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-black uppercase mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-black uppercase mb-1">
                  PIN Code (6 digits) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value.replace(/\D+/g, ""))}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-sm font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[11px] font-black uppercase mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-black uppercase mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] font-black uppercase mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAddress(false)}
                  className="floof-btn-secondary py-2 px-4 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="floof-btn-primary py-2 px-5 text-xs">
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-5 shadow-retro-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-floof-brown bg-floof-yellow px-3 py-0.5 font-mono text-[10px] font-black uppercase">
                    {addr.label} {addr.is_default ? "• Default" : ""}
                  </span>
                  <div className="flex items-center gap-2">
                    {!addr.is_default && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="font-mono text-[11px] font-bold text-floof-blue hover:underline"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-floof-brown/60 hover:text-floof-red"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="font-extrabold text-sm text-floof-plum">{addr.full_name}</p>
                <p className="text-xs text-floof-brown/85">
                  {addr.street_line1}, {addr.city}, {addr.state} - {addr.pincode}
                </p>
                <p className="font-mono text-xs text-floof-brown/75">{addr.phone}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg rounded-3xl border-2 border-floof-brown bg-floof-paper p-6 shadow-retro-sm space-y-4"
        >
          <h2 className="font-display text-2xl text-floof-plum">Profile Details</h2>
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">
              GSTIN (Optional for B2B/Café Buyers)
            </label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 font-mono text-sm font-bold"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="floof-btn-primary text-xs">
            {savingProfile ? "Saving..." : "Update Profile"}
          </button>
        </form>
      )}
    </div>
  );
}
