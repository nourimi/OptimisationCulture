from flask import Flask, render_template, request, jsonify
import joblib
import os
import requests

app = Flask(__name__)

# Configurer le modèle
MODEL_FILE = "best_model.pkl"
model = None
if os.path.exists(MODEL_FILE):
    model = joblib.load(MODEL_FILE)

# API Météo (Mocker si pas de clé)
OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")

def get_weather(city):
    if not OPENWEATHER_API_KEY:
        # Simulation de données pour la démo
        return {
            "temp": 25.5,
            "humidity": 70,
            "rainfall": 150.0
        }
    
    url = f"http://api.openweathermap.org/data/2.5/weather?q={city}&appid={OPENWEATHER_API_KEY}&units=metric"
    try:
        response = requests.get(url)
        data = response.json()
        if response.status_code == 200:
            return {
                "temp": data["main"]["temp"],
                "humidity": data["main"]["humidity"],
                "rainfall": data.get("rain", {}).get("1h", 0) * 24 # Approximation journalière simplifiée
            }
    except Exception as e:
        print(f"Erreur météo: {e}")
    
    return None

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/weather", methods=["POST"])
def weather_api():
    city = request.json.get("city", "Casablanca")
    weather = get_weather(city)
    if weather:
        return jsonify(weather)
    return jsonify({"error": "Ville non trouvée"}), 404

@app.route("/api/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({"error": "Modèle non chargé"}), 500
    
    data = request.json
    try:
        features = [
            float(data["n"]),
            float(data["p"]),
            float(data["k"]),
            float(data["temp"]),
            float(data["humidity"]),
            float(data["ph"]),
            float(data["rainfall"])
        ]
        prediction = model.predict([features])[0]
        return jsonify({"prediction": prediction})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/api/chat", methods=["POST"])
def chat():
    user_msg = request.json.get("message", "").lower().strip()
    
    # Logic Darija simplifiée (basée sur l'ancien chatbot_maroc.py)
    if any(word in user_msg for word in ["salam", "slm", "labas", "bonjour"]):
        return jsonify({"response": "Salam! Ana l-assistant dyalk. N9der n3awnk f l-fella7a. Sewwelni 3la N, P, K, pH aw l-manti9a (ex: 'Souss')."})
    
    if "objectif" in user_msg or "projet" in user_msg:
        return jsonify({"response": "Had l-projet hadaf dyalo howa n-nshou lik ach t-zre3 3la 7sab t-terba w l-moukh l-istina3i."})
    
    if "n" in user_msg and "achno" in user_msg:
        return jsonify({"response": "N howa l-azote, mohim bzaf l-nomou dyal n-nbat."})
    
    if "souss" in user_msg or "agadir" in user_msg:
        return jsonify({"response": "F Souss-Massa, momkin t-zre3: agrumes (limoun), tomates, aw l-zitoun."})
    
    if "meknes" in user_msg or "fes" in user_msg:
        return jsonify({"response": "F Meknès, l-manti9a mzyana l-céréales (lgme7), l-zitoun w l-vigne."})

    return jsonify({"response": "Ma-fhemtch mzyan. Jarreb t-sewwelni 3la chi manti9a aw achno howa l-pH?"})

if __name__ == "__main__":
    app.run(debug=True, port=5000)
