from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import requests
import json
import uvicorn

app = FastAPI()

# Enable CORS so your React frontend can talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class InterviewData(BaseModel):
    answers: list

@app.post("/evaluate")
async def evaluate_interview(data: InterviewData):
    # Combine all answers into one text block for the AI
    full_transcript = " ".join(data.answers)
    
    if not full_transcript.strip():
        return {"score": 0, "feedback": "No speech detected during the session."}

    # The Prompt for Ollama to generate the Sentence Score
    prompt = f"""
    Analyze the following interview transcript: "{full_transcript}"
    1. Provide a Sentence Formation Score (0-100) based on grammar and technical logic.
    2. Provide a brief 1-sentence feedback.
    Return ONLY a JSON object like this: {{"score": 85, "feedback": "Text here"}}
    """

    try:
        # Calling the local Ollama Model (ensure Ollama is running!)
        response = requests.post("http://localhost:11434/api/generate", 
            json={
                "model": "llama3", # or mistral
                "prompt": prompt,
                "stream": False,
                "format": "json"
            }
        )
        result = response.json()
        # Parse the inner JSON string from Ollama
        evaluation = json.loads(result['response'])
        return evaluation
    except Exception as e:
        print(f"Error: {e}")
        return {"score": 0, "feedback": "AI Model offline. Check if Ollama is running."}

# This block is CRITICAL to make 'python main.py' work
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8082)