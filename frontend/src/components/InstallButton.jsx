import { useEffect, useState } from "react";

export default function InstallButton() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) {
      return;
    }

    const promptEvent = installPrompt;
    setInstallPrompt(null);
    await promptEvent.prompt();
    await promptEvent.userChoice;
  };

  if (!installPrompt || isInstalled) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={handleInstallClick}
      style={{
        padding: "8px 12px",
        border: "1px solid #B8812A",
        borderRadius: "6px",
        backgroundColor: "#B8812A",
        color: "#F7F5F0",
        cursor: "pointer",
      }}
    >
      Install app
    </button>
  );
}
