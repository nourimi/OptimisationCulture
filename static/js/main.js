document.addEventListener('DOMContentLoaded', () => {
    const predictBtn = document.getElementById('predictBtn');
    const voiceBtn = document.getElementById('voiceBtn');
    const cityInput = document.getElementById('city');
    const predictLoader = document.getElementById('predictLoader');
    const predictionResult = document.getElementById('predictionResult');
    
    // Voice Recognition Setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.lang = 'fr-FR'; // Par défaut en français
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            console.log("Microphone activé...");
            voiceBtn.innerHTML = '<i class="fas fa-circle text-red"></i> Écoute...';
            voiceBtn.classList.add('pulse');
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log("Texte capturé:", transcript);
            processVoiceCommand(transcript);
        };

        recognition.onerror = (event) => {
            console.error("Erreur micro:", event.error);
            if (event.error === 'not-allowed') {
                alert("Accès micro refusé. Veuillez autoriser le micro dans les paramètres du navigateur.");
            } else {
                alert("Erreur micro: " + event.error);
            }
        };

        recognition.onend = () => {
            console.log("Microphone désactivé.");
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i> Parler';
            voiceBtn.classList.remove('pulse');
        };
    }

    voiceBtn.addEventListener('click', () => {
        if (recognition) {
            try {
                recognition.start();
            } catch (e) {
                console.warn("Reconnaissance déjà en cours.");
            }
        } else {
            alert("Votre navigateur ne supporte pas la reconnaissance vocale. Utilisez Google Chrome ou Microsoft Edge.");
        }
    });

    function processVoiceCommand(text) {
        console.log("Commande reçue:", text);
        const lowerText = text.toLowerCase();
        
        // Exemple simple : "Je suis à Meknès"
        if (lowerText.includes("à") || lowerText.includes("ville")) {
            const words = text.split(" ");
            const city = words[words.length - 1].replace(/[.!]/g, "");
            cityInput.value = city;
        }
        
        // "N est 90"
        const nMatch = lowerText.match(/n (est|égale|vaut) (\d+)/);
        if (nMatch) document.getElementById('n').value = nMatch[2];
        
        // "Lancer l'analyse"
        if (lowerText.includes("analyse") || lowerText.includes("analyser") || lowerText.includes("prédire")) {
            predictBtn.click();
        }
    }

    // Prediction Logic
    predictBtn.addEventListener('click', async () => {
        const city = cityInput.value;
        const n = document.getElementById('n').value;
        const p = document.getElementById('p').value;
        const k = document.getElementById('k').value;
        const ph = document.getElementById('ph').value;

        if (!n || !p || !k || !ph) {
            alert("Veuillez remplir toutes les données du sol (N, P, K, pH).");
            return;
        }

        predictBtn.disabled = true;
        predictLoader.style.display = 'block';
        predictionResult.innerText = "Calcul...";

        try {
            // 1. Récupérer la météo
            const weatherRes = await fetch('/api/weather', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ city })
            });
            const weatherData = await weatherRes.json();

            if (weatherData.error) throw new Error(weatherData.error);

            // Mise à jour de l'UI météo
            document.getElementById('resTemp').innerText = `${weatherData.temp.toFixed(1)} °C`;
            document.getElementById('resHum').innerText = `${weatherData.humidity} %`;
            document.getElementById('resRain').innerText = `${weatherData.rainfall.toFixed(1)} mm`;

            // 2. Faire la prédiction
            const predictRes = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    n, p, k, ph,
                    temp: weatherData.temp,
                    humidity: weatherData.humidity,
                    rainfall: weatherData.rainfall
                })
            });
            const predictData = await predictRes.json();

            if (predictData.error) throw new Error(predictData.error);

            // Affichage du résultat avec animation
            predictionResult.style.opacity = 0;
            setTimeout(() => {
                predictionResult.innerText = predictData.prediction;
                predictionResult.style.opacity = 1;
                predictionResult.classList.add('pulse');
                setTimeout(() => predictionResult.classList.remove('pulse'), 2000);
            }, 300);

        } catch (err) {
            alert("Erreur: " + err.message);
            predictionResult.innerText = "Erreur";
        } finally {
            predictBtn.disabled = false;
            predictLoader.style.display = 'none';
        }
    });

    // Chatbot Logic
    const openChat = document.getElementById('openChat');
    const closeChat = document.getElementById('closeChat');
    const chatWidget = document.getElementById('chatWidget');
    const sendChat = document.getElementById('sendChat');
    const chatInput = document.getElementById('chatInput');
    const chatBody = document.getElementById('chatBody');

    openChat.addEventListener('click', () => chatWidget.style.display = 'flex');
    closeChat.addEventListener('click', () => chatWidget.style.display = 'none');

    async function handleChat() {
        const message = chatInput.value.trim();
        if (!message) return;

        // Message utilisateur
        appendMessage('user-msg', message);
        chatInput.value = '';

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message })
            });
            const data = await res.json();
            appendMessage('bot-msg', data.response);
        } catch (err) {
            appendMessage('bot-msg', "Sm7 li, kayn mochkil f l-ittisal.");
        }
    }

    function appendMessage(className, text) {
        const div = document.createElement('div');
        div.className = className;
        div.innerText = text;
        chatBody.appendChild(div);
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    // Chatbot Voice Logic
    const voiceChatBtn = document.getElementById('voiceChatBtn');
    let chatRecognition;

    if (SpeechRecognition) {
        chatRecognition = new SpeechRecognition();
        chatRecognition.lang = 'ar-MA'; // Arabe Marocain
        chatRecognition.continuous = false;
        chatRecognition.interimResults = false;

        chatRecognition.onstart = () => {
            console.log("Microphone Chat activé...");
            voiceChatBtn.classList.add('listening');
        };

        chatRecognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log("Chat vocal capturé:", transcript);
            chatInput.value = transcript;
            handleChat();
        };

        chatRecognition.onerror = (event) => {
            console.error("Erreur micro Chat:", event.error);
            alert("Erreur micro Chat: " + event.error);
        };

        chatRecognition.onend = () => {
            console.log("Microphone Chat désactivé.");
            voiceChatBtn.classList.remove('listening');
        };

        voiceChatBtn.addEventListener('click', () => {
            try {
                chatRecognition.start();
            } catch (e) {
                console.warn("Chat recognition déjà en cours.");
            }
        });
    }

    sendChat.addEventListener('click', handleChat);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChat();
    });
});
