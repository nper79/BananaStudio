
/**
 * Slices an image into a grid of smaller images with pixel-perfect precision.
 */
export const sliceGridImage = async (imageUrl: string, rows: number = 3, cols: number = 3): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const cellWidth = img.width / cols;
      const cellHeight = img.height / rows;
      const slicedImages: string[] = [];
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }
      
      // Use rounded dimensions for the canvas to avoid sub-pixel blurring
      canvas.width = Math.floor(cellWidth);
      canvas.height = Math.floor(cellHeight);
      
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          
          // CRITICAL: We use Math.round on the source coordinates to snap to the nearest pixel
          // This prevents the "drifting" effect where each frame is slightly offset.
          ctx.drawImage(
            img,
            Math.round(c * cellWidth), 
            Math.round(r * cellHeight), 
            Math.round(cellWidth), 
            Math.round(cellHeight), 
            0, 0, 
            canvas.width, 
            canvas.height
          );
          slicedImages.push(canvas.toDataURL('image/png'));
        }
      }
      
      resolve(slicedImages);
    };
    img.onerror = () => reject(new Error("Failed to load image for slicing"));
    img.src = imageUrl;
  });
};
