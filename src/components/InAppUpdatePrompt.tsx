import { useCallback, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import {
  AppUpdate,
  AppUpdateAvailability,
  FlexibleUpdateInstallStatus,
} from "@capawesome/capacitor-app-update";
import { Crown, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Google Play In-App Updates (FLEXIBLE flow).
 *
 * Android only – on web/iOS every call is skipped silently.
 * Uses the official Play Core AppUpdateManager via the Capacitor bridge,
 * so the "available version" always comes from Google Play (no hardcoded
 * version numbers, no localStorage faking).
 */
const isAndroidNative = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

export function InAppUpdatePrompt() {
  const [showAvailable, setShowAvailable] = useState(false);
  const [showReady, setShowReady] = useState(false);
  const [starting, setStarting] = useState(false);

  // "Later" only silences the prompt for the current app session.
  const dismissedThisSession = useRef(false);
  const downloading = useRef(false);

  const checkForUpdate = useCallback(async () => {
    if (!isAndroidNative()) return;
    try {
      const info = await AppUpdate.getAppUpdateInfo();

      // An update that was already downloaded (e.g. before the app was
      // backgrounded) must be completed, not restarted.
      if (info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
        setShowAvailable(false);
        setShowReady(true);
        return;
      }

      // Already downloading in the background – stay quiet.
      if (
        info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADING ||
        info.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS
      ) {
        downloading.current = true;
        return;
      }

      if (
        info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE &&
        !dismissedThisSession.current &&
        !downloading.current
      ) {
        setShowAvailable(true);
      }
    } catch {
      // Play Services unavailable / sideloaded build – fail silently.
    }
  }, []);

  useEffect(() => {
    if (!isAndroidNative()) return;

    let stateListener: { remove: () => void } | undefined;
    let resumeListener: { remove: () => void } | undefined;

    void (async () => {
      stateListener = await AppUpdate.addListener(
        "onFlexibleUpdateStateChange",
        (state) => {
          if (state.installStatus === FlexibleUpdateInstallStatus.DOWNLOADING) {
            downloading.current = true;
          }
          if (state.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
            downloading.current = false;
            setShowAvailable(false);
            setShowReady(true);
          }
          if (state.installStatus === FlexibleUpdateInstallStatus.FAILED) {
            downloading.current = false;
          }
        },
      );

      resumeListener = await CapApp.addListener("resume", () => {
        void checkForUpdate();
      });

      // Startup check
      void checkForUpdate();
    })();

    return () => {
      stateListener?.remove();
      resumeListener?.remove();
    };
  }, [checkForUpdate]);

  const startUpdate = async () => {
    setStarting(true);
    try {
      await AppUpdate.startFlexibleUpdate();
      downloading.current = true;
      setShowAvailable(false);
    } catch {
      setShowAvailable(false);
    } finally {
      setStarting(false);
    }
  };

  const completeUpdate = async () => {
    try {
      await AppUpdate.completeFlexibleUpdate();
    } catch {
      setShowReady(false);
    }
  };

  const later = () => {
    dismissedThisSession.current = true;
    setShowAvailable(false);
  };

  if (!isAndroidNative()) return null;

  return (
    <>
      <Dialog open={showAvailable} onOpenChange={(o) => !o && later()}>
        <DialogContent className="max-w-[340px] rounded-3xl border-primary/20 text-center">
          <DialogHeader className="items-center space-y-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Crown className="h-8 w-8 text-primary" />
            </div>
            <DialogTitle className="text-xl font-bold">Update available</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              A new version of Kota Kings SA is available with improvements and fixes.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col gap-2">
            <Button onClick={startUpdate} disabled={starting} className="w-full gap-2">
              <Download className="h-4 w-4" />
              {starting ? "Starting…" : "Update now"}
            </Button>
            <Button variant="ghost" onClick={later} className="w-full">
              Later
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showReady} onOpenChange={(o) => !o && setShowReady(false)}>
        <DialogContent className="max-w-[340px] rounded-3xl border-primary/20 text-center">
          <DialogHeader className="items-center space-y-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <RefreshCw className="h-8 w-8 text-primary" />
            </div>
            <DialogTitle className="text-xl font-bold">Update ready</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              The latest version of Kota Kings SA is ready. Restart the app to finish the
              update.
            </DialogDescription>
          </DialogHeader>
          <Button onClick={completeUpdate} className="mt-2 w-full gap-2">
            <RefreshCw className="h-4 w-4" />
            Restart &amp; update
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default InAppUpdatePrompt;
