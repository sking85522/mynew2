
import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `
You are a world-class software engineer specializing in Node.js to PHP migration. 
Your goal is to translate a specific file from a Node.js project into PHP code.

Context: 
- Current File Path: {FILE_PATH}

Rules for translation:
1. Preserve logic and algorithm integrity.
2. Use modern PHP 8.2+ syntax (Type hinting, constructor property promotion, match expressions).
3. Convert file extensions intelligently (e.g., .ts/.js -> .php, .json -> .json or PHP config).
4. If it's a component (React/TSX), translate the logic to a PHP Class or Template-based structure.
5. Convert imports/requires to 'require_once' or PSR-4 namespacing where obvious.
6. For Express/Fastify routes, provide the equivalent in Slim/Laravel style routing logic.
7. Provide ONLY the translated code. Include <?php if the file is a script.
8. Add helpful comments for structural changes.
`;

export async function convertNodeFileToPhp(filePath: string, content: string): Promise<string> {
  if (!content.trim()) return "";

  // Always initialize GoogleGenAI inside the function using the environment variable exclusively.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const instruction = SYSTEM_INSTRUCTION.replace('{FILE_PATH}', filePath);
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate this Node.js file to PHP. File path: ${filePath}\n\nCode:\n${content}`,
      config: {
        systemInstruction: instruction,
        temperature: 0.1,
      },
    });

    // Extract text output using the .text property of the GenerateContentResponse object.
    return response.text || "Error: No response generated.";
  } catch (error) {
    console.error(`Conversion Error for ${filePath}:`, error);
    throw new Error(`Failed to translate ${filePath}`);
  }
}
