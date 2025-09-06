import { GoogleGenAI, Modality } from "@google/genai";

let ai: GoogleGenAI | null = null;

// Отложенная инициализация клиента, чтобы избежать сбоя при запуске, если ключ API отсутствует
const getAiClient = (): GoogleGenAI => {
    if (!process.env.API_KEY) {
        // Эта ошибка будет перехвачена вызывающей функцией и отображена пользователю.
        throw new Error("Ключ API не настроен в конфигурации этого приложения. Владелец приложения должен его добавить.");
    }
    if (!ai) {
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return ai;
};

const handleApiError = (error: unknown, context: string): never => {
    console.error(`Gemini API call failed during ${context}:`, error);
    if (error instanceof Error) {
        if (error.message.includes('PERMISSION_DENIED') || error.message.includes('403')) {
            throw new Error("Ошибка доступа к API. Похоже, ключ API недействителен или не имеет необходимых разрешений. Владельцу приложения следует проверить его конфигурацию.");
        }
        throw new Error(`Не удалось ${context}: ${error.message}`);
    }
    throw new Error(`Произошла неизвестная ошибка при обращении к модели AI во время "${context}".`);
};

const imageGenerationModel = 'imagen-4.0-generate-001';
const imageEditingModel = 'gemini-2.5-flash-image-preview';

export type UpscaleFactor = 'x1.5' | 'x2' | 'x4' | 'x8';

export const generateImageFromText = async (
    prompt: string, 
    outputMimeType: 'image/jpeg' | 'image/png',
    aspectRatio: '1:1' | '9:16' | '16:9' | '3:4' | '4:3'
): Promise<string> => {
    try {
        const client = getAiClient();
        const response = await client.models.generateImages({
            model: imageGenerationModel,
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: outputMimeType,
              aspectRatio: aspectRatio,
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0 && response.generatedImages[0].image.imageBytes) {
            return response.generatedImages[0].image.imageBytes;
        }

        throw new Error("Изображение не было сгенерировано. Возможно, запрос был заблокирован по соображениям безопасности.");

    } catch (error) {
        handleApiError(error, "сгенерировать изображение");
    }
};


export const editImageWithText = async (
  prompt: string,
  imageData: string,
  mimeType: string
): Promise<string> => {
  try {
    const client = getAiClient();
    const response = await client.models.generateContent({
      model: imageEditingModel,
      contents: {
        parts: [
          {
            inlineData: {
              data: imageData,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }

    let textResponse = '';
    for (const part of response.candidates[0].content.parts) {
      if (part.text) {
        textResponse += part.text;
      }
    }
    if(textResponse) {
        throw new Error(`Модель вернула текст вместо изображения: ${textResponse}`);
    }

    throw new Error("Изображение не было сгенерировано. Возможно, запрос был заблокирован или модель не смогла выполнить его.");

  } catch (error) {
    handleApiError(error, "отредактировать изображение");
  }
};

export const upscaleImage = async (
    imageData: string,
    mimeType: string,
    factor: UpscaleFactor
): Promise<string> => {
    const upscalePrompt = `Strogo masshtabiruy eto izobrazheniye v ${factor} raza. Uvelich' razresheniye, povys' rezkost' i деталиzatsiyu. NE dobavlyay, NE udalyay i NE izmenyay nikakiye ob"yekty ili elementy na izobrazhenii. Sokhrani original'nuyu kompozitsiyu i tsveta. Fokusiruysya tol'ko na uluchshenii kachestva.`;
    return editImageWithText(upscalePrompt, imageData, mimeType);
};