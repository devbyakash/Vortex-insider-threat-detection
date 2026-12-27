# VORTEX

**Explainable insider threat detection**

VORTEX learns what is normal for each user, finds activity that doesn't fit, and explains why in plain words.
It is a learning project and runs on made-up data, not on real employees.

## Features

- **Threat detection:** gives every event a risk score with an Isolation Forest model
- **Clear reasons:** shows what raised or lowered each score, using SHAP
- **AI explanations:** explains an alert in simple words, with an AI that runs on your own computer
- **Attack chains:** links related events by the same user
- **User profiles and risk trends:** compares users with their own past and with everyone else
- **Test mode:** adds a made-up attack to see how the system reacts

## How it works

1. Make one year of activity for 50 made-up users, with hidden attacks.
2. Compare each event with that user's usual behaviour.
3. Score it. The top 5% become High risk and the next 15% Medium.
4. Show the alerts and the reasons on the dashboard.

The AI never decides the risk. It only rewrites known facts, and its text is checked before it is shown.

## Results

Tested on 250,426 made-up events with 7,608 hidden attacks:

- **96%** of the attacks were found
- **59%** of the High alerts were real attacks

It is tuned to miss few attacks, so it accepts more false alarms. Expect lower numbers on real data.

## Get started

You need Python 3.12+ and Node.js 20.19+. Run these in the project folder.

**1. Install**

```bash
python -m venv venv
venv\Scripts\activate          # macOS and Linux: source venv/bin/activate
pip install -r requirements.txt
```

**2. Create the data and train the model** (once)

```bash
python -m src.data_generator
python -m src.feature_engineer
python -m src.model_train
```

**3. Start the server**

```bash
python -m uvicorn src.api.main:app --port 8000
```

**4. Start the dashboard** in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The API list is at http://localhost:8000/docs.

**5. AI explanations (optional)**

Install [Ollama](https://ollama.com), run `ollama pull llama3.2:3b` (about 2 GB), then click **Explain with AI** on an alert.
Everything else works without it.

## Built with

Python, FastAPI, scikit-learn, SHAP, React, Tailwind CSS and Ollama

## Limits

- There is no login, so run it only on your own computer.
- It reads saved data and does not collect live logs.
- An alert is a reason to ask, not proof.

## License

[MIT](LICENSE)
