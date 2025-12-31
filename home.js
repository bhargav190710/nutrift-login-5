import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// 1. Firebase Configuration (Matching profile.js)
const firebaseConfig = {
    apiKey: "AIzaSyAWI81lV2b6qrm_mQh1HmNe5iu07h491mM",
    authDomain: "nutrify-8b60d.firebaseapp.com",
    projectId: "nutrify-8b60d",
    storageBucket: "nutrify-8b60d.firebasestorage.app",
    messagingSenderId: "776638956026",
    appId: "1:776638956026:android:8caa5ff66e91238093a443"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 2. Authentication Observer
// This replaces window.onload and fetches the user's name for the navbar
onAuthStateChanged(auth, async (user) => {
    if (user) {
        try {
            const docRef = doc(db, "users", user.uid);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                // Show the first name in the navbar
                document.getElementById('userNameDisplay').innerText = data.firstName || "User";
            }
        } catch (error) {
            console.error("Error fetching user name:", error);
        }
    }
    loadHistory(); // Load history regardless of auth state
});

// 3. Edamam API Configuration
const APP_ID = "9177cc1c"; 
const APP_KEY = "9f153da4b14fc9ebdbbe7ff9c3d5e699"; 
let baseNutrientsPer100g = null;

// Search Logic
document.getElementById('searchBtn').addEventListener('click', () => {
    const foodName = document.getElementById('foodInput').value;
    if (foodName) {
        searchFood(foodName);
    }
});

async function searchFood(query) {
    const url = `https://api.edamam.com/api/food-database/v2/parser?app_id=${APP_ID}&app_key=${APP_KEY}&ingr=${encodeURIComponent(query)}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.hints && data.hints.length > 0) {
            const food = data.hints[0].food;
            baseNutrientsPer100g = {
                name: food.label,
                calories: food.nutrients.ENERC_KCAL || 0,
                protein: food.nutrients.PROCNT || 0,
                carbs: food.nutrients.CHOCDF || 0,
                fats: food.nutrients.FAT || 0,
                fiber: food.nutrients.FIBTG || 0 // New field for Fiber
            };
            document.getElementById('foodWeight').value = 100;
            updateByWeight(100);
            saveToLocalStorage(food.label, Math.round(baseNutrientsPer100g.calories));
        } else {
            alert("Food not found!");
        }
    } catch (error) {
        console.error("Error:", error);
    }
}

// Weight Calculation Logic
document.getElementById('foodWeight').addEventListener('input', (e) => {
    const weight = parseFloat(e.target.value) || 0;
    updateByWeight(weight);
});

function updateByWeight(grams) {
    if (!baseNutrientsPer100g) return;
    const factor = grams / 100;
    const totalCals = Math.round(baseNutrientsPer100g.calories * factor);
    const totalP = (baseNutrientsPer100g.protein * factor).toFixed(1);
    const totalC = (baseNutrientsPer100g.carbs * factor).toFixed(1);
    const totalF = (baseNutrientsPer100g.fats * factor).toFixed(1);
    const totalFiber = (baseNutrientsPer100g.fiber * factor).toFixed(1);

    document.getElementById('foodName').innerText = baseNutrientsPer100g.name;
    document.getElementById('calories').innerText = totalCals;
    const values = document.querySelectorAll('.macro-item .value');
    values[0].innerText = `${totalP}g`;
    values[1].innerText = `${totalC}g`;
    values[2].innerText = `${totalF}g`;
    document.getElementById('fiberValue').innerText = `${totalFiber}g`;

    document.querySelector('.bar-fill.protein').style.width = Math.min((totalP / 50) * 100, 100) + "%";
    document.querySelector('.bar-fill.carbs').style.width = Math.min((totalC / 50) * 100, 100) + "%";
    document.querySelector('.bar-fill.fats').style.width = Math.min((totalF / 50) * 100, 100) + "%";
    document.querySelector('.bar-fill.fiber').style.width = Math.min((totalFiber / 30) * 100, 100) + "%";
}

// History/Local Storage Logic
function saveToLocalStorage(name, kcal) {
    let history = JSON.parse(localStorage.getItem('foodHistory')) || [];
    history.unshift({ name, kcal });
    if (history.length > 10) history.pop();
    localStorage.setItem('foodHistory', JSON.stringify(history));
    loadHistory();
}

function loadHistory() {
    const historyList = document.getElementById('historyList');
    const history = JSON.parse(localStorage.getItem('foodHistory')) || [];
    if (!historyList) return;
    if (history.length === 0) {
        historyList.innerHTML = '<p class="empty-msg">No items searched yet.</p>';
        return;
    }
    historyList.innerHTML = '';
    history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `<strong>${item.name}</strong>: ${item.kcal} kcal`;
        historyList.appendChild(div);
    });
}

// 4. Menu Toggle & Logout Logic
const menu = document.querySelector('#mobile-menu');
const navList = document.querySelector('#nav-list');

if (menu) {
    menu.addEventListener('click', () => {
        menu.classList.toggle('is-active');
        navList.classList.toggle('active');
    });
}

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        signOut(auth).then(() => {
            window.location.href = "index.html";
        });
    });
}
// Updated listener for the new button position
const addLogBtn = document.querySelector('.btn-add-global');

if (addLogBtn) {
    addLogBtn.addEventListener('click', () => {
        if (!baseNutrientsPer100g) {
            alert("Please search for a food first!");
            return;
        }

        const currentWeight = document.getElementById('foodWeight').value;
        const totalCals = document.getElementById('calories').innerText;

        const logEntry = {
            name: baseNutrientsPer100g.name,
            weight: currentWeight,
            calories: totalCals,
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString()
        };

        // Save to local storage for the Diary page
        let dailyLog = JSON.parse(localStorage.getItem('dailyLog')) || [];
        dailyLog.push(logEntry);
        localStorage.setItem('dailyLog', JSON.stringify(dailyLog));

        alert(`${logEntry.name} added to your Diary!`);
    });
}