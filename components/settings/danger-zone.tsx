"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount } from "@/app/(dashboard)/dashboard/settings/actions";
import { signOut } from "@/app/(auth)/actions";
import { Loader2, Trash2 } from "lucide-react";

interface DangerZoneProps {
  username: string;
}

export function DangerZone({ username }: DangerZoneProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const isConfirmValid = confirmText === username;

  const handleDeleteAccount = async () => {
    if (!isConfirmValid) return;

    setIsDeleting(true);
    try {
      const result = await deleteAccount();
      if (result.success) {
        toast.success("Account deleted successfully");
        await signOut();
        router.push("/");
      } else if (result.error) {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to delete account");
    } finally {
      setIsDeleting(false);
      setDialogOpen(false);
    }
  };

  return (
    <div className="border-destructive/50 bg-destructive/5">
      <div>
        <div className="text-lg text-destructive sm:text-xl">
          Danger Zone
        </div>
        <div className="text-sm">
          Irreversible and destructive actions
        </div>
      </div>
      <div>
        <div className="space-y-4">
          {/* Delete Account */}
          <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h4 className="font-medium text-foreground">Delete Account</h4>
              <p className="text-sm text-muted-foreground">
                Permanently delete your account and all of your data. This action
                cannot be undone.
              </p>
            </div>
            <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <AlertDialogTrigger>
                <button
                  className="btn w-full shrink-0 sm:w-auto"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Account
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="max-w-md">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-destructive">
                    Delete your account?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="space-y-3">
                    <span className="badge block">
                      This will permanently delete your account and all associated
                      data, including:
                    </span>
                    <ul className="list-disc space-y-1 pl-4 text-sm">
                      <li>All your videos and hybrid pages</li>
                      <li>Your profile information</li>
                      <li>All crawler logs and analytics</li>
                    </ul>
                    <span className="badge block font-medium text-destructive">
                      This action cannot be undone.
                    </span>
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="space-y-2 py-2">
                  <label htmlFor="confirm-delete" className="label-text text-sm">
                    Type <span className="badge font-mono font-bold">{username}</span> to
                    confirm
                  </label>
                  <input
                    id="confirm-delete"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder={username}
                    className={`input w-full ${
                      confirmText && !isConfirmValid
                        ? "border-destructive focus-visible:ring-destructive"
                        : ""
                    }`}
                  />
                </div>

                <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
                  <AlertDialogCancel
                    onClick={() => setConfirmText("")}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAccount}
                    disabled={!isConfirmValid || isDeleting}
                    className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 sm:w-auto"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      "Delete Account"
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </div>
  );
}
