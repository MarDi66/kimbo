"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
import {
  publishVideo,
  unpublishVideo,
  archiveVideo,
  deleteVideo,
} from "@/app/(dashboard)/dashboard/videos/actions";
import { toast } from "sonner";

interface PublishToggleProps {
  videoId: string;
  currentStatus: "draft" | "published" | "archived";
  hasIntroduction: boolean;
  publicUrl: string | null;
}

export function PublishToggle({
  videoId,
  currentStatus,
  hasIntroduction,
  publicUrl,
}: PublishToggleProps) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(currentStatus);

  const isPublished = status === "published";

  const handleTogglePublish = () => {
    if (isPublished) {
      startTransition(async () => {
        const result = await unpublishVideo(videoId);
        if (result.error) {
          toast.error(result.error);
        } else {
          setStatus("draft");
          toast.success(result.message);
        }
      });
    } else {
      startTransition(async () => {
        const result = await publishVideo(videoId);
        if (result.error) {
          toast.error(result.error);
        } else {
          setStatus("published");
          toast.success(result.message);
        }
      });
    }
  };

  const handleArchive = () => {
    startTransition(async () => {
      const result = await archiveVideo(videoId);
      if (result.error) {
        toast.error(result.error);
      } else {
        setStatus("archived");
        toast.success(result.message);
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      await deleteVideo(videoId);
    });
  };

  const handleUnarchive = () => {
    startTransition(async () => {
      const result = await unpublishVideo(videoId);
      if (result.error) {
        toast.error(result.error);
      } else {
        setStatus("draft");
        toast.success("Video restored to draft");
      }
    });
  };

  if (status === "archived") {
    return (
      <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-foreground">Archived</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              This video is archived and not visible to the public.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              onClick={handleUnarchive}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              {isPending ? "Restoring..." : "Restore to Draft"}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  disabled={isPending}
                  className="w-full sm:w-auto"
                >
                  Delete Permanently
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this video?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete
                    the video and all associated hybrid page content.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isPublished
                ? "bg-green-500/10 text-green-600 dark:text-green-400"
                : "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
            }`}
          >
            {isPublished ? (
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground">
              {isPublished ? "Published" : "Draft"}
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {isPublished
                ? "Your hybrid page is live and visible to AI bots"
                : "Your hybrid page is not yet visible to the public"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="flex items-center gap-2">
            <Switch
              id="publish-toggle"
              checked={isPublished}
              onCheckedChange={handleTogglePublish}
              disabled={isPending || (!hasIntroduction && !isPublished)}
            />
            <Label htmlFor="publish-toggle" className="sr-only">
              {isPublished ? "Unpublish" : "Publish"}
            </Label>
          </div>
        </div>
      </div>

      {!hasIntroduction && !isPublished && (
        <div className="mt-4 rounded-md border border-yellow-500/20 bg-yellow-500/10 p-3">
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            <strong>Note:</strong> You need to add an introduction before you
            can publish your hybrid page.
          </p>
        </div>
      )}

      {isPublished && publicUrl && (
        <div className="mt-4 flex flex-col gap-3 rounded-md border border-border bg-muted/50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-hidden min-w-0">
            <svg
              className="h-4 w-4 shrink-0 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
            <code className="truncate text-xs text-muted-foreground sm:text-sm">
              {publicUrl}
            </code>
          </div>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="shrink-0 w-full sm:w-auto"
          >
            <a href={publicUrl} target="_blank" rel="noopener noreferrer">
              <svg
                className="mr-1 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
              View
            </a>
          </Button>
        </div>
      )}

      <div className="mt-4 border-t border-border pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Want to hide this video?
          </p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground w-full sm:w-auto"
              >
                Archive video
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Archive this video?</AlertDialogTitle>
                <AlertDialogDescription>
                  Archiving will unpublish the video and hide it from your video
                  list. You can restore it later from the archived section.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleArchive}>
                  Archive
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
