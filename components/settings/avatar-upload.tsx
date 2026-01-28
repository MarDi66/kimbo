"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  updateAvatar,
  removeAvatar,
  type SettingsState,
} from "@/app/(dashboard)/dashboard/settings/actions";
import type { Profile } from "@/types/database";
import { Check, Loader2, Plus, Trash2, Upload } from "lucide-react";

interface AvatarUploadProps {
  profile: Profile;
}

export function AvatarUpload({ profile }: AvatarUploadProps) {
  const [state, formAction, isPending] = useActionState<
    SettingsState | null,
    FormData
  >(updateAvatar, null);

  const [isRemoving, setIsRemoving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get initials for avatar fallback
  const getInitials = () => {
    if (profile.display_name) {
      return profile.display_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return profile.username.slice(0, 2).toUpperCase();
  };

  // Show toast on state change
  useEffect(() => {
    if (state?.success) {
      toast.success(state.message || "Avatar updated!");
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } else if (state?.error) {
      toast.error(state.error);
    }
  }, [state]);

  const handleFileSelect = (file: File) => {
    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Please upload a valid image file (JPEG, PNG, GIF, or WebP)");
      return;
    }

    // Validate file size (max 2MB)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("Image must be less than 2MB");
      return;
    }

    // Create preview URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    // Auto-submit the form
    if (fileInputRef.current) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleRemoveAvatar = async () => {
    setIsRemoving(true);
    try {
      const result = await removeAvatar();
      if (result.success) {
        toast.success(result.message || "Avatar removed!");
        setPreviewUrl(null);
      } else if (result.error) {
        toast.error(result.error);
      }
    } catch {
      toast.error("Failed to remove avatar");
    } finally {
      setIsRemoving(false);
    }
  };

  const handleCancelPreview = () => {
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const displayUrl = previewUrl || profile.avatar_url;

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-lg sm:text-xl">Profile Picture</CardTitle>
        <CardDescription className="text-sm">
          Upload a photo to personalize your profile
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          {/* Avatar Preview */}
          <div className="relative">
            <Avatar className="h-24 w-24 sm:h-32 sm:w-32">
              <AvatarImage
                src={displayUrl || undefined}
                alt={profile.display_name || profile.username}
              />
              <AvatarFallback className="text-2xl sm:text-3xl">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            {previewUrl && (
              <div className="absolute -bottom-1 -right-1 rounded-full bg-yellow-500 p-1">
                <Plus className="h-3 w-3 text-white" />
              </div>
            )}
          </div>

          {/* Upload Form */}
          <div className="w-full flex-1">
            <form action={formAction}>
              {/* Drop Zone */}
              <div
                className={`relative rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
                  dragActive
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  name="avatar"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleInputChange}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <div className="space-y-2">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Drop an image here, or click to browse
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      JPEG, PNG, GIF, or WebP. Max 2MB.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {previewUrl ? (
                  <>
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="w-full sm:w-auto"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Check className="mr-2 h-4 w-4" />
                          Save Photo
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancelPreview}
                      disabled={isPending}
                      className="w-full sm:w-auto"
                    >
                      Cancel
                    </Button>
                  </>
                ) : profile.avatar_url ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleRemoveAvatar}
                    disabled={isRemoving}
                    className="w-full sm:w-auto"
                  >
                    {isRemoving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Removing...
                      </>
                    ) : (
                      <>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Remove Photo
                      </>
                    )}
                  </Button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
