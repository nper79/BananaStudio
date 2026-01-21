
import { GoogleGenAI } from "@google/genai";
import { ModelType, AspectRatio, ImageSize } from "../types";

export const generateImage = async (
  prompt: string,
  model: ModelType,
  config: { aspectRatio: AspectRatio; imageSize: ImageSize },
  base64Image?: string
): Promise<string> => {
  // Always create a new instance to ensure we get the latest API key (critical for Pro models)
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    let contents: any;

    if (base64Image) {
      // For image-to-image or editing, ensure prompt is not empty as models often require it
      const cleanPrompt = prompt.trim() || "Improve and enhance this image based on its content.";
      const imageData = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;
      
      contents = {
        parts: [
          {
            inlineData: {
              data: imageData,
              mimeType: 'image/png' // The model usually accepts common types, png is safe for base64
            }
          },
          { text: cleanPrompt }
        ]
      };
    } else {
      // Simple text-to-image
      contents = prompt.trim() || "A beautiful creative artwork";
    }

    const generationConfig: any = {
      imageConfig: {
        aspectRatio: config.aspectRatio,
      }
    };

    // Image size is only for gemini-3-pro-image-preview
    if (model === 'gemini-3-pro-image-preview') {
      generationConfig.imageConfig.imageSize = config.imageSize;
    }

    const response = await ai.models.generateContent({
      model,
      contents,
      config: generationConfig
    });

    if (!response.candidates || response.candidates.length === 0) {
      throw new Error("The AI didn't return any candidates. The prompt might have been blocked.");
    }

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    // If no image part was found, check if there's a text response explaining why
    const textResponse = response.text;
    if (textResponse) {
      throw new Error(`Model responded with text instead of an image: ${textResponse}`);
    }

    throw new Error("No image data was found in the model response.");
  } catch (error: any) {
    console.error("Gemini API Error Detail:", error);
    
    // Check for specific error structures
    const errorStatus = error?.status || error?.error?.status;
    const errorMessage = error?.message || error?.error?.message;

    if (errorStatus === "INVALID_ARGUMENT") {
      throw new Error("Invalid request parameters. Please try a different prompt or settings.");
    }

    if (errorMessage?.includes("Requested entity was not found") || errorStatus === "NOT_FOUND") {
      throw new Error("API_KEY_EXPIRED_OR_INVALID");
    }

    if (errorStatus === "INTERNAL") {
      throw new Error("Google's AI server encountered an error (500). This often happens with complex prompts or very large images. Try a shorter prompt or a smaller image.");
    }

    throw new Error(errorMessage || "An unexpected error occurred during generation.");
  }
};
