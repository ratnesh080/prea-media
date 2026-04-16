# Pear Media Assignment Prototype

This project is a simple webpage product that implements:

- **Text workflow**: input text -> NLP analysis + enhancement -> user approval -> image generation
- **Image workflow**: upload image -> image analysis -> variation generation

The app uses OpenAI APIs when `OPENAI_API_KEY` is configured, and falls back to mock responses for local demo without keys.

## Stack

- Frontend: HTML/CSS/Vanilla JS
- Backend: Node.js + Express
- Upload handling: Multer
- AI APIs: OpenAI (`responses` + `images`)

## Setup

1. Go to project:
   - `cd pear-media-prototype`
2. Copy env:
   - `cp .env.example .env`
3. Add your key in `.env`:
   - `OPENAI_API_KEY=...`
4. Install dependencies:
   - `npm install`
5. Run:
   - `npm run dev`
6. Open:
   - `http://localhost:8080`

## API Endpoints

- `GET /api/health` -> app health and key status
- `POST /api/text/enhance` -> tone/intent + enhanced prompt
- `POST /api/text/generate-image` -> generate image from approved text
- `POST /api/image/analyze` -> analyze uploaded image
- `POST /api/image/variations` -> create image variations from upload

## Deployment Options

You can host this quickly on:

- [Render](https://render.com/) (Web Service)
- [Railway](https://railway.app/)
- [Vercel](https://vercel.com/) (with serverless adaptation)

For Render:

1. Push this folder to GitHub.
2. Create a Render Web Service from repo.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add env var: `OPENAI_API_KEY`

## Submission Checklist

- Hosted link (Render/Railway)
- GitHub repository link
- Execution video (2-5 mins):
  - Text workflow end-to-end
  - Image workflow end-to-end
  - Brief architecture + APIs used
