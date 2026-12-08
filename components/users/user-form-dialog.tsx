"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  UserCog,
  UserPlus,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  StaffAccountStatus,
  StaffUserView,
} from "@/features/users/user-management.types";
import {
  createStaffUserSchema,
  editStaffUserSchema,
  type CreateStaffUserFormData,
  type EditStaffUserFormData,
} from "@/lib/validations/user.schema";
import { zodResolver } from "@/lib/zod-resolver";
import { useAuthStore } from "@/stores/auth.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingUser: StaffUserView | null;
}

export function UserFormDialog({
  open,
  onOpenChange,
  editingUser,
}: UserFormDialogProps) {
  const isEditing = editingUser !== null;
  const createUser = useUserManagementStore((s) => s.createUser);
  const updateUser = useUserManagementStore((s) => s.updateUser);
  const roles = useRoleManagementStore((s) => s.roles);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);
  const activeAuthUser = useAuthStore((s) => s.user);
  const loadAuthUser = useAuthStore((s) => s.loadUser);

  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const createForm = useForm<CreateStaffUserFormData>({
    resolver: zodResolver(createStaffUserSchema),
    defaultValues: {
      fullName: "",
      username: "",
      password: "",
      confirmPassword: "",
      mobile: "",
      roleId: "role-cashier",
      status: "Active",
    },
    mode: "onTouched",
  });

  const editForm = useForm<EditStaffUserFormData>({
    resolver: zodResolver(editStaffUserSchema),
    defaultValues: {
      fullName: "",
      username: "",
      mobile: "",
      roleId: "role-cashier",
      status: "Active",
    },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!open) return;
    // Always refresh roles from storage when the dialog opens to avoid stale role lists
    loadRoles();
    const latestRoles = useRoleManagementStore.getState().roles;

    if (editingUser) {
      const assignedRoleExists = latestRoles.some(
        (r) => r.id === editingUser.roleId
      );
      editForm.reset({
        fullName: editingUser.fullName,
        username: editingUser.username,
        mobile: editingUser.mobile ?? "",
        roleId: assignedRoleExists ? editingUser.roleId : "",
        status: editingUser.status,
      });

      if (!assignedRoleExists) {
        editForm.setError("roleId", {
          type: "manual",
          message:
            "The previously assigned role is no longer available. Please select a valid role.",
        });
      }
    } else {
      const defaultRoleId =
        latestRoles.find((r) => r.id === "role-cashier")?.id ??
        latestRoles[0]?.id ??
        "";
      createForm.reset({
        fullName: "",
        username: "",
        password: "",
        confirmPassword: "",
        mobile: "",
        roleId: defaultRoleId,
        status: "Active",
      });
    }
  }, [open, editingUser, createForm, editForm, loadRoles]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    setSubmitError("");
    setShowPassword(false);
    onOpenChange(nextOpen);
  };

  const handleCreateSubmit = async (data: CreateStaffUserFormData) => {
    if (submitting) return;
    setSubmitError("");
    setSubmitting(true);
    try {
      const result = await createUser({
        fullName: data.fullName,
        username: data.username,
        password: data.password,
        confirmPassword: data.confirmPassword,
        mobile: data.mobile || undefined,
        roleId: data.roleId,
        status: data.status,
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

  const handleEditSubmit = (data: EditStaffUserFormData) => {
    if (!editingUser || submitting) return;
    setSubmitError("");
    setSubmitting(true);
    try {
      const result = updateUser(editingUser.id, {
        fullName: data.fullName,
        username: data.username,
        mobile: data.mobile || undefined,
        roleId: data.roleId,
        status: data.status,
      });

      if (!result.success) {
        setSubmitError(result.message);
        toast.error(result.message);
        return;
      }

      // If the currently signed-in staff user was edited, keep session consistent
      if (activeAuthUser && activeAuthUser.id === editingUser.id) {
        loadAuthUser();
      }

      toast.success(result.message);
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[500px]">
        <DialogHeader className="border-b border-[var(--sa-border)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              {isEditing ? <UserCog size={18} /> : <UserPlus size={18} />}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-[var(--sa-text-primary)]">
                {isEditing ? "Edit Staff User" : "Create Staff User"}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-[var(--sa-text-secondary)]">
                {isEditing
                  ? "Update staff profile details, assigned role, or account status."
                  : "Add a new staff account for this restaurant installation."}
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

        {isEditing ? (
          <form
            onSubmit={editForm.handleSubmit(handleEditSubmit)}
            className="space-y-5"
            noValidate
          >
            <div className="space-y-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                Account Identity
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="edit-fullName">Full Name *</Label>
                <Input
                  id="edit-fullName"
                  placeholder="e.g., Priya Sharma"
                  {...editForm.register("fullName")}
                />
                {editForm.formState.errors.fullName && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {editForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-username">Username *</Label>
                  <Input
                    id="edit-username"
                    placeholder="e.g., priya.cashier"
                    {...editForm.register("username")}
                  />
                  {editForm.formState.errors.username && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {editForm.formState.errors.username.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-mobile">Mobile Number</Label>
                  <Input
                    id="edit-mobile"
                    placeholder="e.g., 9876543210"
                    {...editForm.register("mobile")}
                  />
                  {editForm.formState.errors.mobile && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {editForm.formState.errors.mobile.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-[var(--sa-border)] pt-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                Role &amp; Access
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-role">Role *</Label>
                  <Select
                    value={editForm.watch("roleId")}
                    onValueChange={(val) =>
                      editForm.setValue("roleId", val, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger id="edit-role">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.isSystem
                            ? `${role.name} (System)`
                            : `${role.name} (Custom)`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {editForm.formState.errors.roleId && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {editForm.formState.errors.roleId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-status">Account Status *</Label>
                  <Select
                    value={editForm.watch("status")}
                    onValueChange={(val) =>
                      editForm.setValue("status", val as StaffAccountStatus, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger id="edit-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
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
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form
            onSubmit={createForm.handleSubmit(handleCreateSubmit)}
            className="space-y-5"
            noValidate
          >
            <div className="space-y-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                Account Identity
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="create-fullName">Full Name *</Label>
                <Input
                  id="create-fullName"
                  placeholder="e.g., Priya Sharma"
                  {...createForm.register("fullName")}
                />
                {createForm.formState.errors.fullName && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {createForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="create-username">Username *</Label>
                  <Input
                    id="create-username"
                    placeholder="e.g., priya.cashier"
                    {...createForm.register("username")}
                  />
                  {createForm.formState.errors.username && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {createForm.formState.errors.username.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="create-mobile">Mobile Number</Label>
                  <Input
                    id="create-mobile"
                    placeholder="e.g., 9876543210"
                    {...createForm.register("mobile")}
                  />
                  {createForm.formState.errors.mobile && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {createForm.formState.errors.mobile.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-[var(--sa-border)] pt-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                Security Credentials
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="create-password">Password *</Label>
                  <div className="relative">
                    <Input
                      id="create-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Min 4 characters"
                      className="pr-9"
                      {...createForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  {createForm.formState.errors.password && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {createForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="create-confirmPassword">
                    Confirm Password *
                  </Label>
                  <Input
                    id="create-confirmPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter password"
                    {...createForm.register("confirmPassword")}
                  />
                  {createForm.formState.errors.confirmPassword && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {createForm.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>
              </div>
              <p className="text-[11.5px] text-[var(--sa-text-secondary)]">
                Passwords are salted and hashed locally before storage.
              </p>
            </div>

            <div className="space-y-3.5 border-t border-[var(--sa-border)] pt-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                Role &amp; Access
              </p>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="create-role">Role *</Label>
                  <Select
                    value={createForm.watch("roleId")}
                    onValueChange={(val) =>
                      createForm.setValue("roleId", val, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger id="create-role">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.isSystem
                            ? `${role.name} (System)`
                            : `${role.name} (Custom)`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {createForm.formState.errors.roleId && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {createForm.formState.errors.roleId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="create-status">Account Status *</Label>
                  <Select
                    value={createForm.watch("status")}
                    onValueChange={(val) =>
                      createForm.setValue("status", val as StaffAccountStatus, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger id="create-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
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
                Create User
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
