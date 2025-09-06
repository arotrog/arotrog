export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export interface Base64Parts {
  mimeType: string;
  data: string;
}

/**
 * Parses a data URL string (e.g., "data:image/png;base64,iVBOR...")
 * into its MIME type and Base64 data parts.
 */
export const getBase64Parts = (dataUrl: string): Base64Parts => {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) {
    throw new Error("Invalid data URL format");
  }
  return {
    mimeType: match[1],
    data: match[2],
  };
};
