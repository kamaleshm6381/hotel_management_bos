"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  KeyRound,
  Loader2,
  Shield,
  ShieldPlus,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RoleRecord } from "@/features/roles/role-management.types";
import {
  roleFormSchema,
  type RoleFormData,
} from "@/lib/validations/role.schema";
import { zodResolver } from "@/lib/zod-resolver";
import { useRoleManagementStore } from "@/stores/role-management.store";

interface RoleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRole: RoleRecord | null;
  onManagePermissions?: (role: RoleRecord) => void;
}

export function RoleFormDialog({
  open,
  onOpenChange,
  editingRole,
  onManagePermissions,
}: RoleFormDialogProps) {
  const isEditing = editingRole !== null;
  const createCustomRole = useRoleManagementStore((s) => s.createCustomRole);
  const updateCustomRole = useRoleManagementStore((s) => s.updateCustomRole);

  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<RoleFormData>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!open) return;
    if (editingRole) {
      form.reset({
        name: editingRole.name,
        description: editingRole.description,
      });
    } else {
      form.reset({
        name: "",
        description: "",
      });
    }
  }, [open, editingRole, form]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    setSubmitError("");
    onOpenChange(nextOpen);
  };

  const onSubmit = (data: RoleFormData) => {
    if (submitting) return;
    setSubmitError("");
    setSubmitting(true);

    try {
      const result = isEditing
        ? updateCustomRole(editingRole.id, {
            name: data.name,
            description: data.description ?? "",
          })
        : createCustomRole({
            name: data.name,
            description: data.description ?? "",
          });

      if (!result.success) {
        setSubmitError(result.message);
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[460px]">
        <DialogHeader className="border-b border-[var(--sa-border)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              {isEditing ? <Shield size={18} /> : <ShieldPlus size={18} />}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-[var(--sa-text-primary)]">
                {isEditing ? "Edit Custom Role" : "Create Custom Role"}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-[var(--sa-text-secondary)]">
                {isEditing
                  ? "Update the custom role name or description. Assigned staff users reflect changes automatically."
                  : "Add a custom role for this restaurant installation."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="role-name">Role Name *</Label>
            <Input
              id="role-name"
              placeholder="e.g., Kitchen Supervisor"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="role-description">Role Description</Label>
            <Input
              id="role-description"
              placeholder="Brief summary of responsibilities"
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 dark:bg-[#141619]">
            {isEditing && onManagePermissions ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[var(--sa-text-secondary)]">
                  Configure page &amp; action access for this role.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onManagePermissions(editingRole);
                  }}
                  className="h-7 shrink-0 gap-1 text-xs"
                >
                  <KeyRound size={12} />
                  <span>Permissions</span>
                </Button>
              </div>
            ) : (
              <p className="text-xs text-[var(--sa-text-secondary)]">
                New custom roles start with no permissions (default-deny). Use{" "}
                <span className="font-medium text-[var(--sa-text-primary)]">
                  Permissions
                </span>{" "}
                in the role table to grant page and action access.
              </p>
            )}
          </div>

          <DialogFooter className="border-t border-[var(--sa-border)] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && (
                <Loader2 size={14} className="mr-1.5 animate-spin" />
              )}
              {isEditing ? "Save Changes" : "Create Role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
