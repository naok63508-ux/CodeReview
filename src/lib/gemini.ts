import { GoogleGenerativeAI } from "@google/generative-ai";

const globalForGenAI = globalThis as unknown as {
  genAI: GoogleGenerativeAI | undefined;
};

const genAI =
  globalForGenAI.genAI ??
  new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

if (process.env.NODE_ENV !== "production") globalForGenAI.genAI = genAI;

/**
 * Analyzes code using Gemini 1.5 Flash and returns a structured review.
 */
export async function analyzeCode(code: string, language: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `You are a senior code reviewer. Analyze the following ${language} code and provide a structured review.

## Code
\`\`\`${language}
${code}
\`\`\`

## Instructions
Provide your review in the following format:

### Summary
A brief overall assessment of the code quality.

### Strengths
- List the positive aspects of the code.

### Issues Found
- List any bugs, anti-patterns, or potential problems. Include line references where applicable.

### Suggestions
- List specific, actionable improvements the author can make.

### Security Concerns
- Note any security vulnerabilities or risks. Write "None identified" if the code appears safe.

Be concise, constructive, and specific. Focus on meaningful feedback rather than style nitpicks.`;

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 1500,
    },
  });

  const response = result.response;
  return response.text();
}
