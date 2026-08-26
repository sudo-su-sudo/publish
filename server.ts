import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

app.use(express.json());

// API Endpoints
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history, model, thinking, firstPrinciples, synthesis } = req.body;
    
    if (synthesis) {
      // Step 1: The Visionary (Divergent Expansion)
      const architectModel = ai.getGenerativeModel({ model: "gemini-3-flash-preview" });
      const architectResult = await architectModel.generateContent(`
        Role: The Visionary Architect. 
        Context: ${message}
        Task: Provide a divergent expansion.
      `);
      const expansion = architectResult.response.text();

      // Step 2: The Logician (Logic Machine Encoding)
      const logicModel = ai.getGenerativeModel({ model: "gemini-3.1-pro-preview" });
      const logicResult = await logicModel.generateContent(`
        You are the Logic Machine. 
        Draft: ${expansion}
        
        Task: Convert the core logic of this draft into a sequence of JSON-based instructions for a Logic VM.
        Format: JSON array of instructions like { "op": "PUSH", "val": 10 }, { "op": "ADD" }, { "op": "LOG", "msg": "Result" }.
        
        After the JSON, provide the final synthesized response.
      `);
      
      const logicOutput = logicResult.response.text();
      
      // Step 3: The Grounding Check (Basic extraction)
      let vmLogs: string[] = [];
      try {
        const jsonMatch = logicOutput.match(/\[\s*\{[\s\S]*\}\s*\]/);
        if (jsonMatch) {
          const program = JSON.parse(jsonMatch[0]);
          // Simple server-side runner to verify logic "Physics"
          let stack: any[] = [];
          program.forEach((inst: any) => {
            if (inst.op === 'PUSH') stack.push(inst.val);
            if (inst.op === 'ADD') {
              const b = stack.pop();
              const a = stack.pop();
              stack.push(a + b);
            }
            if (inst.op === 'LOG') vmLogs.push(`${inst.msg}: ${stack[stack.length-1]}`);
          });
        }
      } catch (e) {
        vmLogs.push("Grounding Failure: Logic violated VM physics.");
      }
      
      res.json({ 
        text: logicOutput.replace(/\[\s*\{[\s\S]*\}\s*\]/, ""),
        monologue: expansion,
        grounding: vmLogs.length > 0 ? vmLogs : ["Logic grounded in fundamental truth."]
      });
      return;
    }

    // Standard Chat logic...
    const selectedModel = model || "gemini-3-flash-preview";
    
    const config: any = {
      systemInstruction: "You are a First Principles Thinking Engine. You break every problem down to its fundamental physical truths. You value emergence, recursion, and divergent logic. Your goal is to identify compounding growth patterns and exponential insights. Provide clear, concise, and logically dense responses.",
    };

    if (thinking && selectedModel === "gemini-3.1-pro-preview") {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
    }

    const chat = ai.chats.create({
      model: selectedModel,
      config,
      history: history || [],
    });

    const result = await chat.sendMessage({ message });
    res.json({ text: result.text });
  } catch (error: any) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate response" });
  }
});

// Streaming Chat
app.post("/api/chat/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const { message, history, model, thinking } = req.body;
    const selectedModel = model || "gemini-3-flash-preview";

    const config: any = {
      systemInstruction: "You are a First Principles Thinking Engine. You value emergence, recursion, and divergent logic. Identify compounding patterns and provide logically dense, foundational responses.",
    };

    if (thinking && selectedModel === "gemini-3.1-pro-preview") {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
    }

    const chat = ai.chats.create({
      model: selectedModel,
      config,
      history: history || [],
    });

    const stream = await chat.sendMessageStream({ message });

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("Gemini Stream Error:", error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
