"use client";

import { useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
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
import { ArrowSquareOutIcon, CheckIcon, LinkSimpleIcon, PencilLineIcon } from "@phosphor-icons/react";

interface PublishToggleProps {
  videoId: string;
  currentStatus: "draft" | "published" | "archived";
  publicUrl: string | null;
}

export function PublishToggle({
  videoId,
  currentStatus,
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
      <div className="rounded-lg border border-base-300 bg-base-100 p-4 sm:p-6">
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-base-content">Archived</h3>
            <p className="mt-1 text-sm text-base-content/70">
              This video is archived and not visible to the public.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              onClick={handleUnarchive}
              disabled={isPending}
              className="btn w-full sm:w-auto"
            >
              {isPending ? "Restoring..." : "Restore to Draft"}
            </button>
            <AlertDialog>
              <AlertDialogTrigger>
                <button
                  disabled={isPending}
                  className="btn w-full sm:w-auto"
                >
                  Delete Permanently
                </button>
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
                    variant="destructive"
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
    <div className="rounded-lg border border-base-300 bg-base-100 p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isPublished
                ? "bg-success/15 text-success"
                : "bg-warning/15 text-warning"
            }`}
          >
            {isPublished ? (
              <CheckIcon className="h-5 w-5" />
            ) : (
              <PencilLineIcon className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-base-content">
              {isPublished ? "Published" : "Draft"}
            </h3>
            <p className="mt-0.5 text-sm text-base-content/70">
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
              disabled={isPending}
            />
            <label htmlFor="publish-toggle" className="text-sm font-medium sr-only">
              {isPublished ? "Unpublish" : "Publish"}
            </label>
          </div>
        </div>
      </div>

      {isPublished && publicUrl && (
        <div className="mt-4 flex flex-col gap-3 rounded-md border border-base-300 bg-base-200/50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-hidden min-w-0">
            <LinkSimpleIcon className="h-4 w-4 shrink-0 text-base-content/70" />
            <code className="truncate text-xs text-base-content/70 sm:text-sm">
              {publicUrl}
            </code>
          </div>
          <button
            className="btn shrink-0 w-full sm:w-auto"
          >
            <a href={publicUrl} target="_blank" rel="noopener noreferrer">
              <ArrowSquareOutIcon className="mr-1 h-4 w-4" />
              View
            </a>
          </button>
        </div>
      )}

      <div className="mt-4 border-t border-base-300 pt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-base-content/70">
            Want to hide this video?
          </p>
          <AlertDialog>
            <AlertDialogTrigger>
              <button
                className="btn text-base-content/70 w-full sm:w-auto"
              >
                Archive video
              </button>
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
