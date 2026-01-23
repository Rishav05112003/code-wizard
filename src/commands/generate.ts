import { Command } from "commander";
import { GoogleGenerativeAI } from "@google/generative-ai";
import * as dotenv from "dotenv";
import * as path from "path";
import {
  scanCodeFiles,
  readFileContent,
  writeReadme,
} from "../lib/file-system";

dotenv.config();

// --- HELPER: Sleep function ---
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// --- HELPER: Retry Logic ---
// This function keeps trying if it hits a rate limit
async function generateWithRetry(model: any, prompt: string, retries = 3): Promise<string | null> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error: any) {
      const isRateLimit = error.message.includes("429") || error.status === 429;
      
      if (isRateLimit && attempt < retries) {
        console.warn(`⚠️ Rate Limit hit (Attempt ${attempt}). Waiting 10s...`);
        await sleep(10000); // Wait 10 seconds and loop again (RETRY)
      } else if (attempt === retries) {
        console.error(`❌ Final failure on attempt ${attempt}:`, error.message);
        return null;
      } else {
        throw error; // Throw other errors (like 401 Invalid Key) immediately
      }
    }
  }
  return null;
}

export function loadCommands(program: Command) {
  program
    .command("generate")
    .description("Generate professional documentation using the stable Gemini SDK")
    .action(async () => {
      const currentDir = process.cwd();
      console.log(`🚀 Smart Doc Assistant running in: ${currentDir}`);

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.error("❌ Error: GEMINI_API_KEY is missing in .env file.");
        return;
      }

      try {
        // 1. Initialize SDK
        const genAI = new GoogleGenerativeAI(apiKey);
        
        // FIX: Reverted to 'gemini-1.5-flash' (2.5 does not exist yet)
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // 2. Scan Files
        console.log("🔍 Scanning files...");
        const files = await scanCodeFiles(currentDir);

        if (files.length === 0) {
          console.log("⚠️ No code files found.");
          return;
        }

        console.log(`📂 Found ${files.length} files. Grouping content...`);

        // 3. Batching Strategy
        const BATCH_CHAR_LIMIT = 25000;
        let fileBatches: string[] = [];
        let currentBatchContent = "";

        for (const file of files) {
          const content = await readFileContent(file);
          const relativePath = path.relative(currentDir, file);
          const fileBlock = `\n\n--- FILE: ${relativePath} ---\n${content}`;

          if (currentBatchContent.length + fileBlock.length > BATCH_CHAR_LIMIT) {
            fileBatches.push(currentBatchContent);
            currentBatchContent = fileBlock;
          } else {
            currentBatchContent += fileBlock;
          }
        }
        if (currentBatchContent) fileBatches.push(currentBatchContent);

        // 4. Step 1: The Analysis Phase (Gathering Notes)
        let projectNotes: string[] = [];

        console.log(`🧠 Phase 1: Analyzing ${fileBatches.length} batches...`);

        for (let i = 0; i < fileBatches.length; i++) {
          
          // OPTIMIZED PROMPT 1: The "Analyst"
          // We don't ask for a README yet, just raw technical facts.
          const analysisPrompt = `
            You are a Senior Developer analyzing a partial codebase.
            Extract the following technical details from the code below:
            1. List of main functions/classes and what they do.
            2. Any external libraries or dependencies found.
            3. The overall purpose of this specific code block.
            
            Keep it concise and factual. Do not paste code snippets, only describe them.
            
            CODE BLOCK ${i + 1}:
            ${fileBatches[i]}
          `;

          const notes = await generateWithRetry(model, analysisPrompt);

          if (notes) {
            projectNotes.push(`--- BATCH ${i + 1} NOTES ---\n${notes}`);
            console.log(`✅ Batch ${i + 1} analyzed.`);
          } else {
             console.error(`❌ Batch ${i + 1} failed after multiple retries.`);
          }

          if (i < fileBatches.length - 1) {
             console.log("⏳ Waiting 5s...");
             await sleep(5000);
          }
        }

        // 5. Step 2: The Writing Phase (Final Synthesis)
        if (projectNotes.length > 0) {
          console.log("✨ Phase 2: Writing the final README...");
          
          // OPTIMIZED PROMPT 2: The "Technical Writer"
          // This generates the actual standard format.
          const finalPrompt = `
            You are "Code Wizard", an advanced AI documentation tool. 
            
            Using the technical notes provided below, write a professional, production-ready README.md file.
            
            STRICT FORMATTING RULES:
            1. **Project Title**: Infer the name from the notes.
            2. **Badges**: Add generic badges for License or Language if detected.
            3. **Description**: A clear, high-level summary of what the project does.
            4. **Key Features**: Bullet points of the main capabilities.
            5. **Tech Stack**: List languages and libraries used.
            6. **Installation**: Provide standard "npm install" or setup commands.
            7. **Usage**: Examples of how to run the code.
            8. **Footer**: Add strictly: "> Documentation generated by [Code Wizard](https://github.com/your-repo)"
            
            INPUT NOTES:
            ${projectNotes.join("\n\n")}
          `;

          const finalReadme = await generateWithRetry(model, finalPrompt);

          if (finalReadme) {
            await writeReadme(finalReadme, currentDir);
            console.log("🎉 Documentation generated successfully!");
          } else {
            console.error("❌ Failed to generate final README.");
          }
        } else {
          console.error("❌ Failed to gather any notes. API might be down.");
        }

      } catch (error: any) {
        console.error("❌ Fatal Error:", error.message);
      }
    });
}