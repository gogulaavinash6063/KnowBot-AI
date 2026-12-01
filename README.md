# KnowBot-AI-Intelligent-Website-Documentation-Assistant
AI-powered application called KnowBot AI that allows users to provide a website URL, production website link, API documentation URL, or upload documents such as PDF, DOCX, TXT, and Markdown files.

<!-- Frontend -->
npm install
npm run dev


docker compose up -d  
cp .env.example .env

<!-- Backend -->
pip install -r requirements.txt

cp .env.example .env && alembic upgrade head

uvicorn app.main:app --reload  

pip install psycopg2-binary

