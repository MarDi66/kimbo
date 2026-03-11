"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
import { deleteAccount } from "@/app/(dashboard)/dashboard/settings/actions";
import { signOut } from "@/app/(auth)/actions";
import { SpinnerGapIcon, TrashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
    <Card className="border-destructive/20 bg-destructive/5">
      <CardHeader>
        <CardTitle className="text-destructive">Danger Zone</CardTitle>
        <CardDescription>Irreversible and destructive actions.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-error/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h4 className="font-medium text-base-content">Delete Account</h4>
              <p className="text-sm text-base-content/70">
                Permanently delete your account and all of your data. This action
                cannot be undone.
              </p>
            </div>
              <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <AlertDialogTrigger>
                <Button className="w-full shrink-0 sm:w-auto">
                  <TrashIcon className="mr-2 h-4 w-4" />
                  Delete Account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="max-w-md">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-error">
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
                    <span className="badge block font-medium text-error">
                      This action cannot be undone.
                    </span>
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <div className="space-y-2 py-2">
                  <label htmlFor="confirm-delete" className="text-sm font-medium text-sm">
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
                        ? "border-error focus-visible:ring-destructive"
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
                    variant="destructive"
                    className="w-full sm:w-auto"
                  >
                    {isDeleting ? (
                      <>
                        <SpinnerGapIcon className="mr-2 h-4 w-4 animate-spin" />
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
      </CardContent>
    </Card>
  );
}
