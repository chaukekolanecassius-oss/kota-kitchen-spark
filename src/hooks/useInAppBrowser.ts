import { useMemo } from 'react';

export function useInAppBrowser() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';

  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  // Common in-app browser identifiers
  const isFacebook = /FBAN|FBAV|Facebook/i.test(ua);
  const isInstagram = /Instagram/i.test(ua);
  const isMessenger = /Messenger/i.test(ua);
  const isTwitter = /Twitter/i.test(ua);
  const isLinkedIn = /LinkedInApp/i.test(ua);
  const isPinterest = /Pinterest/i.test(ua);
  const isSnapchat = /Snapchat/i.test(ua);
  const isMiui = /MiuiBrowser/i.test(ua);
  const isHeyTap = /HeyTapBrowser/i.test(ua);
  const isLine = /Line/i.test(ua);
  const isInApp = isFacebook || isInstagram || isMessenger || isTwitter || isLinkedIn || isPinterest || isSnapchat || isMiui || isHeyTap || isLine;

  const openInChrome = () => {
    try {
      const url = window.location.href.replace(/^https?:\/\//, '');
      const intent = `intent://${url}#Intent;scheme=https;package=com.android.chrome;end`;
      window.location.href = intent;
    } catch {
      window.open(window.location.href, '_blank');
    }
  };

  return useMemo(() => ({ isInApp, isAndroid, isIOS, openInChrome }), [isInApp, isAndroid, isIOS]);
}
