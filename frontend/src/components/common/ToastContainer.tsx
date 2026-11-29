"use client";

import React from "react";
import { useToast } from "@/hooks/useToast";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.94 }}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border-2 border-floof-brown bg-floof-paper p-4 text-floof-brown shadow-retro"
          >
            {toast.type === "success" && (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
            )}
            {toast.type === "warning" && (
              <AlertCircle className="w-5 h-5 text-floof-red flex-shrink-0 mt-0.5" />
            )}
            {toast.type === "info" && (
              <Info className="w-5 h-5 text-floof-blue flex-shrink-0 mt-0.5" />
            )}

            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold font-sans text-floof-plum">
                {toast.title}
              </div>
              {toast.description && (
                <div className="text-xs font-medium text-floof-brown/80 mt-0.5 leading-snug">
                  {toast.description}
                </div>
              )}
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-floof-brown/60 hover:text-floof-brown p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
