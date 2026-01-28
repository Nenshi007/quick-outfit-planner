
import { GoogleGenAI, Type } from "@google/genai";
import { Category, Occasion, Weather } from "./types";

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      description: "One of: Top, Bottom, Shoes, Accessory",
    },
    occasions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List containing one or more of: Casual, Office, Party",
    },
    weather: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List containing one or more of: Hot, Cold, Rainy",
    },
    name: {
      type: Type.STRING,
      description: "A short descriptive name (e.g., 'Blue Striped Shirt')",
    }
  },
  required: ["category", "occasions", "weather", "name"]
};

export const analyzeClothingImage = async (base64Image: string): Promise<{
  category: Category;
  occasions: Occasion[];
  weather: Weather[];
  name: string;
}> => {
  // Always initialize right before making an API call to ensure use of the most up-to-date API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { data: base64Image.split(',')[1], mimeType: "image/jpeg" } },
          { text: "Analyze this clothing item. Identify its category (Top, Bottom, Shoes, Accessory), which occasions it's suitable for (Casual, Office, Party), what weather it's best for (Hot, Cold, Rainy), and give it a short descriptive name." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    return {
      category: (result.category as Category) || Category.TOP,
      occasions: (result.occasions as Occasion[]) || [Occasion.CASUAL],
      weather: (result.weather as Weather[]) || [Weather.HOT],
      name: result.name || "Clothing Item"
    };
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Return default values in case of analysis failure
    return {
      category: Category.TOP,
      occasions: [Occasion.CASUAL],
      weather: [Weather.HOT],
      name: "Analyzed Item"
    };
  }
};
