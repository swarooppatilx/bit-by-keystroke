"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

const ToastContext = React.createContext<{
    toasts: Toast[]
    addToast: (toast: Omit<Toast, "id">) => void
    removeToast: (id: string) => void
}>({
    toasts: [],
    addToast: () => { },
    removeToast: () => { },
})

export type Toast = {
    id: string
    title?: string
    description?: string
    variant?: "default" | "success" | "error" | "warning"
    duration?: number
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = React.useState<Toast[]>([])

    const addToast = React.useCallback((toast: Omit<Toast, "id">) => {
        const id = Math.random().toString(36).substring(2, 9)
        const newToast = { ...toast, id }
        setToasts((prev) => [...prev, newToast])

        const duration = toast.duration ?? 3000
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id))
        }, duration)
    }, [])

    const removeToast = React.useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
    }, [])

    return (
        <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
            {children}
            <div className="fixed bottom-0 right-0 z-50 p-4 space-y-2 max-w-md w-full">
                {toasts.map((toast) => (
                    <ToastComponent key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    )
}

function ToastComponent({ toast, onClose }: { toast: Toast; onClose: () => void }) {
    const variants = {
        default: "bg-background border-border",
        success: "bg-background border-success text-success",
        error: "bg-background border-destructive text-destructive",
        warning: "bg-background border-accent text-accent",
    }

    return (
        <div
            className={cn(
                "border-l-4 rounded-lg p-4 shadow-lg animate-in slide-in-from-right",
                variants[toast.variant || "default"]
            )}
        >
            <div className="flex justify-between items-start">
                <div className="flex-1">
                    {toast.title && (
                        <div className="font-semibold text-sm mb-1">{toast.title}</div>
                    )}
                    {toast.description && (
                        <div className="text-sm text-muted-foreground">{toast.description}</div>
                    )}
                </div>
                <button
                    onClick={onClose}
                    className="ml-4 text-muted-foreground hover:text-foreground transition"
                >
                    ×
                </button>
            </div>
        </div>
    )
}

export function useToast() {
    const context = React.useContext(ToastContext)
    if (!context) {
        throw new Error("useToast must be used within ToastProvider")
    }
    return context
}
