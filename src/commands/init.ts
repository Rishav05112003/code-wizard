import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";

export function loadCommands(program: Command) {
  program
    .command("init")
    .description("Setup the project by creating/updating the .env file")
    .action(() => {
      const currentDir = process.cwd();
      const envPath = path.join(currentDir, ".env");
      const keyTemplate = "GEMINI_API_KEY=your_gemini_key_here";

      console.log("Initializing Code Wizard...");

      try {
        // Scenario 1: No .env file exists
        if (!fs.existsSync(envPath)) {
          fs.writeFileSync(envPath, keyTemplate, "utf8");
          console.log("Created a new .env file!");
          console.log("ACTION REQUIRED: Open .env and paste your actual Gemini API Key.");
        } 
        // Scenario 2: .env file exists
        else {
          const existingContent = fs.readFileSync(envPath, "utf8");
          
          // Check if the key is already there to avoid duplicates
          if (existingContent.includes("GEMINI_API_KEY")) {
            console.log(".env file already contains a GEMINI_API_KEY. No changes made.");
          } else {
            // Append the key on a new line
            const prefix = existingContent.endsWith("\n") ? "" : "\n";
            fs.appendFileSync(envPath, `${prefix}${keyTemplate}`, "utf8");
            console.log("Appended GEMINI_API_KEY to your existing .env file.");
            console.log("ACTION REQUIRED: Open .env and paste your actual Gemini API Key.");
          }
        }
      } catch (error: any) {
        console.error("Error setting up .env:", error.message);
      }
    });
}