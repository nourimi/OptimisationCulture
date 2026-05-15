import pandas as pd
import joblib
import matplotlib.pyplot as plt

from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC

# 1. Charger le dataset
data = pd.read_csv("Crop_recommendation.csv")

# 2. Uniformiser les noms de colonnes
data.columns = data.columns.str.strip().str.lower()

# 3. Vérifier les colonnes attendues
expected_columns = ['n', 'p', 'k', 'temperature', 'humidity', 'ph', 'rainfall', 'label']
for col in expected_columns:
    if col not in data.columns:
        raise ValueError(f"Colonne manquante dans le dataset : {col}")

# 4. Séparer les données d'entrée et la cible
X = data[['n', 'p', 'k', 'temperature', 'humidity', 'ph', 'rainfall']]
y = data['label']

# 5. Diviser les données
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# 6. Définir les modèles
models = {
    "Logistic Regression": Pipeline([
        ("scaler", StandardScaler()),
        ("model", LogisticRegression(max_iter=2000))
    ]),
    "Decision Tree": Pipeline([
        ("model", DecisionTreeClassifier(random_state=42, max_depth=10))
    ]),
    "Random Forest": Pipeline([
        ("model", RandomForestClassifier(
            n_estimators=200,
            random_state=42,
            max_depth=15
        ))
    ]),
    "KNN": Pipeline([
        ("scaler", StandardScaler()),
        ("model", KNeighborsClassifier(n_neighbors=5))
    ]),
    "SVM": Pipeline([
        ("scaler", StandardScaler()),
        ("model", SVC(kernel="rbf", C=1.0, gamma="scale"))
    ])
}

# 7. Entraîner et comparer
results = {}
best_model_name = None
best_model = None
best_accuracy = 0

print("=== Comparaison des modèles ===")
for name, model in models.items():
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    results[name] = acc
    print(f"{name}: {acc:.4f} ({acc*100:.2f}%)")

    if acc > best_accuracy:
        best_accuracy = acc
        best_model_name = name
        best_model = model

# 8. Afficher le meilleur modèle
print("\n=== Meilleur modèle ===")
print(f"Nom : {best_model_name}")
print(f"Accuracy : {best_accuracy:.4f} ({best_accuracy*100:.2f}%)")

# 9. Sauvegarder le meilleur modèle
joblib.dump(best_model, "best_model.pkl")
print("\nLe meilleur modèle a été sauvegardé dans best_model.pkl")

# 10. Afficher un graphique
plt.figure(figsize=(10, 6))
plt.bar(results.keys(), results.values())
plt.title("Comparaison des accuracies des modèles")
plt.ylabel("Accuracy")
plt.ylim(0, 1)
plt.xticks(rotation=20)
plt.tight_layout()
plt.show()