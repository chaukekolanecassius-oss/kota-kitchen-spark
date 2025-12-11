import html2canvas from 'html2canvas';

export const captureScreen = async (): Promise<string | null> => {
  try {
    // Get the main content area (excluding navbar)
    const mainElement = document.querySelector('main') || document.body;
    
    const canvas = await html2canvas(mainElement as HTMLElement, {
      scale: 0.5, // Lower quality for faster processing
      useCORS: true,
      allowTaint: true,
      backgroundColor: null,
      logging: false,
      // Ignore the voice assistant itself
      ignoreElements: (element) => {
        return element.classList?.contains('voice-assistant-container');
      },
    });

    // Convert to base64 with lower quality for faster transmission
    const base64 = canvas.toDataURL('image/jpeg', 0.6);
    
    return base64;
  } catch (error) {
    console.error('Error capturing screen:', error);
    return null;
  }
};
